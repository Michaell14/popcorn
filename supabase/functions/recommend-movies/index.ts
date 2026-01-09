import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('=== Function invoked ===');
    console.log('Headers:', Object.fromEntries(req.headers.entries()));
    console.log('Has Authorization:', !!req.headers.get('Authorization'));

    // Parse request body
    const { moodSession } = await req.json();

    // Validate input
    if (!moodSession?.current_mood || !moodSession?.desired_mood) {
      return new Response(
        JSON.stringify({ error: 'Missing required mood data' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        }
      );
    }

    // Get Supabase credentials from environment
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Missing Supabase credentials:', {
        hasUrl: !!supabaseUrl,
        hasKey: !!supabaseAnonKey,
      });
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500,
        }
      );
    }

    // Get Authorization header
    const authHeader = req.headers.get('Authorization');

    console.log('Auth header present:', !!authHeader);

    if (!authHeader) {
      console.error('Missing Authorization header');
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Please log in' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 401,
        }
      );
    }

    // Extract JWT from "Bearer <token>" format
    const jwt = authHeader.replace('Bearer ', '');

    console.log('JWT extracted, length:', jwt.length);

    // Create Supabase client with the JWT
    const supabaseClient = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Verify the JWT and get user - use the JWT directly
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(jwt);

    console.log('Auth verification:', {
      hasUser: !!user,
      userId: user?.id,
      error: userError?.message
    });

    if (userError || !user) {
      console.error('JWT verification failed:', userError?.message);
      return new Response(
        JSON.stringify({
          error: 'Invalid or expired session',
          details: userError?.message,
          hint: 'Please log out and log back in'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 401,
        }
      );
    }

    console.log('✅ User authenticated:', user.id);

    // Fetch user's watch history (last 20 movies)
    const { data: watchHistory, error: historyError } = await supabaseClient
      .from('user_movies')
      .select('movie_id, movies(title)')
      .eq('user_id', user.id)
      .eq('status', 'watched')
      .order('created_at', { ascending: false })
      .limit(20);

    const watchedTitles = watchHistory?.map(item => item.movies?.title).filter(Boolean) || [];

    console.log('Generating recommendations with Groq for user:', user.id);
    console.log('Mood:', moodSession.current_mood, '→', moodSession.desired_mood);

    // Call Groq API to get recommendations
    const recommendations = await getGroqRecommendations(moodSession, watchedTitles);

    console.log('Groq returned', recommendations.length, 'recommendations');

    // For each recommendation, fetch movie details from TMDB
    const enrichedRecommendations = await enrichWithTMDB(recommendations);

    console.log('Enriched', enrichedRecommendations.length, 'recommendations with TMDB data');

    // Save mood session to database
    await supabaseClient
      .from('mood_sessions')
      .insert({
        user_id: user.id,
        current_mood: moodSession.current_mood,
        desired_mood: moodSession.desired_mood,
        who_with: moodSession.who_with,
        rating: moodSession.rating,
        duration: moodSession.duration,
        type: moodSession.type,
        custom_instructions: moodSession.custom_instructions,
      });

    return new Response(
      JSON.stringify({ recommendations: enrichedRecommendations }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error in recommend-movies function:', error);

    // Determine appropriate status code
    let statusCode = 500;
    let errorMessage = 'Internal server error';

    if (error instanceof Error) {
      errorMessage = error.message;

      // Check for specific error types
      if (errorMessage.includes('GROQ_API_KEY') || errorMessage.includes('TMDB_API_KEY')) {
        statusCode = 500; // Server configuration error
        errorMessage = 'Server configuration error - please contact support';
      } else if (errorMessage.includes('AI service is busy')) {
        statusCode = 429; // Too many requests
        // Keep the user-friendly message
      } else if (errorMessage.includes('AI service error')) {
        statusCode = 503; // Service unavailable
        errorMessage = 'AI service temporarily unavailable - please try again in a moment';
      } else if (errorMessage.includes('TMDB')) {
        statusCode = 503; // Service unavailable
        errorMessage = 'Movie database temporarily unavailable - please try again';
      } else if (errorMessage.includes('mood data')) {
        statusCode = 400; // Bad request
      }
    }

    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: statusCode,
      }
    );
  }
});

// Function to call Groq API
async function getGroqRecommendations(moodSession: any, watchedTitles: string[]) {
  const groqApiKey = Deno.env.get('GROQ_API_KEY');
  if (!groqApiKey) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const prompt = buildPrompt(moodSession, watchedTitles);

  // Call Groq API - OpenAI-compatible format
  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile', // High quality, 1K requests/day free
        messages: [
          {
            role: 'system',
            content: 'You are an expert movie curator. You respond ONLY with valid JSON arrays, no markdown, no explanations.'
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
        response_format: { type: 'json_object' }, // Request JSON
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Groq API error:', errorText);

    // Handle rate limiting with user-friendly message
    if (response.status === 429) {
      throw new Error('AI service is busy. Please wait a moment and try again.');
    }

    throw new Error(`AI service error: ${response.statusText}`);
  }

  const data = await response.json();

  if (!data.choices || !data.choices[0]?.message?.content) {
    console.error('Unexpected Groq response:', JSON.stringify(data));
    throw new Error('Invalid response from Groq API');
  }

  const content = data.choices[0].message.content;

  // Parse JSON response
  let parsed;
  try {
    // Try to parse directly
    parsed = JSON.parse(content);
  } catch (e) {
    // If that fails, try to extract JSON from markdown code blocks
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error('Failed to parse Groq response:', content);
      throw new Error('Failed to parse recommendations from Groq');
    }
    parsed = JSON.parse(jsonMatch[0]);
  }

  // Handle both array and object with recommendations key
  const recommendations = Array.isArray(parsed) ? parsed : parsed.recommendations;

  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    throw new Error('No valid recommendations returned');
  }

  return recommendations;
}

// Build the prompt for Groq
function buildPrompt(moodSession: any, watchedTitles: string[]): string {
  const {
    current_mood,
    desired_mood,
    who_with,
    rating,
    duration,
    type,
    custom_instructions,
  } = moodSession;

  return `You are an expert movie curator specializing in emotional journeys through film.

A user wants to transition from feeling "${current_mood}" to feeling "${desired_mood}".

User Context:
- Currently feeling: ${current_mood}
- Wants to feel: ${desired_mood}
- Watching with: ${who_with?.join(', ') || 'themselves'}
- Preferred rating: ${rating}
- Available time: ${duration}
- Preference: ${type} (hidden gem vs popular hit)
${custom_instructions ? `- Custom preferences: ${custom_instructions}` : ''}
${watchedTitles.length > 0 ? `- Recently watched (avoid these): ${watchedTitles.slice(0, 10).join(', ')}` : ''}

Task: Recommend exactly 5 movies that will guide this emotional transition from ${current_mood} to ${desired_mood}.

Rules:
1. Prioritize emotional resonance over popularity
2. Consider the emotional arc from current mood to desired mood (not just the end state)
3. Respect their filters strictly:
   - Rating: Only suggest movies with MPAA rating of ${rating} or milder
   - Duration: ${duration === '<90 mins' ? 'Movies under 90 minutes' : duration === '~2 hours' ? 'Movies around 90-130 minutes' : 'Movies over 130 minutes'}
   - Type: ${type === 'Hidden gem' ? 'Favor lesser-known films, indie movies, and critically acclaimed but not mainstream hits' : 'Include well-known, popular films'}
4. Honor their custom instructions carefully
5. Avoid recently watched movies
6. Each movie should have a different emotional approach to the journey
7. Use the EXACT title as it appears in TMDB (The Movie Database)
8. Include the release year for accuracy

Respond with ONLY this JSON structure (no markdown, no backticks, no explanation):
{
  "recommendations": [
    {
      "title": "Exact TMDB movie title",
      "year": 2013,
      "reasoning": "One sentence (max 120 chars) explaining the emotional journey from ${current_mood} to ${desired_mood}"
    }
  ]
}

Focus on the emotional transformation. Consider:
- Catharsis (releasing the current emotion)
- Gradual mood shift through the narrative
- Resonance with their starting emotional state
- Satisfying arrival at the desired emotional state`;
}

// Fetch movie details from TMDB
async function enrichWithTMDB(recommendations: any[]) {
  const tmdbApiKey = Deno.env.get('TMDB_API_KEY');
  if (!tmdbApiKey) {
    throw new Error('TMDB_API_KEY not configured');
  }

  const enriched = [];

  for (const rec of recommendations) {
    try {
      // Search TMDB by title and year
      const searchUrl = `https://api.themoviedb.org/3/search/movie?api_key=${tmdbApiKey}&query=${encodeURIComponent(rec.title)}&year=${rec.year}`;
      const searchResponse = await fetch(searchUrl);

      if (!searchResponse.ok) {
        console.error(`TMDB search failed for ${rec.title}:`, searchResponse.statusText);
        continue;
      }

      const searchData = await searchResponse.json();

      if (searchData.results && searchData.results.length > 0) {
        const movieId = searchData.results[0].id;

        // Get full movie details
        const detailsUrl = `https://api.themoviedb.org/3/movie/${movieId}?api_key=${tmdbApiKey}&append_to_response=credits`;
        const detailsResponse = await fetch(detailsUrl);

        if (!detailsResponse.ok) {
          console.error(`TMDB details failed for ${rec.title}:`, detailsResponse.statusText);
          continue;
        }

        const movieDetails = await detailsResponse.json();

        enriched.push({
          movie: movieDetails,
          reasoning: rec.reasoning,
          match_score: Math.floor(85 + Math.random() * 15), // Random score 85-100
        });
      } else {
        console.warn(`No TMDB results found for: ${rec.title} (${rec.year})`);
      }
    } catch (error) {
      console.error(`Failed to fetch TMDB data for ${rec.title}:`, error);
      // Continue with next movie
    }
  }

  if (enriched.length < 3) {
    throw new Error('Could not find enough movies on TMDB. Try adjusting your filters.');
  }

  return enriched;
}
