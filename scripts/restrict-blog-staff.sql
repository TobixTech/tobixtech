-- Review and apply explicitly. Keep the existing published-post SELECT policy.
begin;
alter table public.blog_posts enable row level security;
revoke truncate, references, trigger on public.blog_posts from public, anon, authenticated;
revoke insert, update, delete on public.blog_posts from public, anon;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

drop policy if exists "Admin full access blog" on public.blog_posts;
drop policy if exists "Verified staff manage blog" on public.blog_posts;
-- Match lib/admin-role.ts, using only server-assigned app metadata.
-- For ALL policies PostgreSQL also uses USING as WITH CHECK when omitted.
create policy "Verified staff manage blog" on public.blog_posts
  for all to authenticated
  using (
    (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin'
    or (select auth.jwt()) -> 'app_metadata' -> 'is_admin' = 'true'::jsonb
  );
commit;
