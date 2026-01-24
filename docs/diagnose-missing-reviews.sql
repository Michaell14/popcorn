-- ═══════════════════════════════════════════════════════════════
-- DIAGNOSE MISSING REVIEWS ISSUE
-- ═══════════════════════════════════════════════════════════════
-- Run these queries to find out why reviews aren't showing
-- Replace USER_ID_HERE and MOVIE_ID_HERE with actual values
-- ═══════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════
-- STEP 1: Verify you're following someone
-- ═══════════════════════════════════════════════════════════════

SELECT
  f.id,
  f.following_id,
  u.username as following_username,
  u.display_name
FROM follows f
JOIN users u ON f.following_id = u.id
WHERE f.follower_id = 'YOUR_USER_ID_HERE'  -- Replace with your user ID
ORDER BY f.created_at DESC;

-- Expected: Should show at least one user you're following


-- ═══════════════════════════════════════════════════════════════
-- STEP 2: Check if followed user has watched movies in user_movies
-- ═══════════════════════════════════════════════════════════════

-- Replace FOLLOWED_USER_ID with the user ID from Step 1
SELECT
  um.id,
  um.movie_id,
  um.status,
  um.rating,
  um.review,
  um.created_at,
  m.title
FROM user_movies um
LEFT JOIN movies m ON um.movie_id = m.id
WHERE um.user_id = 'FOLLOWED_USER_ID_HERE'  -- Replace with followed user's ID
AND um.status = 'watched'
ORDER BY um.created_at DESC
LIMIT 10;

-- Expected: Should show movies they've watched
-- NOTE: This is in user_movies table


-- ═══════════════════════════════════════════════════════════════
-- STEP 3: Check if activity_feed has entries for these watches
-- ═══════════════════════════════════════════════════════════════

-- Replace FOLLOWED_USER_ID
SELECT
  af.id,
  af.user_id,
  af.movie_id,
  af.action_type,
  af.rating,
  af.review,
  af.created_at,
  m.title,
  u.username
FROM activity_feed af
LEFT JOIN movies m ON af.movie_id = m.id
LEFT JOIN users u ON af.user_id = u.id
WHERE af.user_id = 'FOLLOWED_USER_ID_HERE'  -- Replace with followed user's ID
AND af.action_type IN ('watched', 'reviewed')
ORDER BY af.created_at DESC
LIMIT 10;

-- Expected: Should show activity_feed entries for their watches
-- ⚠️ CRITICAL: If this returns 0 rows, that's your problem!
-- The activity_feed table doesn't have entries for their watched movies


-- ═══════════════════════════════════════════════════════════════
-- STEP 4: Compare counts between tables
-- ═══════════════════════════════════════════════════════════════

-- Replace FOLLOWED_USER_ID
SELECT
  'user_movies' as table_name,
  COUNT(*) as watched_count
FROM user_movies
WHERE user_id = 'FOLLOWED_USER_ID_HERE'
AND status = 'watched'

UNION ALL

SELECT
  'activity_feed' as table_name,
  COUNT(*) as watched_count
FROM activity_feed
WHERE user_id = 'FOLLOWED_USER_ID_HERE'
AND action_type IN ('watched', 'reviewed');

-- Expected: Both counts should be similar
-- ⚠️ If activity_feed count is 0 but user_movies count > 0,
--    then watches are not being recorded in activity_feed


-- ═══════════════════════════════════════════════════════════════
-- STEP 5: Check a specific movie
-- ═══════════════════════════════════════════════════════════════

-- Replace MOVIE_ID with the movie you're looking at
-- Replace YOUR_USER_ID with your user ID

-- First check: Does the movie exist in activity_feed at all?
SELECT
  af.id,
  af.user_id,
  af.action_type,
  af.rating,
  af.review,
  u.username,
  u.display_name
FROM activity_feed af
JOIN users u ON af.user_id = u.id
WHERE af.movie_id = MOVIE_ID_HERE  -- Replace with movie ID
AND af.action_type IN ('watched', 'reviewed')
ORDER BY af.created_at DESC;

-- Expected: Should show ALL users who have activity for this movie


-- Second check: Filter by your network
WITH followed_users AS (
  SELECT following_id
  FROM follows
  WHERE follower_id = 'YOUR_USER_ID_HERE'  -- Replace with your user ID
)
SELECT
  af.id,
  af.user_id,
  af.action_type,
  af.rating,
  af.review,
  u.username,
  u.display_name,
  CASE
    WHEN af.user_id = 'YOUR_USER_ID_HERE' THEN 'YOU'
    ELSE 'FOLLOWED USER'
  END as user_type
FROM activity_feed af
JOIN users u ON af.user_id = u.id
WHERE af.movie_id = MOVIE_ID_HERE  -- Replace with movie ID
AND af.action_type IN ('watched', 'reviewed')
AND (
  af.user_id = 'YOUR_USER_ID_HERE'
  OR af.user_id IN (SELECT following_id FROM followed_users)
)
ORDER BY
  CASE WHEN af.user_id = 'YOUR_USER_ID_HERE' THEN 0 ELSE 1 END,
  af.created_at DESC;

-- Expected: Should show reviews from YOU + your followed users


-- ═══════════════════════════════════════════════════════════════
-- STEP 6: Check RLS policies on activity_feed
-- ═══════════════════════════════════════════════════════════════

SELECT
  tablename,
  policyname,
  cmd,
  permissive,
  roles,
  qual
FROM pg_policies
WHERE tablename = 'activity_feed'
ORDER BY cmd, policyname;

-- Expected: Should have SELECT policy that allows viewing


-- ═══════════════════════════════════════════════════════════════
-- STEP 7: Test RLS as your user
-- ═══════════════════════════════════════════════════════════════

-- First set your user context
SELECT set_config('request.jwt.claims', '{"sub": "YOUR_USER_ID_HERE"}', true);

-- Then try to query activity_feed
SELECT
  af.id,
  af.user_id,
  af.movie_id,
  af.action_type,
  u.username
FROM activity_feed af
JOIN users u ON af.user_id = u.id
WHERE af.movie_id = MOVIE_ID_HERE
AND af.action_type IN ('watched', 'reviewed')
LIMIT 5;

-- If this returns 0 rows but Step 5 returned rows,
-- then RLS is blocking your query


-- ═══════════════════════════════════════════════════════════════
-- DIAGNOSIS SUMMARY
-- ═══════════════════════════════════════════════════════════════

/*

LIKELY ISSUES:

Issue A: No activity_feed entries exist
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Symptom: Step 3 returns 0 rows but Step 2 returns rows
Problem: When users mark movies as "watched", the app adds to
         user_movies table but NOT to activity_feed table
Solution: Check the code that handles "Mark as Watched" action
          and ensure it creates an activity_feed entry

Files to check:
- src/hooks/useUserMovies.ts (useAddToUserMovies, useToggleWatched)
- src/services/movies.ts (addToUserMovies function)
- src/services/activityFeed.ts


Issue B: RLS blocking queries
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Symptom: Step 7 returns 0 rows but Step 5 returns rows
Problem: Row Level Security policies are too restrictive
Solution: Add permissive RLS policy for activity_feed

Run this fix:
```sql
DROP POLICY IF EXISTS "Anyone can view activity feed" ON activity_feed;

CREATE POLICY "Anyone can view activity feed"
ON activity_feed
FOR SELECT
TO authenticated
USING (true);
```


Issue C: Wrong action_type
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Symptom: Step 3 returns rows but action_type is not 'watched' or 'reviewed'
Problem: Activity entries have different action_type values
Solution: Check what action_type values exist:

SELECT DISTINCT action_type, COUNT(*)
FROM activity_feed
GROUP BY action_type;

Then update query to include the correct action_types


Issue D: Movie ID mismatch
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Symptom: Step 5 returns 0 rows for a movie you know was watched
Problem: Movie IDs don't match (user_movies vs activity_feed)
Solution: Compare movie_id values between tables

*/

-- ═══════════════════════════════════════════════════════════════
-- QUICK FIX: Create activity_feed entries from user_movies
-- ═══════════════════════════════════════════════════════════════

-- ⚠️ ONLY RUN THIS IF Issue A is confirmed
-- This will backfill activity_feed from existing user_movies data

-- CAREFUL: Test with LIMIT first, then remove LIMIT to backfill all
/*
INSERT INTO activity_feed (user_id, movie_id, action_type, rating, review, created_at)
SELECT
  um.user_id,
  um.movie_id,
  CASE
    WHEN um.review IS NOT NULL AND um.review != '' THEN 'reviewed'
    ELSE 'watched'
  END as action_type,
  um.rating,
  um.review,
  um.created_at
FROM user_movies um
WHERE um.status = 'watched'
AND NOT EXISTS (
  -- Don't create duplicates
  SELECT 1 FROM activity_feed af
  WHERE af.user_id = um.user_id
  AND af.movie_id = um.movie_id
  AND af.action_type IN ('watched', 'reviewed')
)
-- LIMIT 10;  -- Remove this after testing
*/
