import Constants from 'expo-constants';

/**
 * Validates and retrieves a required environment variable
 * Throws a clear error if the variable is missing or empty
 */
const getRequiredEnvVar = (name: string, value: string | undefined): string => {
  if (!value || value.trim() === '') {
    throw new Error(
      `\n\n❌ MISSING REQUIRED ENVIRONMENT VARIABLE: ${name}\n\n` +
      `Please ensure your .env file contains:\n` +
      `${name}=your_value_here\n\n` +
      `If you're running a production build, verify the variable is set in your build configuration.\n`
    );
  }
  return value.trim();
};

export const Config = {
  supabase: {
    url: getRequiredEnvVar(
      'EXPO_PUBLIC_SUPABASE_URL',
      Constants.expoConfig?.extra?.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL
    ),
    anonKey: getRequiredEnvVar(
      'EXPO_PUBLIC_SUPABASE_ANON_KEY',
      Constants.expoConfig?.extra?.supabasePublishableKey ||
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
    ),
  },
  tmdb: {
    apiKey: getRequiredEnvVar(
      'EXPO_PUBLIC_TMDB_API_KEY',
      Constants.expoConfig?.extra?.tmdbApiKey || process.env.EXPO_PUBLIC_TMDB_API_KEY
    ),
    baseUrl: 'https://api.themoviedb.org/3',
    imageBaseUrl: 'https://image.tmdb.org/t/p',
  },
};
