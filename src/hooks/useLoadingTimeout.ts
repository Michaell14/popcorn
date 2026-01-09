import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Hook to handle loading timeouts
 * Automatically calls onTimeout callback if loading state persists beyond timeout duration
 *
 * @param isLoading - Current loading state
 * @param onTimeout - Callback to execute when timeout occurs
 * @param timeoutMs - Timeout duration in milliseconds (default: 15000ms = 15 seconds)
 */
export function useLoadingTimeout(
  isLoading: boolean,
  onTimeout: () => void,
  timeoutMs: number = 15000
) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Set timeout if loading
    if (isLoading) {
      timeoutRef.current = setTimeout(() => {
        onTimeout();
      }, timeoutMs);
    }

    // Cleanup on unmount or when loading changes
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [isLoading, onTimeout, timeoutMs]);
}

/**
 * Hook to manage loading state with automatic timeout handling
 * Returns loading state and handlers for starting/stopping loading with timeout protection
 *
 * @param timeoutMs - Timeout duration in milliseconds (default: 15000ms = 15 seconds)
 * @returns Object with loading state and control functions
 */
export function useLoadingWithTimeout(timeoutMs: number = 15000) {
  const [isLoading, setIsLoading] = useState(false);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTimeout = useCallback(() => {
    setHasTimedOut(true);
    setIsLoading(false);
    setError('Request timed out. Please check your connection and try again.');
  }, []);

  useLoadingTimeout(isLoading, handleTimeout, timeoutMs);

  const startLoading = useCallback(() => {
    setIsLoading(true);
    setHasTimedOut(false);
    setError(null);
  }, []);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
  }, []);

  const retry = useCallback(() => {
    setIsLoading(true);
    setHasTimedOut(false);
    setError(null);
  }, []);

  return {
    isLoading,
    hasTimedOut,
    error,
    startLoading,
    stopLoading,
    retry,
    setError,
  };
}
