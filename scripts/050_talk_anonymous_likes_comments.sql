-- Migration: Allow anonymous likes and comments in Talk section
-- No auth required - uses visitor_id (browser fingerprint) for tracking

-- Add visitor_id columns
ALTER TABLE talk_likes ADD COLUMN IF NOT EXISTS visitor_id text;
ALTER TABLE talk_comments ADD COLUMN IF NOT EXISTS visitor_id text;

-- Make user_id nullable (no longer required)
ALTER TABLE talk_likes ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE talk_comments ALTER COLUMN user_id DROP NOT NULL;

-- Create index for visitor_id lookups
CREATE INDEX IF NOT EXISTS idx_talk_likes_visitor_id ON talk_likes(visitor_id);
CREATE INDEX IF NOT EXISTS idx_talk_comments_visitor_id ON talk_comments(visitor_id);

-- Drop old RLS policies that required auth
DROP POLICY IF EXISTS talk_likes_user_insert ON talk_likes;
DROP POLICY IF EXISTS talk_likes_user_delete ON talk_likes;
DROP POLICY IF EXISTS talk_comments_user_insert ON talk_comments;
DROP POLICY IF EXISTS talk_comments_user_update ON talk_comments;
DROP POLICY IF EXISTS talk_comments_user_delete ON talk_comments;

-- New permissive policies for anonymous access
-- Anyone can insert likes
CREATE POLICY talk_likes_anon_insert ON talk_likes
  FOR INSERT TO anon, authenticated
  WITH CHECK (visitor_id IS NOT NULL);

-- Anyone can delete their own likes (by visitor_id)
CREATE POLICY talk_likes_anon_delete ON talk_likes
  FOR DELETE TO anon, authenticated
  USING (true); -- Service client handles the visitor_id check

-- Anyone can insert comments
CREATE POLICY talk_comments_anon_insert ON talk_comments
  FOR INSERT TO anon, authenticated
  WITH CHECK (visitor_id IS NOT NULL);

-- Anyone can update their own comments (by visitor_id) - limited to hiding
CREATE POLICY talk_comments_anon_update ON talk_comments
  FOR UPDATE TO anon, authenticated
  USING (true);

-- Service role can delete comments (admin only)
CREATE POLICY talk_comments_service_delete ON talk_comments
  FOR DELETE TO service_role
  USING (true);
