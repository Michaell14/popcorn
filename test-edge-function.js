#!/usr/bin/env node

/**
 * Test script to diagnose Edge Function issues
 *
 * Usage: node test-edge-function.js
 */

const SUPABASE_URL = 'https://kifhylvywoueysvtkphd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_XVh9-PL01LYZgMjngpPTAg_6E1PBP3U';

async function testEdgeFunction() {
  console.log('🧪 Testing Edge Function...\n');
  console.log('Endpoint:', `${SUPABASE_URL}/functions/v1/recommend-movies`);
  console.log('');

  const testPayload = {
    moodSession: {
      current_mood: 'Calm',
      desired_mood: 'Energized',
      who_with: ['Myself'],
      rating: 'PG',
      duration: '~2 hours',
      type: 'Popular hit',
      custom_instructions: 'I love action movies',
    },
  };

  console.log('📤 Sending test payload:');
  console.log(JSON.stringify(testPayload, null, 2));
  console.log('');

  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/recommend-movies`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testPayload),
      }
    );

    console.log('📥 Response status:', response.status, response.statusText);
    console.log('');

    const data = await response.text();

    if (response.ok) {
      console.log('✅ SUCCESS! Edge Function is working!');
      console.log('');
      console.log('Response:');
      try {
        const jsonData = JSON.parse(data);
        console.log(JSON.stringify(jsonData, null, 2));

        if (jsonData.recommendations) {
          console.log('');
          console.log(`🎬 Received ${jsonData.recommendations.length} movie recommendations`);
        }
      } catch (e) {
        console.log(data);
      }
    } else {
      console.log('❌ ERROR: Edge Function returned an error');
      console.log('');
      console.log('Response body:');
      console.log(data);
      console.log('');

      // Try to parse error details
      try {
        const errorData = JSON.parse(data);
        console.log('Error details:');
        console.log(JSON.stringify(errorData, null, 2));

        // Common error diagnostics
        console.log('');
        console.log('🔍 Common causes:');

        if (data.includes('GEMINI_API_KEY')) {
          console.log('   ❌ GEMINI_API_KEY is not set in Supabase secrets');
          console.log('   → Get key from: https://aistudio.google.com/apikey');
          console.log('   → Add in Supabase: Edge Functions > Manage secrets');
        }

        if (data.includes('TMDB_API_KEY')) {
          console.log('   ❌ TMDB_API_KEY is not set in Supabase secrets');
          console.log('   → Value should be: 109a857eb76da748dfe2350758fb7bd7');
          console.log('   → Add in Supabase: Edge Functions > Manage secrets');
        }

        if (data.includes('Unauthorized') || data.includes('401')) {
          console.log('   ❌ Authentication issue');
          console.log('   → Make sure you\'re logged in to the app');
        }

        if (data.includes('mood_sessions')) {
          console.log('   ❌ Database table "mood_sessions" does not exist');
          console.log('   → Create the table in Supabase SQL Editor (see PROJECT_CONTEXT.md)');
        }

        if (data.includes('user_movies')) {
          console.log('   ❌ Database table "user_movies" does not exist');
          console.log('   → Table should already exist from previous setup');
        }
      } catch (e) {
        // Not JSON, just show raw error
      }
    }

  } catch (error) {
    console.log('❌ Network error:', error.message);
    console.log('');
    console.log('Possible causes:');
    console.log('   - Edge Function not deployed yet');
    console.log('   - Network connectivity issue');
    console.log('   - Supabase project is down');
  }

  console.log('');
  console.log('📚 Next steps:');
  console.log('   1. Check Edge Function logs in Supabase Dashboard');
  console.log('   2. Verify API secrets are set (GEMINI_API_KEY, TMDB_API_KEY)');
  console.log('   3. Check that Edge Function is deployed');
  console.log('');
  console.log('Dashboard:', 'https://supabase.com/dashboard/project/kifhylvywoueysvtkphd/functions');
}

testEdgeFunction();
