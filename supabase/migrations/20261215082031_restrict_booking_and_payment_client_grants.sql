begin;

revoke insert, update, delete, truncate, references, trigger, maintain
  on table public.booking_groups from anon, authenticated;

revoke all privileges
  on table public.booking_payments, public.merge_proposals from anon, authenticated;

alter policy booking_groups_service_all on public.booking_groups to service_role;
alter policy booking_payments_service_all on public.booking_payments to service_role;
alter policy booking_payments_public_read on public.booking_payments to service_role;
alter policy merge_proposals_anon_read on public.merge_proposals to service_role;

do $$
declare
  client_role text;
begin
  foreach client_role in array array['anon','authenticated'] loop
    if has_table_privilege(client_role, 'public.booking_groups', 'INSERT, UPDATE, DELETE, TRUNCATE')
      or has_table_privilege(client_role, 'public.booking_payments', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
      or has_table_privilege(client_role, 'public.merge_proposals', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
      or not has_table_privilege(client_role, 'public.booking_groups', 'SELECT') then
      raise exception 'Unexpected booking grants for %', client_role;
    end if;
  end loop;
  if not exists (
    select 1 from pg_roles where rolname = 'service_role' and rolbypassrls
  ) or exists (
    select 1
    from unnest(array['public.booking_groups','public.booking_payments','public.merge_proposals']) as t(relation)
    cross join unnest(array['SELECT','INSERT','UPDATE','DELETE']) as p(privilege)
    where not has_table_privilege('service_role', t.relation, p.privilege)
  ) then
    raise exception 'Server booking permissions changed';
  end if;
end $$;

commit;
