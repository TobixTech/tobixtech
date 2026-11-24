-- Additive migration for future authenticated ownership. Do not disable
-- legacy booking/chat policies until affected app routes have been moved.
alter table public.chat_histories add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
alter table public.agreement_codes add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
create index if not exists idx_chat_histories_auth_owner on public.chat_histories(auth_user_id) where auth_user_id is not null;
create index if not exists idx_agreement_codes_auth_owner on public.agreement_codes(auth_user_id) where auth_user_id is not null;
-- Intentionally no auto-backfill based on user_email, student_contact, or
-- occupant_email: those fields were not verified when historic rows were saved.
