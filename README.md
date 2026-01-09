# Popcorn - AI Movie Recommendations

A mood-based movie recommendation app that helps users discover films based on their current emotional state and desired emotional outcome.

## Features

- AI-powered movie recommendations using Claude API
- Mood-to-movie matching
- Social features for sharing movie experiences
- Clean, modern UI with dark theme
- Watch lists (Watched, Bookmarked, Avoided)
- Activity feed from friends

## Tech Stack

- React Native 0.81 + Expo SDK 54
- React 19
- TypeScript 5.9 (strict mode)
- NativeWind (Tailwind CSS)
- React Navigation
- Supabase (Backend, Auth, Database)
- TMDB API (Movie data)
- Claude API (AI recommendations)

## Setup

### Prerequisites

- Node.js 16+ and npm
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Installation

1. Install dependencies:
```bash
npm install --legacy-peer-deps
```

2. Create `.env` file with your API keys (see `.env.example`):
```bash
cp .env.example .env
```

3. Add your API keys to `.env`:
   - Get Supabase URL and publishable key from [Supabase Dashboard](https://supabase.com/dashboard)
   - Get TMDB API key from [TMDB API](https://www.themoviedb.org/settings/api)
   - Get Claude API key from [Anthropic Console](https://console.anthropic.com/)

4. Run the app:

**For iOS/Android device (using Expo Go app):**
```bash
npm run tunnel
```
Then scan the QR code with the Expo Go app.

**For simulators:**
```bash
npx expo start
```

Press:
- `i` for iOS simulator
- `a` for Android emulator
- `w` for web (limited support)

## Project Structure

```
popcorn/
├── src/
│   ├── screens/          # Screen components
│   ├── components/       # Reusable UI components
│   ├── navigation/       # Navigation configuration
│   ├── services/         # API services
│   ├── hooks/           # Custom React hooks
│   ├── contexts/        # React contexts
│   ├── utils/           # Utility functions
│   ├── types/           # TypeScript type definitions
│   └── constants/       # App constants
├── assets/              # Images, fonts, etc.
├── App.tsx             # App entry point
└── PROJECT_CONTEXT.md  # Detailed project documentation
```

## Available Scripts

- `npm start` - Start Expo development server
- `npm run android` - Run on Android
- `npm run ios` - Run on iOS
- `npm run web` - Run on web
- `npm test` - Run tests

## Development

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for detailed project specifications, design system, database schema, and coding conventions.

## Design System

- **Colors**: Dark theme with green primary (#4ade80)
- **Fonts**: Source Sans Pro (body), Fira Sans (headings)
- **Spacing**: Tailwind spacing scale (4px base)

## License

Private project - All rights reserved
# popcorn
