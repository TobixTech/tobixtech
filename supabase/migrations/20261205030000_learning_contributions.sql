insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('learning-contributions','learning-contributions',false,4000000,array['application/pdf'])
on conflict (id) do nothing;

create table public.learning_contributions (
 id uuid primary key default gen_random_uuid(),
 student_id uuid references auth.users(id) on delete set null,
 course_code text check (length(course_code) between 2 and 32),
 department text not null check (length(department) between 2 and 100),
 kind text not null check (kind in ('past_questions','study_guide','both','request_pdf','pdf','question_text')),
 status text not null default 'new' check (status in ('uploading','new','reviewed','rejected')),
 rights_confirmed boolean not null default false,
 file_name text,
 question_text text check (length(question_text) between 20 and 12000),
 notes text check (length(notes) <= 500),
 created_at timestamptz not null default now(),
 check ((kind='pdf')=(file_name is not null)),
 check ((kind='question_text')=(question_text is not null)),
 check ((kind in ('pdf','question_text'))=rights_confirmed),
 check (kind not in ('pdf','question_text') or course_code is not null),
 check (status<>'uploading' or kind='pdf')
);
alter table public.learning_contributions enable row level security;
revoke all on public.learning_contributions from anon, authenticated;
grant select,insert,update,delete on public.learning_contributions to service_role;
create index learning_contributions_rate_idx on public.learning_contributions(student_id,created_at desc);
create function public.check_learning_contribution_rate() returns trigger language plpgsql set search_path='' as $$
begin
  if new.student_id is null then raise exception 'Missing contributor'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('learning-contributions:' || new.student_id::text,0));
  if (select count(*) from public.learning_contributions where student_id=new.student_id and created_at>=now()-interval '1 day')>=5 then
    raise exception 'Daily contribution limit reached';
  end if;
  return new;
end
$$;
create trigger learning_contributions_rate before insert on public.learning_contributions
for each row execute function public.check_learning_contribution_rate();

-- Explicit deny for this private bucket even if another storage policy is broad.
create policy "Learning contributions are service only" on storage.objects
as restrictive for all to anon, authenticated
using (bucket_id <> 'learning-contributions') with check (bucket_id <> 'learning-contributions');
