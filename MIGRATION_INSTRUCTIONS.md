# Social Features Migration Instructions

## Overview
You need to apply two SQL migrations to enable likes and comments functionality.

## Step-by-Step Instructions

### 1. Access Supabase Dashboard
Go to: https://app.supabase.com/project/kifhylvywoueysvtkphd

### 2. Navigate to SQL Editor
- Click **SQL Editor** in the left sidebar
- Click **New Query**

### 3. Apply First Migration (Social Interactions)

Copy and paste the contents of:
`supabase/migrations/add_social_interactions.sql`

This migration creates:
- `post_likes` table
- `post_comments` table  
- RLS security policies
- Performance indexes
- Auto-update triggers

Click **Run** to execute.

### 4. Apply Second Migration (Optional - View for Performance)

Copy and paste the contents of:
`supabase/migrations/add_activity_feed_view.sql`

This creates a database view for optimized queries (optional but recommended).

Click **Run** to execute.

### 5. Verify Migration Success

Run this query to verify the tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('post_likes', 'post_comments');
```

You should see both tables listed.

### 6. Test the Features

After applying migrations:
1. Restart your Expo app
2. Navigate to the Home feed
3. Try liking a post (heart icon should fill with violet)
4. Try commenting on a post (opens PostDetails screen)
5. Try bookmarking a movie

## What's Been Implemented

### Code Changes
- ✅ Database migrations created
- ✅ Service functions (toggleLike, addComment, etc.)
- ✅ React Query hooks with optimistic updates
- ✅ ActivityFeedItem buttons fully functional
- ✅ PostDetailsScreen with comment list and input
- ✅ Tests (35 tests passing)

### Features
- **Likes**: Users can like/unlike posts with instant feedback
- **Comments**: Users can comment on posts (500 char limit)
- **Counts**: Real-time like and comment counts
- **Security**: RLS policies ensure users can only modify their own data
- **Performance**: Indexes for fast queries

## Troubleshooting

If you see errors like:
- `Could not find table 'post_likes'` → Migration not applied yet
- `Could not find table 'post_comments'` → Migration not applied yet

Solution: Follow steps 1-3 above to apply the migrations.

## Alternative: CLI Method

If you prefer using the Supabase CLI:

```bash
# Login to Supabase (you'll need an access token)
supabase login

# Link to your project
supabase link --project-ref kifhylvywoueysvtkphd

# Push migrations
supabase db push
```

Note: This requires you to have a Supabase access token. Get one from:
https://app.supabase.com/account/tokens
