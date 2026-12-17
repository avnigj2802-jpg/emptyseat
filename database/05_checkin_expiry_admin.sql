-- =====================================================
-- emptyseat: check-in, expiry and admin tools (Day 5)
-- Already applied in Supabase. Safe to rerun.
-- Library time zone is set in admin_stats below ('Asia/Kolkata'). Change it if needed.
-- =====================================================

-- ===== 1. A seat becomes free as soon as its 15-minute check-in time runs out =====
create or replace view public.spaces_live as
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
  and now() <  r.end_time
  and (r.status = 'checked_in' or r.checkin_deadline is null or r.checkin_deadline >= now());

-- ===== 2. check_in: verify a QR code and mark the booking as checked in =====
create or replace function public.check_in(p_qr_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  -- true  = a student may scan their own QR (good for a one-phone demo)
  -- false = only an admin (librarian) can check people in
  v_allow_self_checkin constant boolean := true;
  v_row   public.reservations;
  v_label text;
  v_area  text;
  v_name  text;
begin
  if v_uid is null then
    raise exception 'Please log in first.';
  end if;

  select * into v_row from public.reservations
   where qr_token = p_qr_token for update;

  if not found then
    raise exception 'Invalid QR code.';
  end if;

  if v_row.user_id <> v_uid and not public.is_admin() then
    raise exception 'This QR code belongs to another student.';
  end if;

  if v_row.user_id = v_uid and not public.is_admin() and not v_allow_self_checkin then
    raise exception 'Please show your QR code at the library desk to check in.';
  end if;

  if v_row.status = 'checked_in' then
    raise exception 'This booking is already checked in.';
  elsif v_row.status <> 'reserved' then
    raise exception 'This booking is % and cannot be used.', v_row.status;
  end if;

  if now() > v_row.checkin_deadline or now() >= v_row.end_time then
    raise exception 'This booking expired because it was not checked in within 15 minutes.';
  end if;

  update public.reservations
     set status = 'checked_in', checked_in_at = now()
   where id = v_row.id
   returning * into v_row;

  select s.label, a.name into v_label, v_area
    from public.spaces s join public.areas a on a.id = s.area_id
   where s.id = v_row.space_id;

  select full_name into v_name from public.profiles where id = v_row.user_id;

  return jsonb_build_object(
    'reservation_id', v_row.id,
    'status',         v_row.status,
    'seat',           v_label,
    'area',           v_area,
    'student',        v_name,
    'checked_in_at',  v_row.checked_in_at,
    'ends_at',        v_row.end_time
  );
end;
$$;

-- ===== 3. expire_overdue_reservations: the cleanup job =====
create or replace function public.expire_overdue_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expired integer;
begin
  -- nobody checked in within 15 minutes (or the booking time already ended)
  update public.reservations
     set status = 'expired'
   where status = 'reserved'
     and (checkin_deadline < now() or end_time <= now());
  get diagnostics v_expired = row_count;

  -- checked-in bookings whose time is over
  update public.reservations
     set status = 'completed'
   where status = 'checked_in'
     and end_time <= now();

  return v_expired;
end;
$$;

-- ===== 4. Admin views (they show nothing to non-admins) =====
create or replace view public.admin_reservations as
select r.id, r.status, r.group_size,
       r.start_time, r.end_time, r.checkin_deadline, r.checked_in_at, r.created_at,
       s.id as space_id, s.label, s.type, a.name as area_name, a.floor,
       p.full_name as student_name, p.email as student_email
from public.reservations r
join public.spaces s on s.id = r.space_id
join public.areas  a on a.id = s.area_id
left join public.profiles p on p.id = r.user_id
where public.is_admin();

create or replace view public.admin_stats as
select
  count(*) filter (where status = 'checked_in')                                as occupied_now,
  count(*) filter (where status = 'reserved' and checkin_deadline >= now())    as waiting_for_checkin,
  count(*) filter (where status = 'expired'
    and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) as no_shows_today,
  count(*) filter (where status = 'cancelled'
    and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) as cancelled_today,
  count(*) filter (where status in