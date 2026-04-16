-- Enable Supabase Realtime for the accommodations table
-- This allows the client to receive live UPDATE events for rooms_available and is_available
ALTER PUBLICATION supabase_realtime ADD TABLE accommodations;
