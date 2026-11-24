-- STAGED ONLY: DO NOT RUN UNTIL private-chat-rls-migration code is
-- deployed, verified and old guest sessions have been QA-tested.
-- It removes direct browser/Data API access to all private chat messages.
begin;
alter table public.chat_histories enable row level security;
drop policy if exists chat_admin_all on public.chat_histories;
drop policy if exists chat_insert_own on public.chat_histories;
drop policy if exists chat_read_own on public.chat_histories;
drop policy if exists chat_update_own on public.chat_histories;
revoke select,insert,update,delete,truncate,references,trigger
  on table public.chat_histories from anon,authenticated;
commit;
-- Server routes must enforce the authorization themselves with service_role.
-- A random session UUID is a legacy bearer capability; account-linked chats
-- enforce auth_user_id ownership. Later replace anonymous session capabilities
-- with explicit verified identity on all old chats.
-- Verify permissions without reading student content:
-- select grantee,privilege_type from information_schema.role_table_grants
-- where table_schema='public' and table_name='chat_histories'
-- and grantee in ('anon','authenticated');
-- Rollback (policy restoration must be audited; DO NOT blindly restore true rules):
-- DO NOT apply this cutover if a rollback plan is not in place.
