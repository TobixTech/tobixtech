-- Visual question support for scanned mathematics and geometric figures.
-- Additive: existing exam questions and attempts remain unchanged.
create table if not exists public.practice_question_visuals (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.practice_questions(id) on delete cascade,
  source_document text not null,
  source_page integer not null check (source_page between 1 and 10000),
  storage_path text not null unique,
  image_kind text not null default 'source_crop'
    check (image_kind in ('source_crop','diagram','graph')),
  alt_text text not null default '',
  transcription_status text not null default 'pending_review'
    check (transcription_status in ('pending_review','reviewed','rejected')),
  created_at timestamptz not null default now(),
  unique(question_id,storage_path)
);
create index if not exists practice_question_visuals_question_idx
 on public.practice_question_visuals(question_id);
alter table public.practice_question_visuals enable row level security;
-- Visuals are only exposed through server-side signed URLs; no public table reads.
revoke all on public.practice_question_visuals from anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('practice-math-figures','practice-math-figures',false,2097152,array['image/png','image/jpeg','image/webp'])
 on conflict(id) do nothing;
-- Only service-role code can upload and sign; do not create public storage policies.
