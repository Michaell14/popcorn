-- Migration: Add search_type to Search History Table
-- Created: 2026-01-03
-- Description: Adds search_type column to separate movie and user searches

-- =============================================
-- ALTER TABLE: search_history
-- =============================================

-- Add search_type column with default value 'movies' for existing rows
ALTER TABLE search_history
  ADD COLUMN IF NOT EXISTS search_type TEXT NOT NULL DEFAULT 'movies'
  CHECK (search_type IN ('movies', 'users'));

-- Drop the old unique constraint
ALTER TABLE search_history
  DROP CONSTRAINT IF EXISTS search_history_user_id_query_key;

-- Add new unique constraint including search_type
ALTER TABLE search_history
  ADD CONSTRAINT search_history_user_id_query_search_type_key
  UNIQUE(user_id, query, search_type);

-- Update index to include search_type for better query performance
DROP INDEX IF EXISTS idx_search_history_user_date;
CREATE INDEX idx_search_history_user_type_date
  ON search_history(user_id, search_type, created_at DESC);
