-- Create mood_sessions table for storing user mood selections
CREATE TABLE IF NOT EXISTS mood_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_mood TEXT NOT NULL,
  desired_mood TEXT NOT NULL,
  who_with TEXT[],
  rating TEXT,
  duration TEXT,
  type TEXT,
  custom_instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_mood_sessions_user_created
  ON mood_sessions(user_id, created_at DESC);

-- Create index for cleanup
CREATE INDEX IF NOT EXISTS idx_mood_sessions_expires
  ON mood_sessions(expires_at);

-- Enable Row Level Security
ALTER TABLE mood_sessions ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their own mood sessions
CREATE POLICY "Users can view own mood sessions"
  ON mood_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mood sessions"
  ON mood_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own mood sessions"
  ON mood_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Grant access to authenticated users
GRANT ALL ON mood_sessions TO authenticated;

-- Function to auto-delete expired mood sessions (optional - can be run via cron)
CREATE OR REPLACE FUNCTION delete_expired_mood_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM mood_sessions WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
