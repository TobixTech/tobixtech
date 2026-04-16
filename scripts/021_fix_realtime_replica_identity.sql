-- Supabase Realtime filtered subscriptions (filter: session_id=eq.X) require
-- REPLICA IDENTITY FULL on the table, otherwise the filter is ignored and no
-- events are broadcast to clients.
ALTER TABLE public.chat_histories REPLICA IDENTITY FULL;
ALTER TABLE public.roommate_seekers REPLICA IDENTITY FULL;
ALTER TABLE public.accommodations REPLICA IDENTITY FULL;

-- Ensure all three tables are in the supabase_realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'chat_histories'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_histories;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'accommodations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.accommodations;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'roommate_seekers'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.roommate_seekers;
  END IF;
END $$;
