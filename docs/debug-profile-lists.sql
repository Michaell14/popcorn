-- ═══════════════════════════════════════════════════════════════
-- DEBUG PROFILE LISTS - SQL VERIFICATION SCRIPTS
-- ═══════════════════════════════════════════════════════════════
-- Run these queries in Supabase SQL Editor to debug profile list issues
-- Replace USER_ID_HERE and PROFILE_USER_ID_HERE with actual UUIDs
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
-- STEP 1: VERIFY FOLLOW RELATIONSHIP
-- ═══════════════════════════════════════════════════════════════

-- Check if current user is following the profile user
SELECT
  f.*,
  u1.username as follower_username,
  u1.display_name as follower_name,
  u2.username as following_username,
  u2.display_name as following_name
FROM follows f
JOIN users u1 ON f.follower_id = u1.id
JOIN users u2 ON f.following_id = u2.id
WHERE f.follower_id = 'USER_ID_HERE'  -- Replace with current user ID
AND f.following_id = 'PROFILE_USER_ID_HERE';  -- Replace with profile user ID

-- Expected: Should return 1 row if following, 0 rows if not following


-- ═══════════════════════════════════════════════════════════════
-- STEP 2: CHECK ALL FOLLOWS FOR CURRENT USER
-- ═══════════════════════════════════════════════════════════════

SELECT
  f.*,
  u.username,
  u.display_name
FROM follows f
JOIN users u ON f.following_id = u.id
WHERE f.follower_id = 'USER_ID_HERE'  -- Replace with current user ID
ORDER BY f.created_at DESC;

-- Expected: Should show all users you're following


-- ═══════════════════════════════════════════════════════════════
-- STEP 3: VERIFY PROFILE USER HAS MOVIES
-- ═══════════════════════════════════════════════════════════════

-- Check watched movies
SELECT
  um.id,
  um.user_id,
  um.movie_id,
  um.status,
  um.rating,
  um.watched_at,
  um.created_at,
  m.title,
  m.poster_path
FROM user_movies um
JOIN movies m ON um.movie_id = m.id
WHERE um.user_id = 'PROFILE_USER_ID_HERE'  -- Replace with profile user ID
AND um.status = 'watched'
ORDER BY um.watched_at DESC
LIMIT 20;

-- Expected: Should return watched movies


-- Check bookmarked movies
SELECT
  um.id,
  um.user_id,
  um.movie_id,
  um.status,
  um.created_at,
  m.title,
  m.poster_path
FROM user_movies um
JOIN movies m ON um.movie_id = m.id
WHERE um.user_id = 'PROFILE_USER_ID_HERE'  -- Replace with profile user ID
AND um.status = 'bookmarked'
ORDER BY um.created_at DESC
LIMIT 20;

-- Expected: Should return bookmarked movies


-- ═══════════════════════════════════════════════════════════════
-- STEP 4: CHECK RLS POLICIES ON user_movies TABLE
-- ═══════════════════════════════════════════════════════════════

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
WHERE tablename = 'user_movies'
ORDER BY policyname;

-- Expected: Should show existing RLS policies


-- ═══════════════════════════════════════════════════════════════
-- STEP 5: CHECK IF RLS IS ENABLED
-- ═══════════════════════════════════════════════════════════════

SELECT
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('user_movies', 'follows', 'users');

-- Expected: rowsecurity should be true


-- ═══════════════════════════════════════════════════════════════
-- STEP 6: TEST QUERY AS AUTHENTICATED USER
-- ═══════════════════════════════════════════════════════════════

-- This simulates what the app is trying to do
-- Set the user context first (run this before the SELECT)
-- SELECT set_config('request.jwt.claims', '{"sub": "USER_ID_HERE"}', true);

-- Then run the query
SELECT
  um.id,
  um.movie_id,
  um.rating,
  um.watched_at,
  m.id as movie_id_nested,
  m.title,
  m.poster_path,
  m.release_date
FROM user_movies um
JOIN movies m ON um.movie_id = m.id
WHERE um.user_id = 'PROFILE_USER_ID_HERE'
AND um.status = 'watched'
ORDER BY um.watched_at DESC
LIMIT 20;

-- Expected: Should return movies if:
-- 1. You're viewing your own profile, OR
-- 2. You're following the user and RLS allows it


-- ═══════════════════════════════════════════════════════════════
-- STEP 7: COUNT MOVIES PER LIST TYPE
-- ═══════════════════════════════════════════════════════════════

SELECT
  u.username,
  u.display_name,
  um.status,
  COUNT(*) as count
FROM user_movies um
JOIN users u ON um.user_id = u.id
WHERE um.user_id = 'PROFILE_USER_ID_HERE'  -- Replace with profile user ID
GROUP BY u.username, u.display_name, um.status
ORDER BY um.status;

-- Expected: Shows counts per list type


-- ═══════════════════════════════════════════════════════════════
-- STEP 8: CHECK FOR ORPHANED MOVIES (movies without joins)
-- ═══════════════════════════════════════════════════════════════

SELECT
  um.*
FROM user_movies um
LEFT JOIN movies m ON um.movie_id = m.id
WHERE um.user_id = 'PROFILE_USER_ID_HERE'
AND m.id IS NULL;

-- Expected: Should be empty (no orphaned movies)


-- ═══════════════════════════════════════════════════════════════
-- TROUBLESHOOTING: Common Issues
-- ═══════════════════════════════════════════════════════════════

-- Issue 1: Follow doesn't exist
-- Solution: Create follow relationship
-- INSERT INTO follows (follower_id, following_id)
-- VALUES ('USER_ID_HERE', 'PROFILE_USER_ID_HERE');

-- Issue 2: No movies in database
-- Solution: Add movies from the app

-- Issue 3: RLS blocking queries
-- Solution: See below for policy fixes

