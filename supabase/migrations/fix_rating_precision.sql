-- =============================================
-- MIGRATION: Fix rating column precision
-- =============================================
-- The rating column was defined as NUMERIC(2,1) which only allows
-- values up to 9.9. This migration changes it to NUMERIC(3,1) to
-- allow ratings of 10.

-- Update user_movies table
ALTER TABLE user_movies 
ALTER COLUMN rating TYPE NUMERIC(3,1);

-- Update activity_feed table
ALTER TABLE activity_feed 
ALTER COLUMN rating TYPE NUMERIC(3,1);

