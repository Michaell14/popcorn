#!/bin/bash

# Deployment script for recommend-movies Edge Function

echo "📦 Deploying recommend-movies Edge Function to Supabase..."
echo ""

# Check if SUPABASE_ACCESS_TOKEN is set
if [ -z "$SUPABASE_ACCESS_TOKEN" ]; then
    echo "❌ ERROR: SUPABASE_ACCESS_TOKEN is not set"
    echo ""
    echo "Please get your access token from: https://supabase.com/dashboard/account/tokens"
    echo "Then run: export SUPABASE_ACCESS_TOKEN=your_token_here"
    echo ""
    exit 1
fi

# Link to the project
echo "🔗 Linking to Supabase project..."
supabase link --project-ref kifhylvywoueysvtkphd

# Deploy the function
echo "🚀 Deploying function..."
supabase functions deploy recommend-movies

# Check if deployment was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Function deployed successfully!"
    echo ""
    echo "📝 Next steps:"
    echo "1. Get your Gemini API key from: https://aistudio.google.com/apikey"
    echo "2. Set secrets by running:"
    echo "   supabase secrets set GEMINI_API_KEY=your_gemini_key"
    echo "   supabase secrets set TMDB_API_KEY=109a857eb76da748dfe2350758fb7bd7"
    echo ""
    echo "3. Test in your app by going to Mood Meter and generating suggestions!"
else
    echo ""
    echo "❌ Deployment failed. Check the error above."
fi
