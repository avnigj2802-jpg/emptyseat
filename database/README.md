# EmptySeat backend (Supabase)

EmptySeat stops library seats from being wasted. A student books a seat, then
must check in with a QR code within 15 minutes. If they don't, the seat is
released automatically.

## How the backend works
Supabase provides login, a PostgreSQL database and live updates, so no separate
server is needed. The rules are enforced inside the database, so they cannot be
bypassed from the website.

## Tables
- `areas`: the 6 library zones, with opening hours and maximum booking time
- `spaces`: every bookable seat, thinking room and charging spot (212 in total)
- `reservations`: who booked what, with status and QR token
- `profiles`: one row per user, with a role (`student` or `admin`)

## Views (read-only data for the website)
- `spaces_live`: every space with its live status (free / reserved / occupied)
- `area_availability`, `library_summary`: counts for the dashboard
- `my_reservations`: a student's own bookings
- `admin_reservations`, `admin_stats`: admin dashboard data (empty for students)

## Functions
- `reserve_space`: books a space after checking the time limit, opening hours
  and group size
- `cancel_reservation`: cancels a booking, or ends it early after check-in
- `check_in`: verifies the QR token and marks the booking as checked in
- `admin_release_space`: lets an admin free a stuck seat
- `expire_overdue_reservations`: runs every minute (pg_cron) and releases
  bookings that were not checked in within 15 minutes

## Rules enforced by the database
- A seat cannot be double booked
- A student can have only one active booking at a time
- Maximum booking time per area, and bookings must fit inside opening hours
- Thinking rooms need a group of 3 to 10 people
- Students can only read their own bookings, and cannot write to
  `reservations` directly
- Only admins can see the admin views or free a seat

## Setup order
Run the files in this order in the Supabase SQL Editor:
01_schema.sql (run once only), 02_auth_and_security.sql,
03_availability_and_realtime.sql, 04_booking_functions.sql,
05_checkin_expiry_admin.sql