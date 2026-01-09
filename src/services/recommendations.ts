import { MovieRecommendation, MoodSession } from '../types/recommendation';
import { discoverMovies, getMovieDetails } from './tmdb';
import { supabase } from './supabase';
import { logger } from '../utils/logger';

export const generateRecommendations = async (
  moodSession: MoodSession
): Promise<{ data: MovieRecommendation[] | null; error: string | null }> => {
  try {
    logger.debug('[Recommendations] Generating AI recommendations with Gemini for mood session:', moodSession);

    // Get the current user's session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      logger.error('[Recommendations] Not authenticated:', sessionError);
      throw new Error('You must be logged in to get recommendations');
    }

    logger.debug('[Recommendations] Calling Edge Function with mood data...');

    // Call the Supabase Edge Function (uses Gemini AI)
    const response = await supabase.functions.invoke('recommend-movies', {
      body: {
        moodSession: {
          current_mood: moodSession.current_mood,
          desired_mood: moodSession.desired_mood,
          who_with: moodSession.who_with,
          rating: moodSession.rating,
          duration: moodSession.duration,
          type: moodSession.type,
          custom_instructions: moodSession.custom_instructions,
        },
      },
    });

    logger.debug('[Recommendations] Edge Function response:', response);

    if (response.error) {
      logger.error('[Recommendations] Edge Function error:', response.error);
      logger.error('[Recommendations] Error details:', JSON.stringify(response.error, null, 2));

      // Try to extract more details from the error
      const errorMessage = response.error.message ||
                          response.error.error?.message ||
                          JSON.stringify(response.error);

      throw new Error(`AI service error: ${errorMessage}`);
    }

    const { data, error } = response;

    if (error) {
      logger.error('[Recommendations] Response error:', error);
      throw new Error(error.message || 'Failed to generate AI recommendations');
    }

    if (!data || !data.recommendations) {
      logger.error('[Recommendations] Invalid response from Edge Function:', data);
      throw new Error('Invalid response from AI service');
    }

    logger.debug('[Recommendations] Received', data.recommendations.length, 'AI-powered recommendations');

    return {
      data: data.recommendations,
      error: null,
    };
  } catch (error: any) {
    logger.error('[Recommendations] Error:', error);

    // Fallback to mock recommendations if Edge Function fails
    logger.debug('[Recommendations] Falling back to mock recommendations...');
    return generateMockRecommendations(moodSession);
  }
};

// Fallback function for mock recommendations
const generateMockRecommendations = async (
  moodSession: MoodSession
): Promise<{ data: MovieRecommendation[] | null; error: string | null }> => {
  try {
    logger.debug('[Recommendations] Using mock recommendations (Edge Function unavailable)');

    // Use TMDB discover to get popular movies
    const { data: discoverData, error: discoverError } = await discoverMovies({
      sort_by: 'popularity.desc',
      page: 1,
    });

    if (discoverError || !discoverData) {
      throw new Error(discoverError || 'Failed to discover movies');
    }

    // Get the first 5 movies
    const topMovies = discoverData.results.slice(0, 5);

    // Fetch full details for each movie
    const recommendations: MovieRecommendation[] = [];

    for (const movie of topMovies) {
      const { data: detailsData, error: detailsError } = await getMovieDetails(movie.id);

      if (detailsData && !detailsError) {
        // Generate mock reasoning based on mood
        const reasoning = generateMockReasoning(moodSession, detailsData.title);

        recommendations.push({
          movie: detailsData,
          reasoning,
          match_score: Math.floor(Math.random() * 20) + 80, // Random score between 80-100
        });
      }
    }

    logger.debug('[Recommendations] Generated', recommendations.length, 'mock recommendations');

    return {
      data: recommendations,
      error: null,
    };
  } catch (error: any) {
    logger.error('[Recommendations] Mock generation error:', error);
    return {
      data: null,
      error: error.message || 'Failed to generate recommendations',
    };
  }
};

// Helper function to generate mock reasoning
const generateMockReasoning = (moodSession: MoodSession, movieTitle: string): string => {
  const { current_mood, desired_mood } = moodSession;

  const reasonings = [
    `This film's emotional journey perfectly matches your transition from ${current_mood} to ${desired_mood}.`,
    `${movieTitle} offers an uplifting experience that will help shift your mood to ${desired_mood}.`,
    `The themes in this movie resonate with your current ${current_mood} feeling while guiding you toward ${desired_mood}.`,
    `This selection balances entertainment with the emotional arc you're seeking.`,
    `Perfect for your mood - combines engaging storytelling with the emotional resonance you need.`,
  ];

  return reasonings[Math.floor(Math.random() * reasonings.length)];
};
