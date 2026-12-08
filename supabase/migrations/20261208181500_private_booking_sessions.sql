-- Restrict new server-owned rows without broadening or implicitly linking legacy rows.
alter table public.chat_histories
  add column if not exists booking_flow text;
alter table public.chat_histories enable row level security;
alter table public.agreement_codes enable row level security;

create policy private_booking_chat_read on public.chat_histories as restrictive
  for select to anon, authenticated using (auth_user_id is null or auth_user_id = (select auth.uid()));
create policy private_booking_chat_insert on public.chat_histories as restrictive
  for insert to anon, authenticated with check (auth_user_id is null and booking_flow is null);
create policy private_booking_chat_update on public.chat_histories as restrictive
  for update to anon, authenticated using (auth_user_id is null and booking_flow is null)
  with check (auth_user_id is null and booking_flow is null);
create policy private_booking_chat_delete on public.chat_histories as restrictive
  for delete to anon, authenticated using (auth_user_id is null and booking_flow is null);

create policy private_booking_code_read on public.agreement_codes as restrictive
  for select to anon, authenticated using (auth_user_id is null or auth_user_id = (select auth.uid()));
create policy private_booking_code_insert on public.agreement_codes as restrictive
  for insert to anon, authenticated with check (auth_user_id is null);
create policy private_booking_code_update on public.agreement_codes as restrictive
  for update to anon, authenticated using (auth_user_id is null) with check (auth_user_id is null);
create policy private_booking_code_delete on public.agreement_codes as restrictive
  for delete to anon, authenticated using (auth_user_id is null);
