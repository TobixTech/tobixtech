-- Email Studio saved-draft usability and preference-record reconciliation
-- Applied to the connected production Supabase project on 2026-11-24.
-- Missing preference rows are NOT evidence of marketing consent.
alter table public.email_preferences alter column opted_in set default false;
insert into public.email_preferences
  (email,opted_in,cbt_updates,community_updates,accommodation_updates,consent_source)
select lower(trim(p.email)),false,false,false,false,null
from public.user_profiles p
where p.email is not null and trim(p.email)<>''
and not exists (
  select 1 from public.email_preferences e where lower(e.email)=lower(trim(p.email))
)
on conflict(email) do nothing;
alter table public.email_campaigns add column if not exists headline text;
update public.email_campaigns set headline=name
 where headline is null and status='draft';
