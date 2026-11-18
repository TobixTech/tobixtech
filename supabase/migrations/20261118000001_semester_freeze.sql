-- Semester-based CBT freezing. Deploy the CBT foundation before applying this migration.
-- All changes are additive: publishing, questions and historical attempts are preserved.

alter table public.practice_exams
  add column if not exists semester text not null default 'first',
  add column if not exists is_frozen boolean not null default false;
alter table public.cbt_exam_sets
  add column if not exists semester text not null default 'first',
  add column if not exists is_frozen boolean not null default false;

alter table public.practice_exams drop constraint if exists practice_exams_semester_check;
alter table public.practice_exams add constraint practice_exams_semester_check
  check (semester in ('first', 'second'));
alter table public.cbt_exam_sets drop constraint if exists cbt_exam_sets_semester_check;
alter table public.cbt_exam_sets add constraint cbt_exam_sets_semester_check
  check (semester in ('first', 'second'));

-- Existing legacy backfilled CBT sets inherit the source exam's semester and freeze state.
update public.cbt_exam_sets s
set semester = e.semester, is_frozen = e.is_frozen
from public.practice_exams e
where s.legacy_exam_id = e.id;

create index if not exists practice_exams_semester_freeze_idx
  on public.practice_exams (semester, published, is_frozen);
create index if not exists cbt_exam_sets_semester_freeze_idx
  on public.cbt_exam_sets (semester, publish_status, is_frozen);

-- A frozen set remains published and discoverable, but no new attempt can be created.
-- Database guards protect against direct API calls and the race between an availability
-- check and an INSERT. Existing attempts and submitted history remain untouched.
create or replace function public.guard_classic_exam_start()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from public.practice_exams e
    where e.id = new.exam_id and e.published = true and e.is_frozen = false
  ) then
    raise exception 'This exam is frozen or unavailable';
  end if;
  return new;
end $$;

drop trigger if exists guard_classic_exam_start on public.exam_attempts;
create trigger guard_classic_exam_start
before insert on public.exam_attempts
for each row execute function public.guard_classic_exam_start();

create or replace function public.guard_cbt_exam_start()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from public.cbt_exam_sets s
    where s.id = new.exam_set_id
      and s.publish_status = 'published' and s.is_frozen = false
  ) then
    raise exception 'This exam is frozen or unavailable';
  end if;
  return new;
end $$;

drop trigger if exists guard_cbt_exam_start on public.cbt_attempts;
create trigger guard_cbt_exam_start
before insert on public.cbt_attempts
for each row execute function public.guard_cbt_exam_start();

-- Called only by the server-side service role after a trusted admin check.
-- The updates to classic and next-generation CBT tables are atomic.
create or replace function public.admin_toggle_semester_freeze(
  p_semester text, p_frozen boolean
)
returns integer language plpgsql security invoker set search_path = '' as $$
declare v_legacy integer; v_next integer;
begin
  if p_semester not in ('first', 'second') then
    raise exception 'Invalid semester';
  end if;
  update public.practice_exams set is_frozen = p_frozen
  where semester = p_semester;
  get diagnostics v_legacy = row_count;

  update public.cbt_exam_sets set is_frozen = p_frozen
  where semester = p_semester;
  get diagnostics v_next = row_count;
  return v_legacy + v_next;
end $$;

create or replace function public.admin_toggle_exam_freeze(
  p_exam_id uuid, p_frozen boolean
)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare v_found boolean;
begin
  update public.practice_exams set is_frozen = p_frozen where id = p_exam_id;
  v_found = found;
  update public.cbt_exam_sets set is_frozen = p_frozen
  where legacy_exam_id = p_exam_id;
  return v_found;
end $$;

revoke execute on function public.guard_classic_exam_start() from public, anon, authenticated;
revoke execute on function public.guard_cbt_exam_start() from public, anon, authenticated;
revoke execute on function public.admin_toggle_semester_freeze(text, boolean) from public, anon, authenticated;
revoke execute on function public.admin_toggle_exam_freeze(uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_toggle_semester_freeze(text, boolean) to service_role;
grant execute on function public.admin_toggle_exam_freeze(uuid, boolean) to service_role;
