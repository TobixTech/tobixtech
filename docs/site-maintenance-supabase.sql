-- Repeat-safe overview. Already applied to Supabase project hvilzrdcdcgtbxkkbjag.
create table if not exists public.site_maintenance_rules (
  path text primary key,
  enabled boolean not null default false,
  title text not null default 'We are working on this page',
  message text not null default 'This page is temporarily unavailable while we make improvements. Please check back shortly.',
  updated_at timestamptz not null default now(),
  constraint site_maintenance_path_valid check (
    path = '*' or (path ~ '^/[A-Za-z0-9/_-]*$' and length(path) <= 180 and path !~ '^/(admin|api|auth|maintenance)(/|$)')
  )
);
alter table public.site_maintenance_rules add column if not exists include_children boolean not null default false;
alter table public.site_maintenance_rules enable row level security;
revoke all on public.site_maintenance_rules from public, anon, authenticated;
grant select(path,enabled,include_children,title,message) on public.site_maintenance_rules to anon,authenticated;
drop policy if exists "Public can read maintenance notices" on public.site_maintenance_rules;
create policy "Public can read maintenance notices" on public.site_maintenance_rules for select to anon,authenticated using (true);
insert into public.site_maintenance_rules(path,enabled,title,message) values
 ('*',false,'TobixFuoye is getting an upgrade','We are making improvements to the website. Please check back shortly.'),
 ('/',false,'Our homepage is being refreshed','We are working on the homepage. Please check back shortly.'),
 ('/exam-practice',false,'CBT practice improvements in progress','We are improving the exam practice experience. Please check back shortly.'),
 ('/accommodation',false,'Accommodation updates in progress','We are updating accommodation resources. Please check back shortly.'),
 ('/admission',false,'Admission resources are being updated','We are updating admission guidance. Please check back shortly.'),
 ('/courses',false,'Courses are being improved','We are refreshing our digital courses. Please check back shortly.'),
 ('/talk',false,'Community maintenance','We are improving the community. Please check back shortly.'),
 ('/about',false,'About page improvements','We are updating this page. Please check back shortly.'),
 ('/contact',false,'Contact page improvements','We are updating this page. Please check back shortly.')
on conflict(path) do nothing;
