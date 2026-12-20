-- Only normalize the two official origins when the slug and path already match.
-- Keep publication checks intact for mismatched guides and external links.
create function public.canonical_study_url() returns trigger language plpgsql set search_path='' as $$
declare path text := '/study-resources/guides/'||new.slug;
begin
 if new.reader->>'url' in ('https://tobixfuoye.com.ng'||path,'https://www.tobixfuoye.com.ng'||path) then
  new.reader:=jsonb_set(new.reader,'{url}',to_jsonb(path));
 end if;
 return new;
end $$;
revoke all on function public.canonical_study_url() from public,anon,authenticated;
create trigger canonical_study_url before insert or update of reader,slug on public.learning_publication_pairs
 for each row execute function public.canonical_study_url();
update public.learning_publication_pairs set reader=reader where reader->>'url' in
 ('https://tobixfuoye.com.ng/study-resources/guides/'||slug,'https://www.tobixfuoye.com.ng/study-resources/guides/'||slug);
