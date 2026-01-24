/**
 * App configuration using static environment variable access.
 * IMPORTANT: Expo requires static access (process.env.EXPO_PUBLIC_*)
 * Dynamic access like process.env[name] does NOT work in production builds.
 */

export const Config = {
  supabase: {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL!,
    key: process.env.EXPO_PUBLIC_SUPABASE_KEY!,
  },
  tmdb: {
    apiKey: process.env.EXPO_PUBLIC_TMDB_API_KEY!,
    baseUrl: 'https://api.themoviedb.org/3',
    imageBaseUrl: 'https://image.tmdb.org/t/p',
  },
};
