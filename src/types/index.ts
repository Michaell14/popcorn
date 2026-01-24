export interface User {
  id: string;
  username: string;
  display_name: string;
  bio?: string;
  avatar_url?: string;
  created_at?: string;
  followers_count?: number;
  is_following?: boolean;
}

export interface Movie {
  id: number;
  title: string;
  overview: string;
  poster_path: string;
  backdrop_path?: string;
  release_date: string;
  runtime: number;
  genres: string[];
  rating: number;
  vote_count?: number;
}

export interface MoodSession {
  id?: string;
  user_id?: string;
  current_mood: string;
  desired_mood: string;
  who_with: string[];
  rating: string;
  duration: string;
  type: string;
  custom_instructions: string;
  created_at?: string;
}

export interface UserMovie {
  id: string;
  user_id: string;
  movie_id: number;
  status: 'watched' | 'bookmarked' | 'avoided';
  rating?: number;
  review?: string;
  watched_date?: string;
  created_at: string;
  updated_at: string;
  movies?: Movie; // From join
}

export interface ActivityFeedItem {
  id: string;
  user_id: string;
  movie_id: number;
  action_type: 'watched' | 'bookmarked' | 'reviewed';
  rating?: number;
  review?: string;
  created_at: string;
  users?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
  movies?: {
    id: number;
    title: string;
    poster_path?: string;
    rating?: number;
    release_date?: string;
  };
  // Social interaction counts
  likes_count?: number;
  comments_count?: number;
  is_liked?: boolean;
}

export interface Friendship {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
  updated_at: string;
}

export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'friends' | 'blocked';

export interface Recommendation {
  movie: Movie;
  reasoning: string;
  match_score: number;
}

export interface PostLike {
  id: string;
  user_id: string;
  activity_id: string;
  created_at: string;
}

export interface PostComment {
  id: string;
  user_id: string;
  activity_id: string;
  text: string;
  created_at: string;
  updated_at: string;
  users?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}
