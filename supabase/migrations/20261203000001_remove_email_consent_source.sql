-- Remove the consent_source classification from email preferences.
-- Keep opted_in as the user's marketing subscription preference.
alter table public.email_preferences
  drop column if exists consent_source;
