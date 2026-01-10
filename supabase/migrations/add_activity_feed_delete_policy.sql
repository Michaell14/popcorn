-- =============================================
-- MIGRATION: Add DELETE policy to activity_feed table
-- =============================================
-- This migration adds the missing RLS policy that allows users
-- to delete their own activity feed items.
-- 
-- Problem: Users could create activities but not delete them
-- Solution: Add a policy allowing users to delete their own activities

-- First, check if RLS is enabled (it should be)
-- ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;

-- Add policy for users to delete their own activities
CREATE POLICY "Users can delete their own activities"
  ON activity_feed
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Also add UPDATE policy if missing (for editing reviews)
CREATE POLICY "Users can update their own activities"
  ON activity_feed
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Grant necessary permissions
GRANT DELETE ON activity_feed TO authenticated;
GRANT UPDATE ON activity_feed TO authenticated;

