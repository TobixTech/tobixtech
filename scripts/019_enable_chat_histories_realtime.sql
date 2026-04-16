-- Enable Supabase Realtime on chat_histories so the client can subscribe to
-- row UPDATEs and receive injected match notification messages live without polling.
ALTER PUBLICATION supabase_realtime ADD TABLE chat_histories;
