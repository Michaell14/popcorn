-- ═══════════════════════════════════════════════════════════════
-- FIX USER_MOVIES RLS POLICIES
-- ═══════════════════════════════════════════════════════════════
-- This script fixes RLS policies to allow users to view followed users' movies
-- Run this in Supabase SQL Editor if lists are not showing
--
-- IMPORTANT: The user_movies table uses 'status' column, not 'list_type'
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
-- STEP 1: Enable RLS on user_movies table
-- ═══════════════════════════════════════════════════════════════

ALTER TABLE user_movies ENABLE ROW LEVEL SECURITY;


-- ═══════════════════════════════════════════════════════════════
-- STEP 2: Drop existing policies (if any conflict)
-- ═══════════════════════════════════════════════════════════════

-- Drop old policies that might be too restrictive
DROP POLICY IF EXISTS "Users can view their own movies" ON user_movies;
DROP POLICY IF EXISTS "Users can view followed users' movies" ON user_movies;
DROP POLICY IF EXISTS "Users can view all movies except avoided" ON user_movies;
DROP POLICY IF EXISTS "Users can view movies based on follow status" ON user_movies;


-- ═══════════════════════════════════════════════════════════════
-- STEP 3: Create new SELECT policy
-- ═══════════════════════════════════════════════════════════════

-- Allow viewing movies if:
-- 1. It's your own movies, OR
-- 2. It's not 'avoided' status AND you're following the user

CREATE POLICY "Users can view movies based on follow status"
ON user_movies
FOR SELECT
TO authenticated
USING (
  -- Can view own movies (all statuses including avoided)
  user_id = auth.uid()
  OR
  -- Can view followed users' movies (except avoided status)
  (
    status != 'avoided'
    AND EXISTS (
      SELECT 1 FROM follows
      WHERE follower_id = auth.uid()
      AND following_id = user_movies.user_id
    )
  )
);


-- ═══════════════════════════════════════════════════════════════
-- STEP 4: Create INSERT policy (users can add their own movies)
-- ═══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can insert their own movies" ON user_movies;

CREATE POLICY "Users can insert their own movies"
ON user_movies
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());


-- ═══════════════════════════════════════════════════════════════
-- STEP 5: Create UPDATE policy (users can update their own movies)
-- ═══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can update their own movies" ON user_movies;

CREATE POLICY "Users can update their own movies"
ON user_movies
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());


-- ═══════════════════════════════════════════════════════════════
-- STEP 6: Create DELETE policy (users can delete their own movies)
-- ═══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can delete their own movies" ON user_movies;

CREATE POLICY "Users can delete their own movies"
ON user_movies
FOR DELETE
TO authenticated
USING (user_id = auth.uid());


-- ═══════════════════════════════════════════════════════════════
-- STEP 7: Verify policies were created
-- ═══════════════════════════════════════════════════════════════

SELECT
  policyname,
  cmd,
  permissive,
  roles
FROM pg_policies
WHERE tablename = 'user_movies'
ORDER BY policyname;

-- Expected output:
-- Users can delete their own movies | DELETE | PERMISSIVE | {authenticated}
-- Users can insert their own movies | INSERT | PERMISSIVE | {authenticated}
-- Users can update their own movies | UPDATE | PERMISSIVE | {authenticated}
-- Users can view movies based on follow status | SELECT | PERMISSIVE | {authenticated}


-- ═══════════════════════════════════════════════════════════════
-- ALTERNATIVE: More permissive policy (if above doesn't work)
-- ═══════════════════════════════════════════════════════════════

-- If you want to make watched/bookmarked lists public to everyone:
-- (Uncomment and run if you want this behavior)

-- DROP POLICY IF EXISTS "Users can view movies based on follow status" ON user_movies;
--
-- CREATE POLICY "Public can view non-avoided movies"
-- ON user_movies
-- FOR SELECT
-- TO authenticated
-- USING (
--   user_id = auth.uid()
--   OR status != 'avoided'
-- );


-- ═══════════════════════════════════════════════════════════════
-- TESTING
-- ═══════════════════════════════════════════════════════════════

-- Test 1: View your own movies (should work)
-- SELECT * FROM user_movies WHERE user_id = auth.uid();

-- Test 2: View followed user's watched movies (should work after following)
-- SELECT um.*
-- FROM user_movies um
-- WHERE um.user_id = '<followed-user-id>'
-- AND um.status = 'watched';

-- Test 3: View followed user's avoided movies (should NOT work)
-- SELECT um.*
-- FROM user_movies um
-- WHERE um.user_id = '<followed-user-id>'
-- AND um.status = 'avoided';

-- Test 4: View unfollowed user's movies (should NOT work)
-- SELECT um.*
-- FROM user_movies um
-- WHERE um.user_id = '<unfollowed-user-id>'
-- AND um.status = 'watched';


-- ═══════════════════════════════════════════════════════════════
-- NOTES
-- ═══════════════════════════════════════════════════════════════

-- Privacy Rules:
-- 1. Avoided status is ALWAYS private (only owner can see)
-- 2. Watched and Bookmarked statuses are visible to:
--    - The owner (always)
--    - Followers of the owner (after following)
-- 3. Non-followers cannot see any lists

-- After running this script:
-- 1. Restart your app or clear React Query cache
-- 2. Test by following/unfollowing users
-- 3. Check console logs for any remaining errors

