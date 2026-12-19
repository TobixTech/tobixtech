create table public.unibix_daily_words (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('reflection','bible','quran')),
  title text not null check (char_length(btrim(title)) between 2 and 90),
  body text not null check (char_length(btrim(body)) between 5 and 1000),
  source text check (source is null or char_length(btrim(source)) between 3 and 160),
  arabic text check (arabic is null or char_length(btrim(arabic)) between 3 and 800),
  publish_on date,
  published boolean not null default false,
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  check (category = 'reflection' or source is not null),
  check ((category = 'quran') = (arabic is not null))
);
create unique index unibix_daily_words_one_scheduled_per_date
  on public.unibix_daily_words(publish_on) where published and publish_on is not null;
alter table public.unibix_daily_words enable row level security;
revoke all on public.unibix_daily_words from public, anon, authenticated;
grant select, insert, update on public.unibix_daily_words to service_role;

create function public.unibix_daily_word_for(p_day date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with scheduled as (
    select id, category, title, body, source, arabic
    from public.unibix_daily_words where published and publish_on = p_day
  ), rotating as (
    select id, category, title, body, source, arabic, row_number() over (order by created_at, id) as position,
      count(*) over () as count
    from public.unibix_daily_words where published and publish_on is null
  )
  select coalesce(
    (select to_jsonb(item) from scheduled item),
    (select to_jsonb(item) - 'position' - 'count' from rotating item
      where position = 1 + mod(mod((p_day - date '2026-01-01')::bigint, count) + count, count))
  );
$$;
revoke all on function public.unibix_daily_word_for(date) from public, anon, authenticated;
grant execute on function public.unibix_daily_word_for(date) to service_role;

insert into public.unibix_daily_words (id,category,title,body,source,arabic,published) values
 ('b1e00001-0000-4000-8000-000000000001','reflection','Begin with one thing','Pick one thing you can finish today. Give it your attention before you ask yourself to do more.',null,null,true),
 ('b1e00001-0000-4000-8000-000000000002','bible','A place to turn','God is our refuge and strength, a very present help in trouble.','Psalm 46:1 · World English Bible',null,true),
 ('b1e00001-0000-4000-8000-000000000003','quran','Ease with hardship','Indeed, with hardship comes ease.','Quran 94:5 · English rendering','فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',true),
 ('b1e00001-0000-4000-8000-000000000004','reflection','Make room for rest','Take a real break when your attention fades. Then return to one clear task instead of trying to recover the whole day at once.',null,null,true),
 ('b1e00001-0000-4000-8000-000000000005','bible','Encourage someone','Therefore exhort one another, and build each other up, even as you also do.','1 Thessalonians 5:11 · World English Bible',null,true),
 ('b1e00001-0000-4000-8000-000000000006','quran','Ask for knowledge','My Lord, increase me in knowledge.','Quran 20:114 · excerpt · English rendering','رَبِّ زِدْنِي عِلْمًا',true);
