-- Apply only after scripts/307_unibix_owned_booking_requests.sql and the centre migration.
begin;
-- Only new solo requests enter the managed workflow. Issued agreements
-- retain their existing lifetime, payment status and receipt checks.
alter table public.unibix_owned_booking_requests add column managed_visit uuid references public.plus_visits;
create function public.plus_guard_hold() returns trigger language plpgsql security definer set search_path='' as $$
declare v uuid; begin
 if tg_op='INSERT' then
   if not (select rentals from public.plus_policy) then return new; end if;
 elsif old.managed_visit is null or new.state='declined' then return new;
 end if;
 select id into v from public.plus_visits where student=new.owner_uid and listing=new.listing_id
 and status='held' and hold_until>now() and quoted_ngn=new.accepted_rent for update;
 if v is null then raise exception 'Current approved rent and hold required'; end if;
 new.managed_visit:=v;
 return new;
end $$;
create trigger plus_check_hold before insert or update of state,accepted_rent on public.unibix_owned_booking_requests for each row execute function public.plus_guard_hold();

revoke all on function public.plus_guard_hold() from public,anon,authenticated;
commit;
