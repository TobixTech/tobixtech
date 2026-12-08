-- Draft rollout dependency: serialize inventory admission for legacy and verified housing writers.
-- Apply only with the matching settlement rollout; a paid legacy transition stays counted
-- until its independent stock change has been reconciled rather than free a room prematurely.
create table public.booking_room_paid_transitions (
  group_id uuid primary key references public.booking_groups(id) on delete restrict,
  accommodation_id uuid not null references public.accommodations(id) on delete restrict,
  started_at timestamptz not null default now()
);
alter table public.booking_room_paid_transitions enable row level security;
revoke all on public.booking_room_paid_transitions from public, anon, authenticated;
grant select on public.booking_room_paid_transitions to service_role;
create index booking_room_paid_transitions_listing on public.booking_room_paid_transitions(accommodation_id);

create or replace function public.enforce_booking_room_capacity()
returns trigger language plpgsql security definer set search_path='' as $capacity$
declare
  target public.accommodations%rowtype;
  previous_holding boolean := false;
  request_holding boolean;
  held bigint;
begin
  -- Settlement must not silently move a held room to another listing.
  if tg_op='UPDATE' then
    if old.accommodation_id is distinct from new.accommodation_id then
      if old.status in ('forming','complete','paid') or exists (
        select 1 from public.booking_payments p where p.group_id=old.id
          and p.status in ('pending','awaiting_receipt','paid','success','successful','completed','released')
      ) then
        raise exception using errcode='23514', message='A held booking group cannot change listings';
      end if;
    end if;
    previous_holding := old.status in ('forming','complete')
      and (old.expires_at is null or old.expires_at>statement_timestamp())
      and old.accommodation_id is not distinct from new.accommodation_id;
    if new.status is not distinct from old.status and new.expires_at is not distinct from old.expires_at
       and new.accommodation_id is not distinct from old.accommodation_id then
      return new;
    end if;
  end if;

  request_holding := new.status in ('forming','complete')
    and (new.expires_at is null or new.expires_at>statement_timestamp());
  if not request_holding and new.status <> 'paid' then return new; end if;
  if new.accommodation_id is null then
    raise exception using errcode='23514',message='A held booking group requires a listing';
  end if;

  select * into target from public.accommodations a where a.id=new.accommodation_id for update;
  if not found then raise exception using errcode='23514',message='Booking listing not found'; end if;

  if new.status='paid' then
    -- The row already exists on an ordinary payment transition. Newly inserted paid
    -- groups need a dedicated migration, not a path that skips inventory admission.
    if tg_op='INSERT' then raise exception using errcode='23514',message='A paid group must come from a reserved booking'; end if;
    if old.status <> 'paid' then
      insert into public.booking_room_paid_transitions(group_id,accommodation_id)
        values(new.id,new.accommodation_id) on conflict(group_id) do nothing;
    end if;
    return new;
  end if;

  if not previous_holding then
    if target.is_available is distinct from true or coalesce(target.rooms_available,0)<1 then
      raise exception using errcode='23514',message='No room is available for a new booking group';
    end if;
    select count(*) into held from public.booking_groups g
      where g.accommodation_id=new.accommodation_id and g.id is distinct from new.id
        and (
          (g.status in ('forming','complete') and (g.expires_at is null or g.expires_at>statement_timestamp()))
          or exists(select 1 from public.booking_room_paid_transitions t where t.group_id=g.id)
          or (g.status<>'paid' and exists(select 1 from public.booking_payments p where p.group_id=g.id
            and p.status in ('pending','awaiting_receipt','paid','success','successful','completed','released')))
        );
    if held >= target.rooms_available then
      raise exception using errcode='23514',message='The remaining rooms are already held';
    end if;
  end if;
  return new;
end;
$capacity$;
revoke all on function public.enforce_booking_room_capacity() from public,anon,authenticated,service_role;
create trigger require_room_capacity_on_group_admission
before insert or update of status, accommodation_id, expires_at on public.booking_groups
for each row execute function public.enforce_booking_room_capacity();
