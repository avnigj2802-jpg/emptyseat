-- =====================================================
-- emptyseat: authentication and security setup
-- Already applied in Supabase. Safe to rerun (uses "if not exists" / "drop if exists").
-- Run AFTER 01_schema.sql
-- =====================================================

-- ---------- PART 1: profiles, signup trigger, admin check ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

-- Create profiles for any users that already exist
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Auto-create a profile for every new signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email);
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Is the current user an admin?
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- PART 2: QR / check-in columns and one-booking-per-student rule ----------

alter table public.reservations
  add column if not exists checkin_deadline timestamptz,
  add column if not exists checked_in_at timestamptz,
  add column if not exists qr_token uuid not null default gen_random_uuid();

create unique index if not exists reservations_qr_token_key
  on public.reservations (qr_token);

alter table public.reservations drop constraint if exists one_booking_at_a_time_per_user;
alter table public.reservations
  add constraint one_booking_at_a_time_per_user exclude using gist (
    user_id with =,
    tstzrange(start_time, end_time) with &&
  ) where (status in ('reserved','checked_in'));

-- ---------- PART 3: security rules (Row Level Security) ----------

alter table public.profiles enable row level security;

drop policy if exists "view own profile or admin" on public.profiles;
create policy "view own profile or admin"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "admin updates profiles" on public.profiles;
create policy "admin updates profiles"
  on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Remove the unsafe student policies on reservations
drop policy if exists "users create own reservations" on public.reservations;
drop policy if exists "users update own reservations" on public.reservations;
drop policy if exists "users read own reservations"   on public.reservations;

-- Students only READ their own bookings. All writes go through functions.
drop policy if exists "view own reservations or admin" on public.reservations;
create policy "view own reservations or admin"
  on public.reservations for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "admin manages reservations" on public.reservations;
create policy "admin manages reservations"
  on public.reservations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Admins can edit areas and spaces (reads stay open to everyone)
drop policy if exists "admin manages areas" on public.areas;
create policy "admin manages areas" on public.areas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manages spaces" on public.spaces;
create policy "admin manages spaces" on public.spaces for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.spaces_live to anon, authenticated;