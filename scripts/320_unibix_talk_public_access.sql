-- Apply only after the public post page no longer requests private identity columns.
begin;
drop policy if exists talk_posts_authed_all on public.talk_posts;
drop policy if exists talk_comments_anon_insert on public.talk_comments;
drop policy if exists talk_comments_anon_update on public.talk_comments;
drop policy if exists talk_likes_anon_insert on public.talk_likes;
drop policy if exists talk_likes_anon_delete on public.talk_likes;
revoke insert, update, delete, truncate on public.talk_posts, public.talk_comments, public.talk_likes from public, anon, authenticated;
-- Private account IDs must never become publicly readable when native comments go live.
drop policy if exists talk_likes_public_read on public.talk_likes;
revoke select on public.talk_likes from public, anon, authenticated;
revoke select on public.talk_comments from public, anon, authenticated;
revoke select (user_id, visitor_id) on public.talk_comments from public, anon, authenticated;
grant select (id, post_id, parent_comment_id, display_name, body, is_tobix_reply,
              like_count, created_at, is_hidden, is_featured, featured_at)
  on public.talk_comments to anon, authenticated;
commit;
