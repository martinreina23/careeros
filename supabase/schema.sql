-- =========================================================
-- CareerOS · database (Supabase / PostgreSQL)
-- Paste all of this in Supabase > SQL Editor > New query > Run.
-- It can be run again: it does not delete data.
--
-- Two tables, one rule: every row belongs to one user (user_id),
-- and Row Level Security lets a user see and change only rows
-- with their own id. That is why the public "anon" key in
-- config.js is safe: without a user's token, it reads nothing.
-- =========================================================

-- 1. Projects: the proof of a student (class projects, jobs, courses)
create table if not exists public.projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 120),
  what       text not null default '' check (char_length(what) <= 2000),
  result     text not null default '' check (char_length(result) <= 1000),
  link       text not null default '' check (char_length(link) <= 500),
  skills     text[] not null default '{}' check (cardinality(skills) <= 25),
  created_at timestamptz not null default now()
);

-- 2. Checks: one job offer, its requirements and the proof linked to each one
create table if not exists public.checks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default 'Job offer' check (char_length(title) <= 120),
  offer_text text not null default '' check (char_length(offer_text) <= 20000),
  reqs       jsonb not null default '[]'::jsonb,
  meta       jsonb not null default '{}'::jsonb,   -- company, status, deadline, link, notes, practised answers
  saved_at   timestamptz not null default now()
);

-- Added in v2 (19 Dec 2026) for projects that already had the table.
-- Each application keeps its own details in one small JSON object.
alter table public.checks add column if not exists meta jsonb not null default '{}'::jsonb;
alter table public.checks drop constraint if exists checks_meta_size;
alter table public.checks add constraint checks_meta_size check (pg_column_size(meta) <= 20000);

create index if not exists projects_user_idx on public.projects (user_id);
create index if not exists checks_user_idx on public.checks (user_id);

-- The app talks to these tables through the Data API as a logged-in user.
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.checks to authenticated;
revoke all on public.projects from anon;
revoke all on public.checks from anon;

-- 3. Row Level Security: each user, only their own rows
alter table public.projects enable row level security;
alter table public.checks enable row level security;

drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own checks" on public.checks;
create policy "own checks" on public.checks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 4. Delete my account (GDPR, right to erasure).
-- It deletes the user; their projects and checks go with it (on delete cascade).
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ------------------------------------------------------------------
-- Demo requests from university careers offices (universities.html).
-- Anyone can send one; nobody can read them through the API.
-- The team reads them in the dashboard: Table Editor -> demo_requests.
-- No sequence (uuid key), so insert is the only right anon needs.
-- ------------------------------------------------------------------
create table if not exists public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200 and position('@' in email) > 1),
  university text not null check (char_length(university) between 1 and 160)
);
alter table public.demo_requests enable row level security;
revoke all on public.demo_requests from anon, authenticated;
grant insert on public.demo_requests to anon, authenticated;
drop policy if exists "anyone can send a demo request" on public.demo_requests;
create policy "anyone can send a demo request" on public.demo_requests
  for insert to anon, authenticated with check (true);

