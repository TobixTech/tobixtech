alter table public.unibix_launch_controls
  add column if not exists booking_intake_open boolean
  check (feature = 'accommodations' or booking_intake_open is null);
