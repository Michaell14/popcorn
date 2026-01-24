import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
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
      networkMode: 'offlineFirst',
    },
    mutations: {
      networkMode: 'online',
      retry: 1,
    },
  },
});

// Inline styles to guarantee visibility in production (NativeWind may not work)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#ffffff',
    fontSize: 16,
    marginTop: 16,
  },
});

const FONT_LOAD_TIMEOUT_MS = 5000;

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    SourceSansPro_400Regular,
    SourceSansPro_600SemiBold,
    SourceSansPro_700Bold,
    FiraSans_400Regular,
    FiraSans_700Bold,
  });

  const [fontTimedOut, setFontTimedOut] = useState(false);

  // Font loading timeout - continue with system fonts if custom fonts fail
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!fontsLoaded) {
        setFontTimedOut(true);
      }
    }, FONT_LOAD_TIMEOUT_MS);

    return () => clearTimeout(timeout);
  }, [fontsLoaded]);

  // Show loading state with inline styles (guaranteed visible)
  // Continue if fonts loaded, timed out, or errored (will use system fonts as fallback)
  const fontsReady = fontsLoaded || fontTimedOut || fontError;
  if (!fontsReady) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.text}>Loading...</Text>
      </View>
    );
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
