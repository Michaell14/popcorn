-- ═══════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY POLICIES FOR FOLLOWS TABLE
-- ═══════════════════════════════════════════════════════════════
--
-- This script sets up RLS policies for the follow/unfollow feature.
-- Run this in the Supabase SQL Editor to enable secure follow functionality.
--
-- IMPORTANT: Review these policies to ensure they match your security requirements
-- ═══════════════════════════════════════════════════════════════

-- Enable Row Level Security on follows table
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

-- ═══════════════════════════════════════════════════════════════
-- POLICY 1: Allow everyone to view all follows
-- ═══════════════════════════════════════════════════════════════
-- This allows users to see who follows whom (public information)
-- Needed for: follower counts, following counts, follower/following lists

DROP POLICY IF EXISTS "Anyone can view follows" ON follows;

CREATE POLICY "Anyone can view follows"
ON follows
FOR SELECT
TO authenticated
USING (true);

-- ═══════════════════════════════════════════════════════════════
-- POLICY 2: Users can follow others
-- ═══════════════════════════════════════════════════════════════
-- Users can only create follow relationships where THEY are the follower
-- This prevents users from creating fake follow relationships on behalf of others

DROP POLICY IF EXISTS "Users can follow others" ON follows;

CREATE POLICY "Users can follow others"
ON follows
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = follower_id);

-- ═══════════════════════════════════════════════════════════════
-- POLICY 3: Users can unfollow (delete their own follows)
-- ═══════════════════════════════════════════════════════════════
-- Users can only delete follow relationships where THEY are the follower
-- This prevents users from breaking other people's follow relationships

DROP POLICY IF EXISTS "Users can unfollow" ON follows;

CREATE POLICY "Users can unfollow"
ON follows
FOR DELETE
TO authenticated
USING (auth.uid() = follower_id);

-- ═══════════════════════════════════════════════════════════════
-- CONSTRAINT: Prevent self-follows
-- ═══════════════════════════════════════════════════════════════
-- Users cannot follow themselves

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'follows_no_self_follow'
  ) THEN
    ALTER TABLE follows
    ADD CONSTRAINT follows_no_self_follow
    CHECK (follower_id != following_id);
  END IF;
END$$;

-- ═══════════════════════════════════════════════════════════════
-- CONSTRAINT: Prevent duplicate follows
-- ═══════════════════════════════════════════════════════════════
-- Each user can only follow another user once

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'follows_unique_pair'
  ) THEN
    CREATE UNIQUE INDEX follows_unique_pair
    ON follows (follower_id, following_id);
  END IF;
END$$;

-- ═══════════════════════════════════════════════════════════════
-- INDEX: Improve query performance
-- ═══════════════════════════════════════════════════════════════

-- Index for finding followers of a user (who follows X?)
CREATE INDEX IF NOT EXISTS idx_follows_following_id
ON follows (following_id);

-- Index for finding who a user follows (who does X follow?)
CREATE INDEX IF NOT EXISTS idx_follows_follower_id
ON follows (follower_id);

-- Index for checking if user A follows user B (combined query)
CREATE INDEX IF NOT EXISTS idx_follows_follower_following
ON follows (follower_id, following_id);

-- ═══════════════════════════════════════════════════════════════
-- VERIFICATION QUERIES
-- ═══════════════════════════════════════════════════════════════
-- Run these to verify the policies are working correctly

-- Check if RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'follows';
-- Expected: rowsecurity = true

-- View all policies on follows table
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'follows';
-- Expected: Should see 3 policies (view, follow, unfollow)

-- Check constraints
SELECT conname, contype, condeferrable, condeferred, convalidated
FROM pg_constraint
WHERE conrelid = 'follows'::regclass
AND conname LIKE '%follow%';
-- Expected: Should see follows_no_self_follow constraint

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'follows'
ORDER BY indexname;
-- Expected: Should see multiple indexes for performance

-- ═══════════════════════════════════════════════════════════════
-- TESTING
-- ═══════════════════════════════════════════════════════════════

-- Test 1: Try to follow yourself (should FAIL)
-- INSERT INTO follows (follower_id, following_id)
-- VALUES (auth.uid(), auth.uid());
-- Expected error: violates check constraint "follows_no_self_follow"

-- Test 2: Follow another user (should SUCCEED)
-- INSERT INTO follows (follower_id, following_id)
-- VALUES (auth.uid(), '<some-other-user-id>');
-- Expected: Row inserted successfully

-- Test 3: Follow same user again (should FAIL)
-- INSERT INTO follows (follower_id, following_id)
-- VALUES (auth.uid(), '<some-other-user-id>');
-- Expected error: duplicate key value violates unique constraint

-- Test 4: Unfollow (should SUCCEED)
-- DELETE FROM follows
-- WHERE follower_id = auth.uid()
-- AND following_id = '<some-other-user-id>';
-- Expected: Row deleted successfully

-- ═══════════════════════════════════════════════════════════════
-- NOTES
-- ═══════════════════════════════════════════════════════════════
--
-- Security Considerations:
-- 1. All authenticated users can see all follow relationships
--    - This is typical for social features (like Instagram, Twitter)
--    - If you need private follows, modify the SELECT policy
--
-- 2. Users can only create/delete their own follows
--    - Prevents malicious users from manipulating others' follows
--
-- 3. Self-follows are prevented at database level
--    - Ensures data integrity
--
-- 4. Duplicate follows are prevented
--    - Each follow relationship is unique
--
-- Performance Considerations:
-- 1. Indexes are created for common queries:
--    - Finding followers of a user
--    - Finding who a user follows
--    - Checking if A follows B
--
-- 2. For very large datasets, consider:
--    - Denormalizing follower/following counts
--    - Using materialized views for complex queries
--    - Implementing pagination for follower/following lists
--
-- ═══════════════════════════════════════════════════════════════
