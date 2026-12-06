-- Release only after the admin API and all legitimate website writers are verified.
begin;
drop policy if exists talk_posts_authed_all on public.talk_posts;
drop policy if exists talk_comments_anon_insert on public.talk_comments;
drop policy if exists talk_comments_anon_update on public.talk_comments;
drop policy if exists talk_likes_anon_insert on public.talk_likes;
drop policy if exists talk_likes_anon_delete on public.talk_likes;
revoke insert, update, delete, truncate on public.talk_posts, public.talk_comments, public.talk_likes from public, anon, authenticated;
commit;
