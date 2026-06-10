-- PlyTrack database schema
-- Run in Supabase SQL editor

-- Profiles (linked to auth.users)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'inspector' check (role in ('inspector','admin','technician')),
  created_at timestamptz not null default now()
);

-- Auto-create a profile row on signup
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'inspector')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Complaints
create table if not exists complaints (
  id uuid primary key default gen_random_uuid(),
  inspector_id uuid not null references profiles(id) on delete restrict,
  category text not null,
  severity text not null check (severity in ('low','medium','high','critical')),
  location text not null,
  description text not null,
  photo_url text,
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  assigned_to uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists complaints_status_idx on complaints(status);
create index if not exists complaints_severity_idx on complaints(severity);
create index if not exists complaints_inspector_idx on complaints(inspector_id);
create index if not exists complaints_created_idx on complaints(created_at desc);

-- Status timeline events
create table if not exists status_events (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid not null references profiles(id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists status_events_complaint_idx on status_events(complaint_id, created_at);

-- Comments
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_complaint_idx on comments(complaint_id, created_at);

-- Storage bucket for complaint photos
insert into storage.buckets (id, name, public)
values ('complaint-photos', 'complaint-photos', true)
on conflict (id) do nothing;

-- ============================================================
-- Row Level Security
-- ============================================================

alter table profiles enable row level security;
alter table complaints enable row level security;
alter table status_events enable row level security;
alter table comments enable row level security;

-- Profiles: any signed-in user can read; only the user can update their own
drop policy if exists "profiles read" on profiles;
create policy "profiles read" on profiles for select using (auth.uid() is not null);

drop policy if exists "profiles self update" on profiles;
create policy "profiles self update" on profiles for update using (auth.uid() = id);

-- Helper: is the current user an admin?
create or replace function is_admin() returns boolean
language sql stable security definer as $$
  select exists(select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Complaints
drop policy if exists "complaints read all" on complaints;
create policy "complaints read all" on complaints
  for select using (auth.uid() is not null);

drop policy if exists "complaints insert own" on complaints;
create policy "complaints insert own" on complaints
  for insert with check (auth.uid() = inspector_id);

drop policy if exists "complaints update admin" on complaints;
create policy "complaints update admin" on complaints
  for update using (is_admin())
  with check (is_admin());

drop policy if exists "complaints update assigned tech" on complaints;
create policy "complaints update assigned tech" on complaints
  for update using (auth.uid() = assigned_to)
  with check (auth.uid() = assigned_to);

-- Status events
drop policy if exists "status events read" on status_events;
create policy "status events read" on status_events
  for select using (auth.uid() is not null);

drop policy if exists "status events insert" on status_events;
create policy "status events insert" on status_events
  for insert with check (auth.uid() = changed_by);

-- Comments
drop policy if exists "comments read" on comments;
create policy "comments read" on comments
  for select using (auth.uid() is not null);

drop policy if exists "comments insert own" on comments;
create policy "comments insert own" on comments
  for insert with check (auth.uid() = author_id);

-- Storage: anyone signed-in can upload to complaint-photos; public can read
drop policy if exists "complaint photos upload" on storage.objects;
create policy "complaint photos upload" on storage.objects
  for insert with check (bucket_id = 'complaint-photos' and auth.uid() is not null);

drop policy if exists "complaint photos read" on storage.objects;
create policy "complaint photos read" on storage.objects
  for select using (bucket_id = 'complaint-photos');

-- ============================================================
-- After running this:
-- 1. Create your first user via the app signup screen.
-- 2. In Supabase dashboard, set that user's role to 'admin' in the profiles table.
-- 3. Sign in — admin features (assignment, metrics) unlock.
-- ============================================================
