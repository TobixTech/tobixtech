create function public.plus_adjust(p_actor uuid,p_student uuid,p_operation text,p_units int,p_reason text,p_ticket uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare r text:='staff:'||p_ticket; begin
 if p_actor is null or p_student is null or p_ticket is null or coalesce(length(trim(p_reason)),0) not between 4 and 300 then raise exception 'invalid adjustment'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_student::text,31));
 perform public.plus_access(p_student);
 if exists(select from public.plus_audit where detail->>'ticket'=r) then return; end if;
 if p_operation='grant' and p_units between 1 and 180 then
   if exists(select from public.plus_ledger where owner_id=p_student and status='paid' and expires>now()) then raise exception 'existing pass'; end if;
   insert into public.plus_ledger(ref,owner_id,amount,kind,months,status,paid_at,starts,expires)
   values(r,p_student,0,'grant',1,'paid',now(),now(),now()+make_interval(days=>p_units));
 elsif p_operation='revoke' then
   update public.plus_ledger set expires=now() where owner_id=p_student and kind='grant' and status='paid' and expires>now();
   if not found then raise exception 'no staff grant'; end if;
 elsif p_operation='credit' and p_units between 1 and 10 then
   if not (select ai_meter from public.plus_policy) then raise exception 'meter inactive'; end if;
   insert into public.plus_usage(ticket,subject,kind) select r||':'||i,p_student::text,'bonus_ai' from generate_series(1,p_units) i;
 elsif p_operation='clear' then
   update public.plus_usage set state='failed' where subject=p_student::text and day=(now() at time zone 'Africa/Lagos')::date and ticket like 'staff:%' and kind='bonus_ai' and state='done';
   if not found then raise exception 'no credit'; end if;
 else raise exception 'invalid action'; end if;
 insert into public.plus_audit(actor,action,detail) values(p_actor,'student.'||p_operation,jsonb_build_object('student',p_student,'reason',p_reason,'units',p_units,'ticket',r));
end $$;
revoke all on function public.plus_adjust(uuid,uuid,text,int,text,uuid) from public,anon,authenticated;
grant execute on function public.plus_adjust(uuid,uuid,text,int,text,uuid) to service_role;
