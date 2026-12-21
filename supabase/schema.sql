-- Power BI workshop platform: database schema and security rules.
-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- ============ Tables ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'learner' check (role in ('learner', 'admin')),
  created_at timestamptz not null default now()
);

-- Live sessions that an admin creates. Each one uses a learning day (mission_id, e.g. 'day1-clean').
create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  mission_id text not null,
  starts_at timestamptz,
  created_at timestamptz not null default now()
);

-- Which learners are added to which live session.
create table if not exists public.assignments (
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

-- Learning progress per learning day. Learning is open to every signed-in learner.
create table if not exists public.progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

create table if not exists public.live_state (
  session_id uuid primary key references public.live_sessions(id) on delete cascade,
  step int,
  poll text,
  reveal boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.votes (
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  poll_id text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  choice int not null check (choice between 0 and 9),
  created_at timestamptz not null default now(),
  primary key (session_id, poll_id, user_id)
);

-- ============ Helpers ============
-- True when the signed-in person is an admin.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- True when the signed-in person has been added to this live session.
create or replace function public.is_assigned(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.assignments where user_id = auth.uid() and session_id = sid);
$$;

-- Create a learner profile for every new account.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ Row-level security ============
alter table public.profiles    enable row level security;
alter table public.live_sessions enable row level security;
alter table public.assignments enable row level security;
alter table public.progress    enable row level security;
alter table public.live_state  enable row level security;
alter table public.votes       enable row level security;

-- Profiles: you read your own; admins read and change everyone's (including roles).
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- Live sessions: learners see only the ones they were added to; only admins create, change or delete.
drop policy if exists "live sessions read" on public.live_sessions;
create policy "live sessions read" on public.live_sessions for select using (public.is_admin() or public.is_assigned(id));
drop policy if exists "live sessions admin write" on public.live_sessions;
create policy "live sessions admin write" on public.live_sessions for all using (public.is_admin()) with check (public.is_admin());

-- Assignments: you read your own; only admins add or remove.
drop policy if exists "assign read" on public.assignments;
create policy "assign read" on public.assignments for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "assign admin insert" on public.assignments;
create policy "assign admin insert" on public.assignments for insert with check (public.is_admin());
drop policy if exists "assign admin delete" on public.assignments;
create policy "assign admin delete" on public.assignments for delete using (public.is_admin());

-- Progress: you read and write your own, for any learning day; admins read all.
drop policy if exists "progress read" on public.progress;
create policy "progress read" on public.progress for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "progress insert" on public.progress;
create policy "progress insert" on public.progress for insert with check (user_id = auth.uid());
drop policy if exists "progress update" on public.progress;
create policy "progress update" on public.progress for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Live state: learners added to the live session can read it; only admins change it.
drop policy if exists "live read" on public.live_state;
create policy "live read" on public.live_state for select using (public.is_admin() or public.is_assigned(session_id));
drop policy if exists "live admin insert" on public.live_state;
create policy "live admin insert" on public.live_state for insert with check (public.is_admin());
drop policy if exists "live admin update" on public.live_state;
create policy "live admin update" on public.live_state for update using (public.is_admin()) with check (public.is_admin());

-- Votes: you cast and change your own vote in live sessions you were added to; admins see all votes.
drop policy if exists "votes read" on public.votes;
create policy "votes read" on public.votes for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "votes insert" on public.votes;
create policy "votes insert" on public.votes for insert with check (user_id = auth.uid() and (public.is_assigned(session_id) or public.is_admin()));
drop policy if exists "votes update" on public.votes;
create policy "votes update" on public.votes for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ Table access ============
-- New Supabase projects don't always give the app's roles access to tables made in SQL.
-- Row-level security above still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.live_sessions to authenticated;
grant select, insert, delete on public.assignments to authenticated;
grant select, insert, update on public.progress to authenticated;
grant select, insert, update on public.live_state to authenticated;
grant select, insert, update on public.votes to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_assigned(uuid) to authenticated;

-- ============ Live updates ============
-- Lets the app hear new sessions, live steps and votes without reloading.
do $$ begin
  begin alter publication supabase_realtime add table public.assignments; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.live_sessions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.live_state;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.votes;       exception when duplicate_object then null; end;
end $$;

-- ============ Make yourself admin ============
-- After you sign up in the app, run this once with your own email:
-- update public.profiles set role = 'admin' where email = 'you@example.com';
