-- RUN ONCE ONLY. Running again duplicates the seats.
-- =====================================================
-- emptyseat: library seat reservation database
-- Run ONCE in Supabase > SQL Editor (running twice duplicates the seats)
-- =====================================================

-- 1. AREAS: one row per zone of the library
create table areas (
  id text primary key,
  name text not null,
  floor text not null check (floor in ('ground', 'first')),
  kind text not null check (kind in ('seating', 'room', 'charging')),
  is_silent boolean not null,
  opens_at time not null default '08:00',
  closes_at time not null,
  max_booking_minutes int not null
);

insert into areas (id, name, floor, kind, is_silent, closes_at, max_booking_minutes) values
  ('reading_east',    'Reading Room East', 'ground', 'seating',  true,  '22:00', 240),
  ('reading_west',    'Reading Room West', 'ground', 'seating',  true,  '22:00', 240),
  ('central_library', 'Central Library',   'ground', 'seating',  true,  '20:00', 240),
  ('thinking_rooms',  'Thinking Rooms',    'ground', 'room',     false, '20:00', 120),
  ('first_floor',     'First Floor Tables','first',  'seating',  true,  '20:00', 240),
  ('charging_spots',  'Charging Spots',    'first',  'charging', true,  '20:00', 60);

-- 2. SPACES: every bookable thing (seat, thinking room, charging spot)
create table spaces (
  id bigint generated always as identity primary key,
  area_id text not null references areas(id),
  type text not null check (type in ('seat', 'room', 'charging')),
  label text not null,
  table_no int,
  seat_no int,
  capacity int not null default 1,
  min_group int not null default 1,
  has_power boolean not null default false
);

-- Reading Room East: 8 tables x 6 seats = 48 (power at every table)
insert into spaces (area_id, type, label, table_no, seat_no, has_power)
select 'reading_east', 'seat', 'RE-T' || t || '-S' || s, t, s, true
from generate_series(1, 8) as t, generate_series(1, 6) as s
order by t, s;

-- Reading Room West: 8 tables x 6 seats = 48 (power at every table)
insert into spaces (area_id, type, label, table_no, seat_no, has_power)
select 'reading_west', 'seat', 'RW-T' || t || '-S' || s, t, s, true
from generate_series(1, 8) as t, generate_series(1, 6) as s
order by t, s;

-- Central Library: 8 semicircle tables x 8 seats = 64 (no power)
insert into spaces (area_id, type, label, table_no, seat_no, has_power)
select 'central_library', 'seat', 'CL-T' || t || '-S' || s, t, s, false
from generate_series(1, 8) as t, generate_series(1, 8) as s
order by t, s;

-- First Floor: 6 circular tables x 6 seats = 36 (no power)
insert into spaces (area_id, type, label, table_no, seat_no, has_power)
select 'first_floor', 'seat', 'F1-T' || t || '-S' || s, t, s, false
from generate_series(1, 6) as t, generate_series(1, 6) as s
order by t, s;

-- Thinking Rooms: 6 rooms, 10 seats each, minimum group of 3
insert into spaces (area_id, type, label, capacity, min_group)
select 'thinking_rooms', 'room', 'Thinking Room ' || r, 10, 3
from generate_series(1, 6) as r;

-- Charging Spots: 10 spots behind the bookshelves
insert into spaces (area_id, type, label, has_power)
select 'charging_spots', 'charging', 'Charging Spot ' || c, true
from generate_series(1, 10) as c;

-- 3. RESERVATIONS: who booked what, and when
create extension if not exists btree_gist;

create table reservations (
  id bigint generated always as identity primary key,
  space_id bigint not null references spaces(id),
  user_id uuid not null references auth.users(id),
  start_time timestamptz not null,
  end_time timestamptz not null,
  group_size int not null default 1 check (group_size >= 1),
  status text not null default 'reserved'
    check (status in ('reserved', 'checked_in', 'completed', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  -- the database itself refuses double booking of the same space
  constraint no_double_booking exclude using gist (
    space_id with =,
    tstzrange(start_time, end_time) with &&
  ) where (status in ('reserved', 'checked_in'))
);

-- 4. LIVE VIEW: every space with its current status (free / reserved / occupied)
create view spaces_live as
select
  s.*,
  case r.status
    when 'checked_in' then 'occupied'
    when 'reserved'   then 'reserved'
    else 'free'
  end as status
from spaces s
left join reservations r
  on r.space_id = s.id
  and r.status in ('reserved', 'checked_in')
  and now() >= r.start_time
  and now() < r.end_time;

-- 5. SECURITY (Row Level Security)
alter table areas enable row level security;
alter table spaces enable row level security;
alter table reservations enable row level security;

create policy "anyone can read areas"  on areas  for select using (true);
create policy "anyone can read spaces" on spaces for select using (true);

create policy "users read own reservations"
  on reservations for select using (auth.uid() = user_id);
create policy "users create own reservations"
  on reservations for insert with check (auth.uid() = user_id);
create policy "users update own reservations"
  on reservations for update using (auth.uid() = user_id);

-- 6. CHECK: should return 48, 48, 64, 6, 36, 10
select area_id, count(*) from spaces group by area_id order by area_id;