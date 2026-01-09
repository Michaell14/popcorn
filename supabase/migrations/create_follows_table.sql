-- Create follows table for social follow system
-- This allows users to follow/unfollow each other

CREATE TABLE IF NOT EXISTS follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Prevent duplicate follows
  UNIQUE(follower_id, following_id),

  -- Prevent self-follows
  CHECK (follower_id != following_id)
);

-- Create indexes for better query performance
CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);
CREATE INDEX idx_follows_created ON follows(created_at DESC);

-- Enable Row Level Security
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read follows (to see who follows whom)
CREATE POLICY "Anyone can view follows"
ON follows
FOR SELECT
TO public
USING (true);

-- Policy: Authenticated users can follow others (insert)
-- Only if they are the follower (can't follow on behalf of someone else)
CREATE POLICY "Users can follow others"
ON follows
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = follower_id);

-- Policy: Authenticated users can unfollow (delete)
-- Only their own follows
CREATE POLICY "Users can unfollow"
ON follows
FOR DELETE
TO authenticated
USING (auth.uid() = follower_id);

-- Add helpful comments
COMMENT ON TABLE follows IS 'Stores follow relationships between users';
COMMENT ON COLUMN follows.follower_id IS 'The user who is following';
COMMENT ON COLUMN follows.following_id IS 'The user being followed';
