export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          bio: string | null;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name: string;
          bio?: string | null;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string;
          bio?: string | null;
          avatar_url?: string | null;
          created_at?: string;
        };
      };
      movies: {
        Row: {
          id: number;
          title: string;
          overview: string;
          poster_path: string;
          backdrop_path: string | null;
          release_date: string;
          runtime: number;
          genres: string[];
          rating: number;
          vote_count: number | null;
          tmdb_data: any;
          last_synced: string;
        };
      };
      user_movies: {
        Row: {
          id: string;
          user_id: string;
          movie_id: number;
          status: 'watched' | 'bookmarked' | 'avoided';
          rating: number | null;
          review: string | null;
          watched_date: string | null;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
};
