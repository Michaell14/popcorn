-- Migration: Add Activity Feed View with Social Counts
-- Created: 2026-01-02
-- Run this AFTER add_social_interactions.sql

-- =============================================
-- VIEW: activity_feed_with_counts
-- =============================================
-- Creates a view that includes like and comment counts for each activity
-- This improves query performance by pre-aggregating the counts

CREATE OR REPLACE VIEW activity_feed_with_counts AS
SELECT 
  af.*,
  COALESCE(likes.count, 0) as likes_count,
  COALESCE(comments.count, 0) as comments_count
FROM activity_feed af
LEFT JOIN (
  SELECT activity_id, COUNT(*) as count
  FROM post_likes
  GROUP BY activity_id
) likes ON af.id = likes.activity_id
LEFT JOIN (
  SELECT activity_id, COUNT(*) as count
  FROM post_comments
  GROUP BY activity_id
) comments ON af.id = comments.activity_id;

-- Grant access to authenticated users
GRANT SELECT ON activity_feed_with_counts TO authenticated;
GRANT SELECT ON activity_feed_with_counts TO anon;
