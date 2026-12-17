begin;
create function public.cbt_save_gemini(candidate text) returns boolean
language plpgsql security definer set search_path='' as $$
declare existing uuid;
begin
 if candidate is null or candidate !~ '^(AQ[.]|AIza)[a-zA-Z0-9_.-]{30,500}$' then return false; end if;
 perform pg_advisory_xact_lock(hashtext('cbt.gemini.v1'));
 select id into existing from vault.secrets where name='cbt.gemini.v1';
 if existing is null then
   perform vault.create_secret(candidate,'cbt.gemini.v1');
 else
   perform vault.update_secret(existing,candidate);
 end if;
 return true;
exception when others then return false;
end $$;
create function public.cbt_worker_gemini() returns text
language sql security definer set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='cbt.gemini.v1'
$$;
revoke all on function public.cbt_save_gemini(text),public.cbt_worker_gemini() from public,anon,authenticated;
grant execute on function public.cbt_save_gemini(text),public.cbt_worker_gemini() to service_role;
commit;
