-- Migration: Create Search History Table
-- Created: 2026-01-02
-- Description: Stores user search queries with deduplication

-- =============================================
-- TABLE: search_history
-- =============================================
CREATE TABLE IF NOT EXISTS search_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query TEXT NOT NULL CHECK (char_length(query) > 0 AND char_length(query) <= 200),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique queries per user (upsert will update created_at)
  UNIQUE(user_id, query)
);

-- Index for fast lookups ordered by date
CREATE INDEX idx_search_history_user_date ON search_history(user_id, created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Enable RLS
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;

-- Users can view their own search history
CREATE POLICY "Users can view their own search history"
  ON search_history FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own searches
CREATE POLICY "Users can insert their own searches"
  ON search_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own searches
CREATE POLICY "Users can delete their own searches"
  ON search_history FOR DELETE
  USING (auth.uid() = user_id);

-- Users can update their own searches (for upsert)
CREATE POLICY "Users can update their own searches"
  ON search_history FOR UPDATE
  USING (auth.uid() = user_id);
