-- =============================================
-- MIGRATION: Add SELECT policy to activity_feed table
-- =============================================
-- This migration adds the RLS policy that allows authenticated users
-- to view activity_feed entries.
--
-- Problem: Users cannot see reviews from people they follow because
--          there's no SELECT policy on activity_feed
-- Solution: Add permissive SELECT policy for all authenticated users

-- Enable RLS on activity_feed if not already enabled
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists (to avoid conflicts)
DROP POLICY IF EXISTS "Anyone can view activity feed" ON activity_feed;
DROP POLICY IF EXISTS "Users can view activity feed" ON activity_feed;

-- Add SELECT policy allowing all authenticated users to view activity feed
-- The application layer (getMovieReviews function) handles filtering by follows
CREATE POLICY "Authenticated users can view activity feed"
  ON activity_feed
  FOR SELECT
  TO authenticated
  USING (true);

-- Add INSERT policy if missing (users can create their own activities)
DROP POLICY IF EXISTS "Users can create their own activities" ON activity_feed;
CREATE POLICY "Users can create their own activities"
  ON activity_feed
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Grant necessary permissions
GRANT SELECT ON activity_feed TO authenticated;
GRANT INSERT ON activity_feed TO authenticated;
