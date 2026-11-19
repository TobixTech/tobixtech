-- Media inventory for Cloudflare R2 + Backblaze B2.
-- Release order: migration -> storage env vars -> API -> client integration.
-- New storage only; existing Vercel Blob URLs are retained for later migration.
create table if not exists public.media_assets (
 id uuid primary key default gen_random_uuid(),
 object_key text not null unique,
 file_name text not null,
 mime_type text not null,
 bytes bigint not null check (bytes > 0 and bytes <= 104857600),
 purpose text not null check (purpose in ('hostel','profile','study','advert','verification','receipt','general')),
 visibility text not null check (visibility in ('public','private')),
 status text not null default 'pending' check (status in ('pending','ready','failed')),
 primary_provider text not null default 'r2' check (primary_provider in ('r2','b2')),
 r2_ready boolean not null default false,
 b2_ready boolean not null default false,
 uploader_id uuid references auth.users(id) on delete set null,
 access_secret_hash text not null,
 ip_hash text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists media_assets_created_idx on public.media_assets(created_at desc);
create index if not exists media_assets_ip_idx on public.media_assets(ip_hash,created_at desc);
create index if not exists media_assets_replication_idx on public.media_assets(status,r2_ready,b2_ready);
alter table public.media_assets enable row level security;
revoke all on public.media_assets from anon,authenticated;
grant select,insert,update,delete on public.media_assets to service_role;
comment on table public.media_assets is 'Server-side inventory for newly uploaded media. Public delivery via controlled short-lived redirects; private requires authorization.';
