-- =====================================================
-- emptyseat: booking functions (Day 4)
-- Library time zone is set below (v_tz). Change it if your library is elsewhere.
-- =====================================================

-- ===== reserve_space: book a seat / room / charging spot, starting now =====
create or replace function public.reserve_space(
  p_space_id bigint,
  p_duration_minutes int,
  p_group_size int default 1
)
returns public.reservations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid         uuid := auth.uid();
  v_tz constant text := 'Asia/Kolkata';
  v_now         timestamptz := now();
  v_end         timestamptz;
  v_group       int := coalesce(p_group_size, 1);
  v_space       public.spaces%rowtype;
  v_area        public.areas%rowtype;
  v_local_start time;
  v_local_end   time;
  v_constraint  text;
  v_row         public.reservations;
begin
  if v_uid is null then
    raise exception 'Please log in first.';
  end if;

  select * into v_space from public.spaces where id = p_space_id;
  if not found then
    raise exception 'This seat does not exist.';
  end if;

  select * into v_area from public.areas where id = v_space.area_id;

  if p_duration_minutes is null or p_duration_minutes <= 0 then
    raise exception 'Please choose how long you want to stay.';
  end if;

  if p_duration_minutes > v_area.max_booking_minutes then
    raise exception 'The maximum booking for % is % minutes.',
      v_area.name, v_area.max_booking_minutes;
  end if;

  -- opening hours (the whole booking must fit inside them)
  v_end         := v_now + make_interval(mins => p_duration_minutes);
  v_local_start := (v_now at time zone v_tz)::time;
  v_local_end   := (v_end at time zone v_tz)::time;

  if v_local_start < v_area.opens_at
     or v_local_end > v_area.closes_at
     or v_local_end <= v_local_start then
    raise exception '% is open from % to %. Your booking must fit inside these hours.',
      v_area.name, left(v_area.opens_at::text, 5), left(v_area.closes_at::text, 5);
  end if;

  -- group size
  if v_space.type = 'room' then
    if v_group < v_space.min_group or v_group > v_space.capacity then
      raise exception 'This room needs a group of % to % people.',
        v_space.min_group, v_space.capacity;
    end if;
  elsif v_group <> 1 then
    raise exception 'Seats and charging spots are for one person.';
  end if;

  -- free any booking whose 15-minute check-in time already passed
  update public.reservations
     set status = 'expired'
   where status = 'reserved'
     and checkin_deadline < v_now
     and (space_id = p_space_id or user_id = v_uid);

  -- create the booking; the database blocks double bookings by itself
  begin
    insert into public.reservations
      (space_id, user_id, start_time, end_time, group_size, status, checkin_deadline)
    values
      (p_space_id, v_uid, v_now, v_end, v_group, 'reserved', v_now + interval '15 minutes')
    returning * into v_row;
  exception
    when exclusion_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'no_double_booking' then
        raise exception 'Sorry, this seat was just taken. Please pick another one.';
      else
        raise exception 'You already have an active booking. Cancel it first.';
      end if;
  end;

  return v_row;
end;
$$;

-- ===== cancel_reservation: cancel, or leave early if already checked in =====
create or replace function public.cancel_reservation(p_reservation_id bigint)
returns public.reservations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.reservations;
begin
  if v_uid is null then
    raise exception 'Please log in first.';
  end if;

  select * into v_row from public.reservations
   where id = p_reservation_id for update;

  if not found then
    raise exception 'Booking not found.';
  end if;

  if v_row.user_id <> v_uid and not public.is_admin() then
    raise exception 'You can only cancel your own booking.';
  end if;

  if v_row.status = 'reserved' then
    update public.reservations set status = 'cancelled'
     where id = v_row.id returning * into v_row;

  elsif v_row.status = 'checked_in' then
    -- leaving early: finish the booking now so the seat is free for others
    update public.reservations
       set status = 'completed', end_time = least(end_time, now())
     where id = v_row.id returning * into v_row;

  else
    raise exception 'This booking is already % and cannot be cancelled.', v_row.status;
  end if;

  return v_row;
end;
$$;

-- ===== my_reservations: a student's own bookings with seat details =====
create or replace view public.my_reservations as
select r.id, r.space_id, r.status, r.start_time, r.end_time, r.group_size,
       r.checkin_deadline, r.checked_in_at, r.qr_token, r.created_at,
       s.label, s.type, s.area_id, a.name as area_name, a.floor
from public.reservations r
join public.spaces s on s.id = r.space_id
join public.areas  a on a.id = s.area_id
where r.user_id = auth.uid();

-- ===== who may call what =====
revoke all on function public.reserve_space(bigint, int, int)  from public, anon;
grant execute on function public.reserve_space(bigint, int, int)  to authenticated;

revoke all on function public.cancel_reservation(bigint) from public, anon;
grant execute on function public.cancel_reservation(bigint) to authenticated;

grant select on public.my_reservations to authenticated;