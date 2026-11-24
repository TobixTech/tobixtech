-- Public clients may read neither subscription tokens nor change consent.
-- Preferences and unsubscribe changes are performed by authenticated server handlers.
drop policy if exists "public can unsubscribe by token" on public.email_preferences;
revoke update, insert, delete on table public.email_preferences from anon, authenticated;
