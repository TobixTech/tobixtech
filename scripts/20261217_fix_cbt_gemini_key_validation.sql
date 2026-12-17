
create or replace function public.cbt_save_gemini(candidate text) returns boolean
language plpgsql security definer set search_path='' as $$
declare existing uuid;
begin
 if candidate is null or candidate !~ '^(AQ[.]|AIza)[a-zA-Z0-9_.-]{30,}$' or length(candidate) > (case when left(candidate,3)='AQ.' then 503 else 504 end) then return false; end if;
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
revoke all on function public.cbt_save_gemini(text) from public,anon,authenticated;