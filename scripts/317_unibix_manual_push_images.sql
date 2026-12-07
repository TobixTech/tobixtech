-- Optional first-party image for MANUAL campaigns only. Existing drafts stay text-only.
begin;
alter table public.unibix_fcm_announcements add column if not exists image_asset_id uuid;

create or replace function public.unibix_fcm_image_is_public(p_id uuid)
returns boolean language sql stable security invoker set search_path=''
as $$
  select exists (
    select 1 from public.media_assets m
      where m.id=p_id and m.status='ready' and m.visibility='public'
        and m.purpose in ('advert','general')
        and m.mime_type in ('image/jpeg','image/png','image/webp')
        and m.bytes between 1 and 1000000 and (m.r2_ready or m.b2_ready)
  );
$$;

create or replace function public.unibix_fcm_preview_image(
  p_actor uuid,p_title text,p_body text,p_route text,p_image uuid
)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare result jsonb;
begin
  if not public.unibix_fcm_image_is_public(p_image) then
    return jsonb_build_object('code','invalid_image');
  end if;
  result:=public.unibix_fcm_preview(p_actor,p_title,p_body,p_route);
  update public.unibix_fcm_announcements set image_asset_id=p_image
    where id=(result->>'id')::uuid and actor=p_actor and queued_at is null and image_asset_id is null;
  if not found then raise exception 'Could not attach campaign image'; end if;
  return result||jsonb_build_object('imageAssetId',p_image);
end;
$$;
revoke all on function public.unibix_fcm_image_is_public(uuid),
  public.unibix_fcm_preview_image(uuid,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.unibix_fcm_image_is_public(uuid),
  public.unibix_fcm_preview_image(uuid,text,text,text,uuid) to service_role;
commit;
