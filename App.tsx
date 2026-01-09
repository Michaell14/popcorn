import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  SourceSansPro_400Regular,
  SourceSansPro_600SemiBold,
  SourceSansPro_700Bold,
} from '@expo-google-fonts/source-sans-pro';
import {
  FiraSans_400Regular,
  FiraSans_700Bold,
} from '@expo-google-fonts/fira-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/contexts/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import { ErrorBoundary } from './src/components/ui/ErrorBoundary';
import OfflineBanner from './src/components/ui/OfflineBanner';

// Create a QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 2,
      networkMode: 'offlineFirst', // Allow queries to run with cached data when offline
    },
    mutations: {
      networkMode: 'online', // Mutations require network connection
      retry: 1,
    },
  },
});

export default function App() {
  const [fontsLoaded] = useFonts({
    SourceSansPro_400Regular,
    SourceSansPro_600SemiBold,
    SourceSansPro_700Bold,
    FiraSans_400Regular,
    FiraSans_700Bold,
  });

  // Global handler for unhandled promise rejections
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('[UNHANDLED PROMISE REJECTION]', event.reason);

      if (__DEV__) {
        console.warn('🚨 UNHANDLED PROMISE REJECTION DETECTED 🚨');
        console.warn('Reason:', event.reason);
        console.warn('Promise:', event.promise);
      }

      // In production, send to error tracking service
      // Example: Sentry.captureException(event.reason);
    };

    // For web-like environments
    if (typeof window !== 'undefined' && 'addEventListener' in window) {
      window.addEventListener('unhandledrejection', handleUnhandledRejection);

      return () => {
        window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      };
    }
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="light" />
          <AppNavigator />
          <OfflineBanner />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
