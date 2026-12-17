-- =====================================================
-- emptyseat: live availability views and realtime
-- Already applied in Supabase. Safe to rerun.
-- Run AFTER 01_schema.sql and 02_auth_and_security.sql
-- =====================================================

-- ===== 1. Add a "last changed" marker to spaces (used for live updates) =====
alter table public.spaces
  add column if not exists last_changed timestamptz not null default now();

-- ===== 2. Rebuild the live view with area details =====
drop view if exists public.area_availability;
drop view if exists public.library_summary;
drop view if exists public.spaces_live;

create view public.spaces_live as
select
  s.id, s.area_id, s.type, s.label, s.table_no, s.seat_no,
  s.capacity, s.min_group, s.has_power, s.last_changed,
  a.name  as area_name,
  a.floor as floor,
  a.kind  as area_kind,
  a.is_silent,
  case r.status
    when 'checked_in' then 'occupied'
    when 'reserved'   then 'reserved'
    else 'free'
  end as status,
  r.end_time as busy_until
from public.spaces s
join public.areas a on a.id = s.area_id
left join public.reservations r
  on r.space_id = s.id
  and r.status in ('reserved', 'checked_in')
  and now() >= r.start_time
  and now() <  r.end_time;

-- ===== 3. Counts per area (for the dashboard and area tabs) =====
create view public.area_availability as
select
  a.id as area_id, a.name, a.floor, a.kind, a.is_silent,
  a.opens_at, a.closes_at, a.max_booking_minutes,
  count(l.id)                                       as total,
  count(l.id) filter (where l.status = 'free')      as free,
  count(l.id) filter (where l.status = 'reserved')  as reserved,
  count(l.id) filter (where l.status = 'occupied')  as occupied
from public.areas a
left join public.spaces_live l on l.area_id = a.id
group by a.id;

-- ===== 4. Counts for the whole library =====
create view public.library_summary as
select
  count(*)                                    as total,
  count(*) filter (where status = 'free')     as free,
  count(*) filter (where status = 'reserved') as reserved,
  count(*) filter (where status = 'occupied') as occupied
from public.spaces_live;

grant select on public.spaces_live, public.area_availability, public.library_summary
  to anon, authenticated;

-- ===== 5. Realtime: mark a space as changed whenever its reservation changes =====
create or replace function public.touch_space_on_reservation_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    update public.spaces set last_changed = now() where id = old.space_id;
    return old;
  end if;

  update public.spaces set last_changed = now() where id = new.space_id;

  if tg_op = 'UPDATE' and old.space_id <> new.space_id then
    update public.spaces set last_changed = now() where id = old.space_id;
  end if;
  return new;
end; $$;

drop trigger if exists reservation_touch_space on public.reservations;
create trigger reservation_touch_space
  after insert or update or delete on public.reservations
  for each row execute function public.touch_space_on_reservation_change();

-- ===== 6. Turn on realtime for the spaces table =====
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'spaces'
  ) then
    alter publication supabase_realtime add table public.spaces;
  end if;
end $$;