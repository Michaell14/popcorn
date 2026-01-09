# Popcorn - AI Movie Recommendation App

## Project Overview

**Name**: Popcorn
**Description**: A mood-based movie recommendation app that helps users discover films based on their current emotional state and desired emotional outcome. A modern, social alternative to Letterboxd.

**Goal**: Launch a polished, app-store-ready mobile application that combines AI-powered recommendations with social features for sharing movie experiences with friends.

**Key Differentiators**:
- AI mood-to-movie matching using Claude API
- Simple, clean interface (vs cluttered Letterboxd)
- Social-first design similar to Beli app
- Focus on emotional journey, not just ratings

---

## Tech Stack

### Frontend
- **Framework**: React Native with Expo (managed workflow)
- **Language**: TypeScript (strict mode)
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **Navigation**: React Navigation v6
  - Bottom tabs for main navigation
  - Stack navigator for modals/detail screens
- **State Management**:
  - React Query (@tanstack/query) for server state
  - React Context for auth state
  - Local state with useState/useReducer
- **Fonts**: 
  - Source Sans Pro (body text)
  - Fira Sans (headings)
- **Icons**: React Native Vector Icons or Expo Icons

### Backend
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (email, Google, Apple)
- **Real-time**: Supabase Realtime (for activity feeds)
- **Serverless**: Supabase Edge Functions (Deno)
- **Storage**: Supabase Storage (user avatars)

### APIs
- **TMDB API**: Movie metadata, posters, ratings
- **Groq API**: AI-powered recommendations via Llama 3.3 70B (via Edge Functions)

### Development Tools
- **IDE**: Cursor with Claude Code
- **Testing**: Jest + React Native Testing Library
- **Version Control**: Git

---

## Design System

### Colors
```javascript
const colors = {
  // Backgrounds
  background: '#1a1a1a',      // Main dark background
  card: '#2a2a2a',            // Card/elevated surfaces
  
  // Primary Colors
  primary: '#4ade80',         // Green (CTA buttons, success)
  secondary: '#fbbf24',       // Yellow (pleasant moods)
  accent: '#60a5fa',          // Blue (calm moods)
  
  // Mood Colors
  red: '#ef4444',             // Negative moods (irritated, tense)
  redDark: '#dc2626',
  yellow: '#fbbf24',          // Energized moods (cheerful, playful)
  yellowDark: '#f59e0b',
  blue: '#60a5fa',            // Low energy (down, tired)
  blueDark: '#3b82f6',
  green: '#4ade80',           // Calm moods (at ease, good)
  greenDark: '#22c55e',
  
  // Text
  text: '#ffffff',            // Primary text
  textSecondary: '#a3a3a3',   // Secondary text
  textTertiary: '#737373',    // Disabled/placeholder
  
  // UI Elements
  border: '#404040',          // Borders/dividers
  error: '#ef4444',           // Error states
  success: '#4ade80',         // Success states
}
```

### Typography
```javascript
const fonts = {
  body: 'SourceSansPro',      // Body text
  heading: 'FiraSans',         // Headings
  
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  
  weights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  }
}
```

### Spacing
Use Tailwind spacing scale (4px base unit):
- xs: 4px (1 unit)
- sm: 8px (2 units)
- md: 16px (4 units)
- lg: 24px (6 units)
- xl: 32px (8 units)

### Border Radius
- sm: 8px (buttons, pills)
- md: 12px (cards)
- lg: 16px (modals)
- full: 9999px (circular buttons, mood pills)

---

## Database Schema (Supabase)

### Table: `users`
Extends Supabase `auth.users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies:
-- Users can read their own profile
-- Users can read profiles of friends
-- Users can update only their own profile
```

### Table: `movies`
Cache of TMDB movie data
```sql
CREATE TABLE movies (
  id INTEGER PRIMARY KEY,  -- TMDB movie ID
  title TEXT NOT NULL,
  overview TEXT,
  poster_path TEXT,
  backdrop_path TEXT,
  release_date DATE,
  runtime INTEGER,
  genres TEXT[],
  rating DECIMAL(3,1),
  vote_count INTEGER,
  tmdb_data JSONB,  -- Full TMDB response for future use
  last_synced TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Public read access (no RLS needed)
```

### Table: `user_movies`
User's movie lists (watched, bookmarked, avoided)
```sql
CREATE TABLE user_movies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  movie_id INTEGER REFERENCES movies(id),
  status TEXT NOT NULL CHECK (status IN ('watched', 'bookmarked', 'avoided')),
  rating DECIMAL(2,1) CHECK (rating >= 0 AND rating <= 10),
  review TEXT,
  watched_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, movie_id, status)
);

-- RLS Policies:
-- Users can only CRUD their own movie entries
-- Friends can read watched/reviewed movies (not bookmarked/avoided)
```

### Table: `friendships`
```sql
CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  friend_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, friend_id),
  CHECK (user_id != friend_id)
);

-- RLS Policies:
-- Users can read their own friendships
-- Users can create friendship requests
-- Users can update status of friendships where they are friend_id
```

### Table: `activity_feed`
Denormalized feed for performance
```sql
CREATE TABLE activity_feed (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  movie_id INTEGER REFERENCES movies(id),
  action_type TEXT NOT NULL CHECK (action_type IN ('watched', 'bookmarked', 'reviewed')),
  rating DECIMAL(2,1),
  review TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_activity_feed_user_created ON activity_feed(user_id, created_at DESC);

-- RLS Policies:
-- Users can read activity from their friends only
-- Users can create their own activity
-- Activity auto-created via triggers on user_movies
```

### Table: `mood_sessions`
Temporary storage for mood meter sessions (auto-delete after 24h)
```sql
CREATE TABLE mood_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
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

-- Auto-delete trigger
CREATE OR REPLACE FUNCTION delete_expired_mood_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM mood_sessions WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Run via pg_cron or Edge Function
-- RLS: Users can only access their own sessions
```

---

## Screen Specifications

### 1. Authentication Screens

#### LoginScreen (`/src/screens/auth/LoginScreen.tsx`)
- Dark background (#1a1a1a)
- App logo/name at top
- Email input field
- Password input field
- "Sign In" button (green #4ade80)
- Divider: "or continue with"
- Social auth buttons:
  - Google (with Google logo)
  - Apple (with Apple logo)
- "Don't have an account? Sign Up" link at bottom

#### SignUpScreen (`/src/screens/auth/SignUpScreen.tsx`)
- Similar to LoginScreen
- Additional fields: username, display name
- "Create Account" button instead of "Sign In"
- "Already have an account? Sign In" link

---

### 2. Home Screen (`/src/screens/HomeScreen.tsx`)

**Purpose**: Activity feed showing what friends are watching

**Layout**:
- Header: "Popcorn" title, notifications icon
- Feed of activity cards:
  - User avatar (left)
  - "[Name] watched [Movie Title]" 
  - Movie poster thumbnail
  - Rating (if given)
  - Review text (if given)
  - Timestamp ("2 days ago")
  - Like/comment icons (bottom)
- Infinite scroll
- Pull to refresh

**Empty State**: "Follow friends to see their activity"

---

### 3. Mood Meter Screen (`/src/screens/MoodMeterScreen.tsx`)

**THE CORE FEATURE - Match wireframe exactly**

**Header**: "Your Mood Meter" title

**Section 1: Mood Selector**
- Two large pill-shaped buttons side by side
- Left pill: "I'm feeling" + current mood (e.g., "Calm")
  - Background color matches mood (green for calm)
- Arrow icon between pills (→)
- Right pill: "I want to feel" + desired mood (e.g., "Pleasant")
  - Background color matches mood (yellow for pleasant)
- Tapping either pill opens MoodPickerModal

**Section 2: Filters**
- "Who are you with?" 
  - Pill buttons: Myself, Friends (default selected/blue), Partner, Family
  - + button to add custom
  
- "Rating"
  - Pill buttons: G, PG (default selected/blue), PG-13, R
  
- "How long"
  - Pill buttons: <90 mins, ~2 hours (default selected/blue), >2 hours
  
- "Type"
  - Pill buttons: Hidden gem, Popular hit (default selected/blue)

**Section 3: Custom Instructions**
- Text area with placeholder:
  "I enjoy comedy movies, especially ones with quirky humor. I love clowns, circuses, or birthday party settings!"
- Dark background (#2a2a2a), light text
- 4-5 lines tall

**Section 4: Generate Button**
- Full-width green button (#4ade80)
- Text: "Generate Suggestions"
- Sparkle/magic wand icon
- On press: validate form → create mood_session → call Edge Function → navigate to SuggestionsScreen

---

### 4. Mood Picker Modal (`/src/components/mood/MoodPickerModal.tsx`)

**Header**: "How are you feeling now?" or "How do you want to feel?"

**Mood Grid** (4 columns):

**Red Zone** (background: #ef4444):
- Irritated
- Restless
- Concerned
- Tense
- Uneasy
- Peeved

**Yellow Zone** (background: #fbbf24):
- Energized
- Eager
- Cheerful
- Curious
- Pleasant
- Focused
- Pleased
- Playful

**Blue Zone** (background: #60a5fa):
- Down
- Bored
- Tired

**Green Zone** (background: #4ade80):
- Calm
- At Ease
- Good
- Thoughtful

Each mood button:
- Rounded rectangle
- Color coded to zone
- White text
- On press: select mood, close modal, update parent

---

### 5. Suggestions Screen (`/src/screens/SuggestionsScreen.tsx`)

**Header**: "Curated for You!" 
**Subheader**: "Suggestion: 1/5"

**Main Area**:
- Large movie poster card
- Movie title overlay at bottom
- TMDB rating badge (7.7 with star icon)
- Rotten Tomatoes score (86 with tomato icon)

**Details Section**:
- PG rating badge
- Year, Runtime, Genre ("2009 | 1h 28m | Family/Comedy")
- Plot summary (first 2 lines, "...show more" to expand)

**Cast & Crew Section**:
- Horizontal scroll of actor avatars with names
- Role underneath (e.g., "Mr. Fox", "Badger")

**Action Buttons** (bottom):
- X button (red, dismiss this suggestion)
- → button (white, next suggestion)
- Bookmark button (green, add to bookmarked)

**Swipe Gestures**:
- Swipe left = dismiss
- Swipe right = bookmark
- Tap = expand to full movie details

---

### 6. Movie Detail Screen (`/src/screens/MovieDetailScreen.tsx`)

Similar to SuggestionsScreen but full screen:
- Backdrop image at top
- Back button (top left)
- Bookmark button (top right)
- Movie info (title, year, runtime, genres)
- Rating
- Full plot
- Full cast & crew
- "Add to Watched" button
- "Add to Bookmarked" button
- Reviews from friends (if any)

---

### 7. Lists Screen (`/src/screens/ListsScreen.tsx`)

**Three Tabs**:
1. Watched (with count, e.g., "102")
2. Bookmarked (with count, e.g., "52")
3. Avoided (with count, e.g., "3")

**List View**:
- Movie poster thumbnail (left)
- Title + year
- Personal rating (if given)
- Drag handles for reordering
- Tap to view movie details

**Empty States**:
- "No movies watched yet"
- "No movies bookmarked"
- "No movies avoided"

---

### 8. Profile Screen (`/src/screens/ProfileScreen.tsx`)

**Header**:
- Avatar (circular, top center)
- Username (@username)
- Display name
- Bio
- Edit Profile button (if own profile)
- Follow/Unfollow button (if other's profile)

**Stats Row**:
- Reviews count
- Followers count
- Following count

**Lists Section**:
- "Your Lists" heading
- Watched (with count) →
- Bookmarked (with count) →
- Avoided (with count) →

**Recent Reviews**:
- "Recent Reviews:" heading
- Review cards showing:
  - "You watched [Movie Title]"
  - Rating
  - Review text
  - Timestamp

**Settings** (if own profile):
- Account settings
- Notification preferences
- Privacy settings
- Sign out

---

### 9. Discover/Search Screen (`/src/screens/DiscoverScreen.tsx`)

**Search Bar** (top):
- "Search movies, directors, actors" placeholder
- Magnifying glass icon

**Featured Movies** (when no search):
- Horizontal scrolling sections:
  - "Featured Movies"
  - "Trending Now"
  - "Classics"

**Search Results** (when searching):
- Grid of movie posters (2 columns)
- Movie title underneath
- Rating badge
- Infinite scroll

---

## Folder Structure
```
popcorn-app/
├── src/
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   └── SignUpScreen.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── MoodMeterScreen.tsx
│   │   ├── SuggestionsScreen.tsx
│   │   ├── MovieDetailScreen.tsx
│   │   ├── ListsScreen.tsx
│   │   ├── ProfileScreen.tsx
│   │   └── DiscoverScreen.tsx
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   └── Avatar.tsx
│   │   ├── mood/
│   │   │   ├── MoodPickerModal.tsx
│   │   │   ├── MoodPill.tsx
│   │   │   └── MoodSelector.tsx
│   │   ├── movie/
│   │   │   ├── MovieCard.tsx
│   │   │   ├── MoviePoster.tsx
│   │   │   └── RatingBadge.tsx
│   │   └── social/
│   │       ├── ActivityCard.tsx
│   │       ├── FriendList.tsx
│   │       └── UserAvatar.tsx
│   ├── navigation/
│   │   ├── AppNavigator.tsx
│   │   ├── AuthNavigator.tsx
│   │   └── TabNavigator.tsx
│   ├── services/
│   │   ├── supabase.ts
│   │   ├── auth.ts
│   │   ├── tmdb.ts
│   │   ├── recommendations.ts
│   │   └── movies.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useMovies.ts
│   │   ├── useRecommendations.ts
│   │   └── useFriends.ts
│   ├── contexts/
│   │   └── AuthContext.tsx
│   ├── utils/
│   │   ├── tmdb.ts
│   │   ├── formatting.ts
│   │   └── validation.ts
│   ├── types/
│   │   ├── index.ts
│   │   ├── supabase.ts
│   │   ├── movie.ts
│   │   ├── mood.ts
│   │   └── recommendation.ts
│   └── constants/
│       ├── colors.ts
│       ├── moods.ts
│       └── config.ts
├── supabase/
│   └── functions/
│       └── recommend-movies/
│           └── index.ts
├── assets/
├── .env
├── .env.example
├── app.json
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── PROJECT_CONTEXT.md (this file)
```

---

## API Integration Details

### TMDB API

**Base URL**: `https://api.themoviedb.org/3`

**Key Endpoints**:
- `GET /search/movie?query={query}` - Search movies
- `GET /movie/{id}` - Get movie details
- `GET /discover/movie?with_genres={genres}` - Discover with filters
- `GET /genre/movie/list` - Get all genres
- `GET /movie/{id}/credits` - Get cast & crew

**Image URLs**: `https://image.tmdb.org/t/p/{size}{path}`
- Poster sizes: w92, w154, w185, w342, w500, w780, original
- Backdrop sizes: w300, w780, w1280, original

**Rate Limit**: 40 requests / 10 seconds

**Caching Strategy**:
1. Check local Supabase `movies` table first
2. If not found or stale (>7 days), fetch from TMDB
3. Cache in Supabase for future use

---

### Groq API (via Supabase Edge Function)

**Endpoint**: `POST /functions/recommend-movies`

**Request Body**:
```typescript
{
  moodSession: {
    current_mood: string;
    desired_mood: string;
    who_with: string[];
    rating: string;
    duration: string;
    type: string;
    custom_instructions?: string;
  }
}
```

**Edge Function Flow**:
1. Authenticate user via JWT
2. Fetch user's watch history (last 20 movies from user_movies)
3. Construct prompt for Groq (Llama 3.3 70B):
```
You are an expert movie curator specializing in emotional journeys through film.

A user wants to transition from feeling [CURRENT_MOOD] to feeling [DESIRED_MOOD].

User Context:
- Currently feeling: {current_mood}
- Wants to feel: {desired_mood}
- Watching with: {who_with}
- Preferred rating: {rating}
- Available time: {duration}
- Preference: {type} (hidden gem vs popular hit)
- Custom instructions: {custom_instructions}
- Recently watched: {list of last 20 movie titles}

Task: Recommend exactly 5 movies that will guide this emotional transition.

Rules:
1. Prioritize emotional resonance over popularity
2. Consider the arc from current → desired mood (not just end state)
3. Respect their filters (rating, duration, type)
4. Honor custom instructions carefully
5. Avoid recently watched movies
6. If "hidden gem" selected, avoid blockbusters; if "popular hit", include well-known films

Respond with ONLY this JSON structure (no markdown, no backticks, no explanation):
{
  "recommendations": [
    {
      "title": "Exact TMDB movie title",
      "year": 2013,
      "reasoning": "One sentence explaining emotional journey (max 120 chars)"
    }
  ]
}
```

4. Call Groq API (OpenAI-compatible format)
5. Parse JSON response
6. For each movie:
   - Search TMDB by title + year
   - Fetch full details
   - Cache in Supabase `movies` table
7. Return enriched recommendations:
```typescript
{
  recommendations: [
    {
      movie: TMDBMovie,  // Full movie object
      reasoning: string,
      match_score: number  // 0-100 confidence
    }
  ]
}
```

**Error Handling**:
- Groq API timeout: Retry once, then return error
- Movie not found on TMDB: Skip and get next recommendation
- No recommendations match filters: Return user-friendly message
- Rate limit (429): Return user-friendly "AI service busy" message

---

## Authentication Flow

### Sign Up
1. User enters email, password, username, display_name
2. Call `supabase.auth.signUp()`
3. Supabase sends verification email
4. On email verification, trigger creates profile in `users` table
5. User redirected to main app

### Sign In (Email)
1. User enters email, password
2. Call `supabase.auth.signInWithPassword()`
3. On success, fetch user profile
4. Store session, redirect to app

### Sign In (OAuth - Google/Apple)
1. User taps Google/Apple button
2. Call `supabase.auth.signInWithOAuth({ provider })`
3. Redirect to OAuth provider
4. On success, return to app with session
5. If first time, trigger creates profile in `users` table

### Session Management
- Supabase automatically handles session refresh
- Store session in AsyncStorage (Supabase SDK does this)
- Check auth state on app launch
- Auto-refresh tokens before expiry

### Sign Out
1. Call `supabase.auth.signOut()`
2. Clear local session
3. Redirect to login screen

---

## Privacy & Security

### Data Privacy
- **Mood sessions**: Auto-delete after 24 hours (not long-term tracked)
- **Activity feed**: Only visible to accepted friends
- **Reviews**: Public to friends, private otherwise
- **Bookmarked/Avoided lists**: Always private

### Row Level Security (RLS)

Enable RLS on all tables:
```sql
-- Users can read their own data
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

-- Users can read friend profiles
CREATE POLICY "Users can view friend profiles"
  ON users FOR SELECT
  USING (
    id IN (
      SELECT friend_id FROM friendships 
      WHERE user_id = auth.uid() AND status = 'accepted'
    )
  );

-- Similar policies for all tables
```

### API Security
- **Groq API key**: Never in frontend, only in Edge Functions (stored as secret)
- **TMDB API key**: Can be in frontend (public), but still use env vars
- **Supabase keys**: Use anon key in frontend (RLS protects data)

### Input Validation
- Sanitize all user inputs (especially custom instructions)
- Validate mood selections against allowed list
- Check file uploads (avatars) for type/size

---

## Development Workflow

### Environment Setup
1. Create Supabase project
2. Get API keys (Supabase, TMDB, Groq)
3. Create `.env` file:
```
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=xxx
EXPO_PUBLIC_TMDB_API_KEY=xxx
```
4. In Supabase Edge Functions, set secrets:
```bash
supabase secrets set GROQ_API_KEY=xxx
```

### Running the App
```bash
npm install
npx expo start
```

Press:
- `i` for iOS simulator
- `a` for Android emulator
- `w` for web (limited support)

### Testing
```bash
npm test                  # Run all tests
npm test -- --watch       # Watch mode
npm test -- --coverage    # Coverage report
```

---

## Coding Conventions

### TypeScript
- Use strict mode
- Define interfaces for all data structures
- No `any` types (use `unknown` if necessary)
- Prefer `const` over `let`

### React
- Functional components only (no classes)
- Use hooks (useState, useEffect, etc.)
- Custom hooks for reusable logic
- PropTypes or TypeScript interfaces for props

### Naming
- Components: PascalCase (`MoodMeterScreen.tsx`)
- Functions: camelCase (`fetchMovieDetails`)
- Constants: UPPER_SNAKE_CASE (`MOOD_OPTIONS`)
- Types/Interfaces: PascalCase (`interface User`)

### File Organization
- One component per file
- Group related components in folders
- Index files for clean imports
- Co-locate tests with components (`Component.test.tsx`)

### Styling
- Use NativeWind/Tailwind classes
- Define custom colors in `tailwind.config.js`
- No inline styles (use className)
- Responsive design (mobile-first)

### Comments
- JSDoc for public functions
- Inline comments for complex logic only
- No commented-out code in commits

---

## Feature Flags / Phases

### Phase 1: MVP (Core Features)
- ✅ Authentication (email, Google, Apple)
- ✅ Mood Meter UI
- ✅ Claude API recommendations
- ✅ TMDB integration
- ✅ Movie detail screen
- ✅ Watched/Bookmarked lists
- ✅ Basic profile

### Phase 2: Social
- 🔲 Friend system (add/remove/block)
- 🔲 Activity feed
- 🔲 Friend profiles
- 🔲 Search users

### Phase 3: Polish
- 🔲 Animations and transitions
- 🔲 Skeleton loaders
- 🔲 Error boundaries
- 🔲 Offline support
- 🔲 Push notifications

### Phase 4: Launch
- 🔲 App Store submission
- 🔲 Google Play submission
- 🔲 Landing page
- 🔲 Analytics

---

## Key Mood-to-Genre Mappings (Reference)

Use these as hints for Claude recommendations:

**Calm → Pleasant**:
- Genres: Feel-good comedy, slice-of-life, light drama
- Examples: Little Miss Sunshine, The Grand Budapest Hotel

**Down → Energized**:
- Genres: Action-comedy, adventure, uplifting sports
- Examples: Guardians of the Galaxy, Creed

**Tense → Calm**:
- Genres: Meditative, nature documentaries, gentle drama
- Examples: My Neighbor Totoro, Chef

**Restless → Focused**:
- Genres: Thriller, mystery, heist
- Examples: Inception, Ocean's Eleven

**Bored → Curious**:
- Genres: Sci-fi, mind-bending, documentary
- Examples: Interstellar, Free Solo

---

## Error States

### Network Errors
- Display: "Unable to connect. Check your internet connection."
- Action: Retry button

### API Errors (TMDB)
- Display: "Couldn't load movie data. Try again."
- Fallback: Use cached data if available

### API Errors (Groq)
- Display: "Couldn't generate recommendations. Try adjusting your mood selection."
- Rate limit: "AI service is busy. Please wait a moment and try again."
- Fallback: Offer manual browse/search

### Auth Errors
- Invalid credentials: "Email or password incorrect"
- Weak password: "Password must be at least 8 characters"
- Email in use: "This email is already registered"

### Empty States
- No friends: "Find friends to see their movie activity"
- No watched movies: "Start tracking your movie journey"
- No recommendations: "Try adjusting your mood or filters"

---

## Performance Targets

- App launch: < 2 seconds
- Navigation: < 100ms transitions
- Image loading: Progressive (blur-up)
- API calls: < 3 seconds (with loading state)
- List scrolling: 60 FPS

---

## Accessibility

- Minimum touch target: 44x44 pt
- Color contrast: WCAG AA (4.5:1 for text)
- Screen reader support (AccessibilityInfo)
- Keyboard navigation where applicable
- Reduced motion support

---

## Notes for Claude Code

When implementing features:
1. **Always check this context first**
2. **Match the design system exactly** (colors, fonts, spacing)
3. **Use TypeScript** for all files
4. **Follow folder structure** as defined
5. **Add tests** for business logic
6. **Handle errors gracefully** with user-friendly messages
7. **Keep components small** and reusable
8. **Use React Query** for API calls (caching, loading, error states)
9. **Respect privacy requirements** (RLS, session-only mood data)
10. **Match wireframe designs** pixel-perfect when provided

---

**Last Updated**: [Current Date]
**Version**: 1.0
**Status**: In Development