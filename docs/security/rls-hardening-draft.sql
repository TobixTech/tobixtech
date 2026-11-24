-- SECURITY REVIEW DRAFT ONLY. DO NOT EXECUTE ON PRODUCTION.
-- Blocking dependencies:
-- 1) Migrate app/booking/[code]/page.tsx to scoped server reads.
-- 2) Migrate booking-status-client.tsx and booking-extras-panel.tsx off direct PostgREST.
-- 3) Bind chat rows to verified auth.uid() and migrate /api/accommodation/history.
-- 4) Test legacy booking links, roommate flows, admin and payment status on staging.
-- These rules remove unrestricted public read/update access to private data.
alter table public.chat_histories add column if not exists auth_user_id uuid references auth.users(id);
alter table public.agreement_codes add column if not exists auth_user_id uuid references auth.users(id);
drop policy if exists chat_admin_all on public.chat_histories;
drop policy if exists chat_insert_own on public.chat_histories;
drop policy if exists chat_read_own on public.chat_histories;
drop policy if exists chat_update_own on public.chat_histories;
drop policy if exists codes_admin_all on public.agreement_codes;
drop policy if exists codes_public_insert on public.agreement_codes;
drop policy if exists codes_public_read_own on public.agreement_codes;
create policy chat_admin_verified on public.chat_histories
 for all to authenticated
 using ((auth.jwt()->'app_metadata'->>'role'='admin') or (auth.jwt()->'app_metadata'->>'is_admin')='true')
 with check ((auth.jwt()->'app_metadata'->>'role'='admin') or (auth.jwt()->'app_metadata'->>'is_admin')='true');
create policy chat_owner_read_verified on public.chat_histories
 for select to authenticated using (auth_user_id=(select auth.uid()));
create policy code_admin_verified on public.agreement_codes
 for all to authenticated
 using ((auth.jwt()->'app_metadata'->>'role'='admin') or (auth.jwt()->'app_metadata'->>'is_admin')='true')
 with check ((auth.jwt()->'app_metadata'->>'role'='admin') or (auth.jwt()->'app_metadata'->>'is_admin')='true');
create policy code_owner_read_verified on public.agreement_codes
 for select to authenticated using (auth_user_id=(select auth.uid()));
-- No public UPDATE/INSERT policy remains. Mutations go through authenticated,
-- server-authorized routes. No service-role key is ever exposed to browsers.
