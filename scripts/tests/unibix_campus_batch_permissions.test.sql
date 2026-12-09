-- Disposable database only. Requires the four campus schemas and synthetic auth.users fixture.
begin;
do $$
declare seller uuid:=gen_random_uuid(); buyer uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid();
 item uuid:=gen_random_uuid(); inquiry uuid; post uuid; child uuid;
begin
 insert into auth.users(id) values(seller),(buyer),(outsider);
 if has_table_privilege('authenticated','public.unibix_anonymous_talk_posts','SELECT') or
    has_table_privilege('anon','public.unibix_marketplace_inquiries','SELECT') or
    has_function_privilege('authenticated','public.unibix_marketplace_inquire(uuid,uuid,text)','EXECUTE') or
    has_function_privilege('authenticated','public.unibix_cbt_leaderboard(uuid)','EXECUTE') then
   raise exception 'private model permissions not isolated';
 end if;
 insert into public.unibix_marketplace_listings(id,seller_id,category,campus,title,description,condition,price_naira)
 values(item,seller,'textbooks','oye','Synthetic textbook','Synthetic private test listing','good',1000);
 if public.unibix_marketplace_inquire(item,buyer,'A test enquiry') is not null then raise exception 'draft accepted inquiry'; end if;
 update public.unibix_marketplace_listings set state='published' where id=item;
 inquiry:=public.unibix_marketplace_inquire(item,buyer,'A test enquiry');
 if inquiry is null or inquiry is distinct from public.unibix_marketplace_inquire(item,buyer,'Ignored retry') then raise exception 'inquiry idempotency'; end if;
 if public.unibix_marketplace_reply(inquiry,outsider,'Unauthorized reply') then raise exception 'wrong seller reply'; end if;
 if not public.unibix_marketplace_reply(inquiry,seller,'Owner reply') then raise exception 'seller reply missing'; end if;
 if public.unibix_marketplace_reply(inquiry,seller,'Duplicate reply') then raise exception 'duplicate reply'; end if;
 update public.unibix_marketplace_listings set state='sold' where id=item;
 if public.unibix_marketplace_inquire(item,outsider,'New test after sale') is not null then raise exception 'sold accepted inquiry'; end if;
 if public.unibix_anonymous_talk_submit(seller,null,'Synthetic campus topic') <> 'pending' then raise exception 'topic not pending'; end if;
 select id into post from public.unibix_anonymous_talk_posts where author_uid=seller;
 if public.unibix_anonymous_talk_submit(buyer,post,'Pending topic reply') <> 'not_found' then raise exception 'reply to pending topic'; end if;
 if public.unibix_anonymous_talk_review(outsider,post,'approve') <> 'approved' then raise exception 'topic approval'; end if;
 if public.unibix_anonymous_talk_submit(buyer,post,'Test moderated reply') <> 'pending' then raise exception 'reply not held'; end if;
 select id into child from public.unibix_anonymous_talk_posts where author_uid=buyer;
 if public.unibix_anonymous_talk_review(outsider,child,'approve') <> 'approved' then raise exception 'reply approval'; end if;
 if public.unibix_anonymous_talk_report(buyer,post,'other') <> 'reported' or
    public.unibix_anonymous_talk_report(buyer,post,'other') <> 'reported' then raise exception 'report retry'; end if;
 if (select count(*) from public.unibix_anonymous_talk_reports where post_id=post) <> 1 then raise exception 'duplicate report'; end if;
 if public.unibix_anonymous_talk_review(outsider,post,'remove') <> 'removed' then raise exception 'staff removal'; end if;
end $$;
rollback;
