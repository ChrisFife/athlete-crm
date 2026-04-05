import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient'

const STATUS_OPTIONS = [
  'Registered',
  'Confirmed',
  'Waitlisted',
  'Cancelled',
]

function matchesSearch(athlete, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [athlete.name, athlete.email, athlete.event, athlete.status].some(
    (field) => field.toLowerCase().includes(q),
  )
}

function groupAthletesByEvent(list) {
  const map = new Map()
  for (const a of list) {
    const key = a.event
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(a)
  }
  return [...map.entries()]
    .sort(([e1], [e2]) => e1.localeCompare(e2, undefined, { sensitivity: 'base' }))
    .map(([event, athletes]) => ({
      event,
      athletes: [...athletes].sort((x, y) =>
        x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }),
      ),
    }))
}

/** Map Postgres row (event_name) to app shape (event) */
function mapRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    event: row.event_name,
    status: row.status,
  }
}

function IconLayoutDashboard(props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  )
}

function IconUsers(props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function IconCalendar(props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  )
}

function IconSettings(props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function IconBell(props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

function App() {
  const [athletes, setAthletes] = useState([])
  const [initialLoading, setInitialLoading] = useState(isSupabaseConfigured)
  const [dataError, setDataError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [groupByEvent, setGroupByEvent] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    event: '',
    status: STATUS_OPTIONS[0],
  })

  const loadAthletes = useCallback(async () => {
    if (!supabase) return
    setDataError(null)
    const { data, error } = await supabase
      .from('athletes')
      .select('id, name, email, event_name, status')
      .order('created_at', { ascending: true })

    if (error) {
      setDataError(error.message)
      setAthletes([])
      return
    }
    setAthletes((data ?? []).map(mapRow))
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setInitialLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      setInitialLoading(true)
      await loadAthletes()
      if (!cancelled) setInitialLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [loadAthletes])

  const stats = useMemo(() => {
    const events = new Set(athletes.map((a) => a.event))
    return {
      total: athletes.length,
      confirmed: athletes.filter((a) => a.status === 'Confirmed').length,
      waitlisted: athletes.filter((a) => a.status === 'Waitlisted').length,
      events: events.size,
    }
  }, [athletes])

  async function handleSubmit(e) {
    e.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim()
    const event = form.event.trim()
    if (!name || !email || !event) return
    if (!supabase) return

    setDataError(null)
    const { data, error } = await supabase
      .from('athletes')
      .insert({
        name,
        email,
        event_name: event,
        status: form.status,
      })
      .select('id, name, email, event_name, status')
      .single()

    if (error) {
      setDataError(error.message)
      return
    }
    setAthletes((prev) => [...prev, mapRow(data)])
    setForm({
      name: '',
      email: '',
      event: '',
      status: STATUS_OPTIONS[0],
    })
  }

  async function updateStatus(id, status) {
    if (!supabase) return
    const previous = athletes
    setAthletes((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a)),
    )
    setDataError(null)
    const { error } = await supabase
      .from('athletes')
      .update({ status })
      .eq('id', id)

    if (error) {
      setAthletes(previous)
      setDataError(error.message)
    }
  }

  async function deleteAthlete(id) {
    if (!supabase) return
    setDataError(null)
    const { error } = await supabase.from('athletes').delete().eq('id', id)
    if (error) {
      setDataError(error.message)
      return
    }
    setAthletes((prev) => prev.filter((a) => a.id !== id))
  }

  const filteredAthletes = athletes.filter((a) => matchesSearch(a, searchQuery))
  const searchActive = searchQuery.trim().length > 0
  const eventGroups = groupAthletesByEvent(filteredAthletes)
  const colCount = groupByEvent ? 4 : 5
  const formDisabled = !isSupabaseConfigured || initialLoading

  function renderAthleteRow(a, { showEvent }) {
    const rowClass =
      a.status === 'Confirmed'
        ? 'row-confirmed'
        : a.status === 'Cancelled'
          ? 'row-cancelled'
          : undefined
    return (
      <tr key={a.id} className={rowClass}>
        <td className="cell-strong">{a.name}</td>
        <td className="cell-muted">{a.email}</td>
        {showEvent ? <td>{a.event}</td> : null}
        <td>
          <select
            className="status-select"
            value={a.status}
            onChange={(e) => updateStatus(a.id, e.target.value)}
            disabled={!isSupabaseConfigured}
            aria-label={`Status for ${a.name}`}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </td>
        <td className="td-actions">
          <button
            type="button"
            className="btn-delete"
            onClick={() => deleteAthlete(a.id)}
            disabled={!isSupabaseConfigured}
            aria-label={`Remove ${a.name}`}
          >
            Remove
          </button>
        </td>
      </tr>
    )
  }

  return (
    <div className="dashboard-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden>
            A
          </div>
          <div className="sidebar-brand-text">
            <span className="sidebar-product">Athlete CRM</span>
            <span className="sidebar-plan">Operations</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="sidebar-section-label">Workspace</p>
          <a className="nav-link nav-link-active" href="#overview">
            <IconLayoutDashboard />
            Overview
          </a>
          <a className="nav-link" href="#participants">
            <IconUsers />
            Participants
          </a>
          <a className="nav-link" href="#events">
            <IconCalendar />
            Events
          </a>
          <p className="sidebar-section-label">Account</p>
          <a className="nav-link" href="#settings">
            <IconSettings />
            Settings
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footnote">
            {isSupabaseConfigured
              ? 'Data · Supabase'
              : 'Add .env to use Supabase'}
          </div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="topbar-lead">
            <h1 className="topbar-title">Overview</h1>
            <p className="topbar-sub">
              Manage athletes, events, and registration status.
            </p>
          </div>
          <div className="topbar-actions">
            <button type="button" className="icon-btn" aria-label="Notifications">
              <IconBell />
            </button>
            <div className="user-pill" title="Demo user">
              <span className="user-avatar" aria-hidden>
                Y
              </span>
              <span className="user-meta">
                <span className="user-name">You</span>
                <span className="user-role">Admin</span>
              </span>
            </div>
          </div>
        </header>

        <div className="dashboard-scroll">
          <div className="dashboard-content">
            {!isSupabaseConfigured ? (
              <div className="data-banner data-banner--warn" role="status">
                <strong>Supabase is not configured.</strong> Copy{' '}
                <code className="inline-code">.env.example</code> to{' '}
                <code className="inline-code">.env</code>, add your project URL
                and anon key, run <code className="inline-code">supabase-schema.sql</code>{' '}
                in the Supabase SQL Editor, then restart{' '}
                <code className="inline-code">npm run dev</code>.
              </div>
            ) : null}

            {dataError ? (
              <div className="data-banner data-banner--error" role="alert">
                {dataError}
              </div>
            ) : null}

            <section className="stats-grid" aria-label="Key metrics">
              <article className="stat-card">
                <span className="stat-label">Total athletes</span>
                <span className="stat-value">
                  {initialLoading ? '—' : stats.total}
                </span>
                <span className="stat-hint">Across all events</span>
              </article>
              <article className="stat-card stat-card-accent">
                <span className="stat-label">Confirmed</span>
                <span className="stat-value">
                  {initialLoading ? '—' : stats.confirmed}
                </span>
                <span className="stat-hint">Ready to compete</span>
              </article>
              <article className="stat-card stat-card-warn">
                <span className="stat-label">Waitlisted</span>
                <span className="stat-value">
                  {initialLoading ? '—' : stats.waitlisted}
                </span>
                <span className="stat-hint">Needs capacity</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Active events</span>
                <span className="stat-value">
                  {initialLoading ? '—' : stats.events}
                </span>
                <span className="stat-hint">Unique event names</span>
              </article>
            </section>

            <section className="card dashboard-card form-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Add athlete</h2>
                  <p className="card-desc">
                    Register a new participant and assign them to an event.
                  </p>
                </div>
              </div>
              <form className="form" onSubmit={handleSubmit}>
                <div className="field-grid">
                  <label className="field">
                    <span className="label">Name</span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, name: e.target.value }))
                      }
                      placeholder="Full name"
                      autoComplete="name"
                      disabled={formDisabled}
                    />
                  </label>
                  <label className="field">
                    <span className="label">Email</span>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, email: e.target.value }))
                      }
                      placeholder="email@example.com"
                      autoComplete="email"
                      disabled={formDisabled}
                    />
                  </label>
                  <label className="field field-span-2">
                    <span className="label">Event</span>
                    <input
                      type="text"
                      value={form.event}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, event: e.target.value }))
                      }
                      placeholder="Event name"
                      disabled={formDisabled}
                    />
                  </label>
                  <label className="field">
                    <span className="label">Status</span>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, status: e.target.value }))
                      }
                      disabled={formDisabled}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="form-actions">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={formDisabled}
                  >
                    Add athlete
                  </button>
                </div>
              </form>
            </section>

            <section className="card dashboard-card table-card">
              <div className="table-header">
                <div className="table-header-row">
                  <div>
                    <h2 className="card-title">Participants</h2>
                    <p className="card-desc card-desc-tight">
                      Search, group by event, and update status in line.
                    </p>
                  </div>
                  <span className="count-pill">
                    {initialLoading
                      ? 'Loading…'
                      : searchActive
                        ? `${filteredAthletes.length} of ${athletes.length} shown`
                        : `${athletes.length} total`}
                  </span>
                </div>
                <div className="table-toolbar">
                  <label className="search-field search-field-grow">
                    <span className="search-label">Search</span>
                    <input
                      type="search"
                      className="search-input search-input-full"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Name, email, event, or status…"
                      aria-label="Filter participants"
                      disabled={initialLoading && athletes.length === 0}
                    />
                  </label>
                  <label className="group-toggle">
                    <input
                      type="checkbox"
                      checked={groupByEvent}
                      onChange={(e) => setGroupByEvent(e.target.checked)}
                      disabled={initialLoading && athletes.length === 0}
                    />
                    <span>Group by event</span>
                  </label>
                </div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      {!groupByEvent ? <th>Event</th> : null}
                      <th>Status</th>
                      <th className="th-actions" scope="col">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {initialLoading && athletes.length === 0 ? (
                      <tr>
                        <td colSpan={colCount} className="empty">
                          Loading athletes…
                        </td>
                      </tr>
                    ) : athletes.length === 0 ? (
                      <tr>
                        <td colSpan={colCount} className="empty">
                          {isSupabaseConfigured
                            ? 'No athletes yet. Add one using the form above.'
                            : 'Connect Supabase to load and save athletes.'}
                        </td>
                      </tr>
                    ) : filteredAthletes.length === 0 ? (
                      <tr>
                        <td colSpan={colCount} className="empty">
                          No participants match your search.
                        </td>
                      </tr>
                    ) : groupByEvent ? (
                      eventGroups.map(({ event, athletes: group }) => (
                        <Fragment key={event}>
                          <tr className="group-header-row">
                            <td colSpan={colCount} className="group-header-cell">
                              <span className="group-title">{event}</span>
                              <span className="group-meta">
                                {group.length}{' '}
                                {group.length === 1
                                  ? 'participant'
                                  : 'participants'}
                              </span>
                            </td>
                          </tr>
                          {group.map((a) =>
                            renderAthleteRow(a, { showEvent: false }),
                          )}
                        </Fragment>
                      ))
                    ) : (
                      filteredAthletes.map((a) =>
                        renderAthleteRow(a, { showEvent: true }),
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
