create or replace function public.cbt_admin_courses() returns jsonb language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null or not exists(select 1 from auth.users u where u.id=auth.uid() and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()) and (u.raw_app_meta_data->>'role'='admin' or u.raw_app_meta_data->'is_admin'='true'::jsonb)) then raise insufficient_privilege; end if;
return (select jsonb_build_object('courses',coalesce(jsonb_agg(t),'[]'::jsonb)) from (select id,course_code,course_title,department,level,semester from public.academic_course_catalog where verification_status='verified' and level in (100,200,300,400) order by course_code,department)t);
end $$;
revoke all on function public.cbt_admin_courses() from public,anon;
grant execute on function public.cbt_admin_courses() to authenticated;