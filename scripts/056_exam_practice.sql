CREATE TABLE IF NOT EXISTS practice_exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  department text NOT NULL,
  level text NOT NULL,
  subject text NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
  total_questions integer NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
  published boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS practice_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES practice_exams(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text NOT NULL,
  option_d text NOT NULL,
  correct_option text NOT NULL CHECK (correct_option IN ('a', 'b', 'c', 'd')),
  explanation text,
  topic text,
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exam_id uuid NOT NULL REFERENCES practice_exams(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  score integer,
  correct_answers integer,
  wrong_answers integer,
  unanswered_questions integer,
  total_questions integer NOT NULL,
  percentage numeric(5, 2),
  time_used_seconds integer,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'expired')),
  performance_email_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS exam_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES practice_questions(id) ON DELETE CASCADE,
  selected_option text CHECK (selected_option IN ('a', 'b', 'c', 'd')),
  is_correct boolean,
  answered_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_practice_exams_filters ON practice_exams (published, department, level, subject);
CREATE INDEX IF NOT EXISTS idx_practice_questions_exam ON practice_questions (exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_user ON exam_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exam_answers_attempt ON exam_answers (attempt_id);

ALTER TABLE practice_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published exams are public" ON practice_exams;
CREATE POLICY "Published exams are public" ON practice_exams FOR SELECT USING (published = true);

DROP POLICY IF EXISTS "Questions for published exams are public" ON practice_questions;
CREATE POLICY "Questions for published exams are public" ON practice_questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM practice_exams WHERE practice_exams.id = practice_questions.exam_id AND practice_exams.published = true)
);

DROP POLICY IF EXISTS "Students read own attempts" ON exam_attempts;
CREATE POLICY "Students read own attempts" ON exam_attempts FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Students create own attempts" ON exam_attempts;
CREATE POLICY "Students create own attempts" ON exam_attempts FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Students update own attempts" ON exam_attempts;
CREATE POLICY "Students update own attempts" ON exam_attempts FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Students read own answers" ON exam_answers;
CREATE POLICY "Students read own answers" ON exam_answers FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM exam_attempts WHERE exam_attempts.id = exam_answers.attempt_id AND exam_attempts.user_id = (SELECT auth.uid()))
);
DROP POLICY IF EXISTS "Students create own answers" ON exam_answers;
CREATE POLICY "Students create own answers" ON exam_answers FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM exam_attempts WHERE exam_attempts.id = exam_answers.attempt_id AND exam_attempts.user_id = (SELECT auth.uid()))
);
