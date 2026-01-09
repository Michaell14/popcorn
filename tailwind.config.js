/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      height: {
        '21': '5.25rem', // 84px - maintains 2:3 poster aspect ratio with w-14 (56px)
      },
      colors: {
        // Monochrome Color Scheme
        background: '#121212',      // Rich Dark Gray
        card: '#1E1E1E',            // Slightly lighter dark
        primary: '#ffffff',         // White - main actions, brand
        secondary: '#fbbf24',       // Amber/Gold - ratings, stars
        accent: '#e5e7eb',          // Light Gray - secondary actions

        // Tab-specific color
        tabActive: '#0056b3',       // Professional Blue - for active tab backgrounds only

        // Feature-specific colors
        bookmarked: '#fbbf24',      // Yellow for bookmarks
        watched: '#10b981',         // Green for watched status

        // Mood Colors (keep for mood meter)
        red: '#ef4444',
        redDark: '#dc2626',
        yellow: '#fbbf24',
        yellowDark: '#f59e0b',
        blue: '#60a5fa',
        blueDark: '#3b82f6',
        green: '#10b981',

        // Typography
        text: '#ffffff',
        textSecondary: '#d1d5db',   // Gray-300
        textTertiary: '#6b7280',    // Gray-500

        // UI Elements
        border: '#ffffff1a',        // 10% white opacity
        error: '#ef4444',
        success: '#10b981',         // Green for success states
      },
      fontFamily: {
        body: ['SourceSansPro_400Regular'],
        bodyMedium: ['SourceSansPro_600SemiBold'],
        bodyBold: ['SourceSansPro_700Bold'],
        heading: ['FiraSans_400Regular'],
        headingBold: ['FiraSans_700Bold'],
      },
    },
  },
  plugins: [],
}
