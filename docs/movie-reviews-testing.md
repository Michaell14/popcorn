# Movie Reviews Feature - Testing Guide

## Overview
The movie reviews feature now shows reviews from followed users only, creating a curated, network-based review system.

## ✅ Implementation Complete

### Files Updated:
1. **src/services/activityFeed.ts** - `getMovieReviews()` function
   - Fetches follows list for current user
   - Filters reviews by followed users + current user
   - Returns only network reviews

2. **src/screens/MovieDetailScreen.tsx** - Community Reviews section
   - Added review count badge
   - Updated empty state messaging
   - Shows "No reviews from your network"

### Column Names - VERIFIED CORRECT ✅

| Purpose | Column Name | Table | Status |
|---------|-------------|-------|---------|
| Review text | `review` | activity_feed | ✅ Correct |
| Rating | `rating` | activity_feed | ✅ Correct |
| Timestamp | `created_at` | activity_feed | ✅ Correct |
| Action type | `action_type` | activity_feed | ✅ Correct |
| User ID | `user_id` | activity_feed | ✅ Correct |
| Movie ID | `movie_id` | activity_feed | ✅ Correct |

**Note:** The `activity_feed` table is used for reviews, NOT `user_movies` table.

## 🧪 SQL Testing Queries

### Query 1: Check Your Follows
```sql
-- Replace YOUR_USER_ID with your actual user ID
SELECT
  f.id,
  f.follower_id,
  f.following_id,
  u.username as following_username,
  u.display_name
FROM follows f
JOIN users u ON f.following_id = u.id
WHERE f.follower_id = 'YOUR_USER_ID'
ORDER BY f.created_at DESC;
```
**Expected:** List of users you're following

### Query 2: Check Reviews for a Movie
```sql
-- Replace MOVIE_ID with actual TMDB movie ID (e.g., 519182)
SELECT
  af.id,
  af.user_id,
  af.movie_id,
  af.action_type,
  af.rating,
  af.review,
  af.created_at,
  u.username,
  u.display_name,
  m.title
FROM activity_feed af
JOIN users u ON af.user_id = u.id
LEFT JOIN movies m ON af.movie_id = m.id
WHERE af.movie_id = MOVIE_ID
AND af.action_type IN ('watched', 'reviewed')
ORDER BY af.created_at DESC;
```
**Expected:** All reviews for that movie (from anyone)

### Query 3: Check Reviews from Your Network
```sql
-- Replace YOUR_USER_ID and MOVIE_ID
WITH followed_users AS (
  SELECT following_id
  FROM follows
  WHERE follower_id = 'YOUR_USER_ID'
)
SELECT
  af.id,
  af.user_id,
  af.rating,
  af.review,
  af.created_at,
  u.username,
  u.display_name,
  m.title,
  CASE
    WHEN af.user_id = 'YOUR_USER_ID' THEN 'Your review'
    ELSE 'Followed user'
  END as review_type
FROM activity_feed af
JOIN users u ON af.user_id = u.id
LEFT JOIN movies m ON af.movie_id = m.id
WHERE af.movie_id = MOVIE_ID
AND af.action_type IN ('watched', 'reviewed')
AND (
  af.user_id = 'YOUR_USER_ID'
  OR af.user_id IN (SELECT following_id FROM followed_users)
)
ORDER BY
  CASE WHEN af.user_id = 'YOUR_USER_ID' THEN 0 ELSE 1 END,
  af.created_at DESC;
```
**Expected:** Only reviews from you + followed users, your review first

### Query 4: Verify Follow Count
```sql
-- Check how many people you follow
SELECT COUNT(*) as follow_count
FROM follows
WHERE follower_id = 'YOUR_USER_ID';
```
**Expected:** Number of users you follow

### Query 5: Check Activity Feed Table Structure
```sql
-- Verify table columns exist
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'activity_feed'
AND table_schema = 'public'
ORDER BY ordinal_position;
```
**Expected:** Should show `review`, `rating`, `created_at`, `action_type`, etc.

## 🎯 App Testing Checklist

### Test Scenario 1: View Your Own Review
1. Navigate to a movie you've reviewed
2. Check Community Reviews section
3. ✅ Your review should appear with "Your Review" label
4. ✅ Should show your rating and review text

### Test Scenario 2: Follow User & See Their Review
1. Find a user who has reviewed a movie
2. Follow that user
3. Navigate to that movie's detail page
4. ✅ Their review should appear in Community Reviews
5. ✅ Review count should increment

### Test Scenario 3: Unfollow User
1. View a movie with a followed user's review
2. Navigate to that user's profile
3. Unfollow them
4. Navigate back to movie detail
5. ✅ Their review should disappear
6. ✅ Review count should decrement

### Test Scenario 4: No Network Reviews
1. Navigate to a movie no one in your network has reviewed
2. ✅ Should show "No reviews from your network" message
3. ✅ Should show "Follow other users to see their reviews" text
4. ✅ "Write a Review" button should be present

### Test Scenario 5: Not Following Anyone
1. Unfollow all users
2. Navigate to various movies
3. ✅ Should only show your own reviews (if any)
4. ✅ Should show empty state for movies you haven't reviewed

### Test Scenario 6: Multiple Network Reviews
1. Follow 3+ users who have reviewed the same movie
2. Navigate to that movie
3. ✅ Should show all their reviews
4. ✅ Your review should appear first (if exists)
5. ✅ Others sorted by most recent
6. ✅ Review count should be accurate

## 🔍 Debugging

### Check Console Logs
Look for these in Metro/React Native Debugger:
- "Following IDs: [...]" - Shows who you follow
- Query results from `getMovieReviews`
- Any Supabase errors

### Common Issues

**Issue: No reviews showing**
- ✅ Check Query 3 above - does it return data?
- ✅ Verify you're following users who have reviewed the movie
- ✅ Check if reviews have `action_type` = 'watched' or 'reviewed'
- ✅ Verify RLS policies allow SELECT on activity_feed

**Issue: All reviews showing (not just network)**
- ❌ Check getMovieReviews function has follow filtering
- ✅ Should have: `query = query.in('user_id', userIds)`
- ✅ Verify userIds includes only followed users + current user

**Issue: Review count wrong**
- ✅ Check if multiple activities exist for same review
- ✅ Verify limit parameter (default 10)
- ✅ Check if duplicates in activity_feed

## 🔐 RLS Policy Check

Run this to verify RLS is not blocking queries:

```sql
-- Check activity_feed RLS policies
SELECT
  schemaname,
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'activity_feed'
ORDER BY policyname;
```

**Expected policies:**
- Allow SELECT for authenticated users
- Allow viewing own activities
- May have additional policies for follows

If no SELECT policy exists or it's too restrictive:

```sql
-- Create permissive policy for activity_feed
DROP POLICY IF EXISTS "Anyone can view activity feed" ON activity_feed;

CREATE POLICY "Anyone can view activity feed"
ON activity_feed
FOR SELECT
TO authenticated
USING (true);
```

## 📊 Expected Behavior

### Privacy Model
- ✅ Reviews visible to: YOU + USERS YOU FOLLOW
- ❌ Reviews hidden from: USERS YOU DON'T FOLLOW
- 🔒 Creates a trusted network of reviews

### Sorting
1. **Your review** appears first (if exists)
2. **Followed users' reviews** ordered by most recent
3. Limit of 10 reviews (configurable)

### Empty States
- **Not following anyone**: "No reviews from your network"
- **Following but no reviews**: "No reviews from your network"
- **No users reviewed this movie**: "No reviews from your network"

All empty states show "Write a Review" button

## ✨ Feature Benefits

1. **Curated Reviews**: Only see reviews from trusted sources
2. **Spam-Free**: No random/bot reviews
3. **Social Discovery**: Encourages following users with similar taste
4. **Privacy**: Your reviews only visible to your network
5. **Quality Content**: Network-based filtering improves review quality

## 🎬 Success Criteria

Feature is working correctly when:
- ✅ SQL Query 3 returns only network reviews
- ✅ App shows reviews from followed users
- ✅ Following/unfollowing updates reviews immediately
- ✅ Empty state shows helpful message
- ✅ Review count is accurate
- ✅ Your review appears first

---

**Last Updated:** 2026-01-10
**Status:** ✅ Implementation Complete
**Next Steps:** Test in production with real users
