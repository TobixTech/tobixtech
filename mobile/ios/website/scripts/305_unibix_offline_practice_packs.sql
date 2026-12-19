-- Draft only. Do not activate until reviewed and the supported mobile route is deployed.
-- The pool is intentionally separate from practice_questions/exam_attempts.
-- Publication permits an authenticated student to save these practice answers on-device.
begin;
create table if not exists public.unibix_offline_practice_packs (
  id text primary key check (id ~ '^[a-z0-9]([a-z0-9-]{0,78}[a-z0-9])?$'),
  version integer not null default 1 check (version between 1 and 1000000),
  course_code text not null check (course_code ~ '^[A-Z0-9][A-Z0-9 -]{0,24}$'),
  title text not null check (char_length(btrim(title)) between 1 and 140),
  summary text not null default '' check (char_length(summary) <= 1000),
  provenance text not null default 'independently-authored-offline-practice'
    check (provenance = 'independently-authored-offline-practice'),
  question_count integer not null check (question_count between 1 and 60),
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) = question_count
    and octet_length(questions::text) <= 82000),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.unibix_offline_practice_packs enable row level security;
revoke all on table public.unibix_offline_practice_packs from public, anon, authenticated;
grant select, insert, update, delete on table public.unibix_offline_practice_packs to service_role;

-- Seed a reviewed starter draft, not a copy of any official question bank.
-- The release reviewer must separately approve making these keys downloadable and enable UNIBIX_OFFLINE_CBT_ENABLED.
insert into public.unibix_offline_practice_packs
  (id, course_code, title, summary, question_count, questions, is_published)
values ('campus-number-skills','PRACTICE','Campus Number Skills','A short untimed mix of arithmetic, proportions, totals and data interpretation.',12,
  $pack$[
    {"id":"q1","prompt":"The library lends 56 of its 80 desk lights. What fraction remains available in simplest form?","choices":["7/10","3/10","7/24","1/4"],"answer":1,"explanation":"24 lights remain. Divide both the numerator and denominator of 24/80 by 8 to get 3/10."},
    {"id":"q2","prompt":"A print shop charges ₦80 per page plus a single ₦150 binding fee. What is the total to print and bind 12 pages?","choices":["₦960","₦1,030","₦1,800","₦1,110"],"answer":3,"explanation":"Multiplying 12 by ₦80 gives ₦960. Add the one-time ₦150 binding fee to get ₦1,110."},
    {"id":"q3","prompt":"A club records 4, 11, 8, 2 and 15 registrations on five days. Which value is the median?","choices":["8","11","4","15"],"answer":0,"explanation":"Sort the values to get 2, 4, 8, 11 and 15. The third value is the middle one."},
    {"id":"q4","prompt":"At 09:35, a study group begins a 50-minute reading session. At what time does the session finish?","choices":["10:05","09:85","10:25","10:35"],"answer":2,"explanation":"The first 25 minutes take you to 10:00. The other 25 minutes take you to 10:25."},
    {"id":"q5","prompt":"A notebook costs ₦1,200. A student pays 15% less during a sale. How much do they pay?","choices":["₦1,180","₦180","₦1,020","₦1,380"],"answer":2,"explanation":"15% of ₦1,200 is ₦180. Subtracting that discount leaves ₦1,020."},
    {"id":"q6","prompt":"A 2.4-litre water jug fills four identical bottles with nothing left over. How much goes into one bottle?","choices":["0.6 litres","0.06 litres","0.8 litres","1.4 litres"],"answer":0,"explanation":"Divide the 2.4 litres equally among four bottles: 2.4 divided by 4 is 0.6."},
    {"id":"q7","prompt":"Seven students score an average of 12 on a quiz. What is the sum of their scores?","choices":["19","60","72","84"],"answer":3,"explanation":"The mean is total divided by count. Multiplying the mean by 7 gives a total of 84."},
    {"id":"q8","prompt":"The ratio of notes to tutorial sheets in an inbox is 3:5. If there are 32 files and no other files, how many are notes?","choices":["20","12","6","18"],"answer":1,"explanation":"The ratio has 8 equal parts. Each contains 32 ÷ 8 = 4 files, so notes take 3 × 4 = 12."},
    {"id":"q9","prompt":"A notice is read by 18 students on Monday and 27 students on Tuesday. What is the increase as a percentage of Monday's reader count?","choices":["9%","33⅓%","50%","150%"],"answer":2,"explanation":"The increase is 9 readers. Divide it by Monday's 18 readers and multiply by 100 to get 50%."},
    {"id":"q10","prompt":"A rectangular noticeboard measures 1.5 m by 0.8 m. What is its perimeter?","choices":["4.6 m","2.3 m","1.2 m","3.8 m"],"answer":0,"explanation":"The perimeter follows all four sides. Double the sum 1.5 m + 0.8 m to get 4.6 m."},
    {"id":"q11","prompt":"A timetable lists three Monday sessions and five Thursday sessions. If one of these eight sessions is selected uniformly at random, what is the probability it is on Thursday?","choices":["3/5","3/8","1/2","5/8"],"answer":3,"explanation":"Five allowed outcomes are on Thursday and eight sessions can be selected, so the probability is 5/8."},
    {"id":"q12","prompt":"A study app shows 0.35 GB in one download and 0.48 GB in another. Approximately how much do they use together?","choices":["0.13 GB","0.83 GB","0.65 GB","1.83 GB"],"answer":1,"explanation":"Add the decimals by place value: 0.35 + 0.48 = 0.83 GB."}
  ]$pack$::jsonb, false)
on conflict (id) do nothing;
commit;

