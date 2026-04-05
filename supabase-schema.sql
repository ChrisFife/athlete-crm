-- Run this in Supabase: SQL Editor → New query → Run
-- Table uses event_name (DB column) — the app maps it to "event" in the UI.

create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  event_name text not null,
  status text not null
    check (
      status in (
        'Registered',
        'Confirmed',
        'Waitlisted',
        'Cancelled'
      )
    ),
  created_at timestamptz not null default now()
);

create index if not exists athletes_created_at_idx on public.athletes (created_at);

alter table public.athletes enable row level security;

drop policy if exists "athletes_select_anon" on public.athletes;
drop policy if exists "athletes_insert_anon" on public.athletes;
drop policy if exists "athletes_update_anon" on public.athletes;
drop policy if exists "athletes_delete_anon" on public.athletes;

-- Open CRUD for anon key (fine for demos). Replace with auth-based policies in production.
create policy "athletes_select_anon" on public.athletes
  for select to anon using (true);

create policy "athletes_insert_anon" on public.athletes
  for insert to anon with check (true);

create policy "athletes_update_anon" on public.athletes
  for update to anon using (true) with check (true);

create policy "athletes_delete_anon" on public.athletes
  for delete to anon using (true);
