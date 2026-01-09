import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAddToUserMovies, useRemoveFromUserMovies, useUserMoviesList } from '../useUserMovies';
import { addToUserMovies, removeFromUserMovies, getUserMovies } from '../../services/movies';
import React from 'react';

// Mock the services
jest.mock('../../services/movies');

describe('useUserMovies Hooks - Optimistic Updates', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    jest.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  describe('useAddToUserMovies - Optimistic Updates', () => {
    it('should optimistically add movie to cache before API call', async () => {
      const mockMovie = {
        movieId: 123,
        status: 'bookmarked' as const,
        movieDetails: {
          id: 123,
          title: 'Test Movie',
          poster_path: '/test.jpg',
          backdrop_path: null,
          overview: 'Test overview',
          release_date: '2024-01-01',
          runtime: 120,
          vote_average: 0,
          vote_count: 0,
          genres: [],
          credits: {
            cast: [],
            crew: [],
          },
        },
      };

      // Mock successful API call
      (addToUserMovies as jest.Mock).mockResolvedValue({ success: true });

      // Pre-populate cache with empty list
      queryClient.setQueryData(['user-movies', 'bookmarked'], []);

      const { result } = renderHook(() => useAddToUserMovies(), { wrapper });

      // Trigger mutation
      result.current.mutate(mockMovie);

      // Check cache was updated optimistically (before API call resolves)
      await waitFor(() => {
        const cacheData = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
        expect(cacheData).toHaveLength(1);
        expect(cacheData[0].movie_id).toBe(123);
        expect(cacheData[0].status).toBe('bookmarked');
      });

      // Wait for mutation to complete
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(addToUserMovies).toHaveBeenCalledWith(
        123,
        'bookmarked',
        undefined,
        undefined,
        mockMovie.movieDetails
      );
    });

    it('should revert optimistic update on error', async () => {
      const mockMovie = {
        movieId: 123,
        status: 'bookmarked' as const,
        movieDetails: {
          id: 123,
          title: 'Test Movie',
          poster_path: '/test.jpg',
          backdrop_path: null,
          overview: 'Test overview',
          release_date: '2024-01-01',
          runtime: 120,
          vote_average: 0,
          vote_count: 0,
          genres: [],
          credits: {
            cast: [],
            crew: [],
          },
        },
      };

      const initialData = [
        { movie_id: 456, status: 'bookmarked', movies: { title: 'Existing Movie' } },
      ];

      // Mock failed API call
      (addToUserMovies as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Network error',
      });

      // Pre-populate cache
      queryClient.setQueryData(['user-movies', 'bookmarked'], initialData);

      const { result } = renderHook(() => useAddToUserMovies(), { wrapper });

      // Trigger mutation
      result.current.mutate(mockMovie);

      // Wait for error
      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      // Cache should be reverted to original state
      const cacheData = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
      expect(cacheData).toEqual(initialData);
    });

    it('should only update queries matching the status', async () => {
      const mockMovie = {
        movieId: 123,
        status: 'bookmarked' as const,
      };

      (addToUserMovies as jest.Mock).mockResolvedValue({ success: true });

      // Pre-populate cache with different statuses
      queryClient.setQueryData(['user-movies', 'bookmarked'], []);
      queryClient.setQueryData(['user-movies', 'watched'], [
        { movie_id: 999, status: 'watched' },
      ]);

      const { result } = renderHook(() => useAddToUserMovies(), { wrapper });

      result.current.mutate(mockMovie);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Bookmarked cache should be updated
      const bookmarkedCache = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
      expect(bookmarkedCache).toHaveLength(1);
      expect(bookmarkedCache[0].movie_id).toBe(123);

      // Watched cache should remain unchanged
      const watchedCache = queryClient.getQueryData(['user-movies', 'watched']) as any[];
      expect(watchedCache).toHaveLength(1);
      expect(watchedCache[0].movie_id).toBe(999);
    });
  });

  describe('useRemoveFromUserMovies - Optimistic Updates', () => {
    it('should optimistically remove movie from cache before API call', async () => {
      const mockParams = {
        movieId: 123,
        status: 'bookmarked' as const,
      };

      const initialData = [
        { movie_id: 123, status: 'bookmarked', movies: { title: 'Test Movie' } },
        { movie_id: 456, status: 'bookmarked', movies: { title: 'Another Movie' } },
      ];

      // Mock successful API call
      (removeFromUserMovies as jest.Mock).mockResolvedValue({ success: true });

      // Pre-populate cache
      queryClient.setQueryData(['user-movies', 'bookmarked'], initialData);

      const { result } = renderHook(() => useRemoveFromUserMovies(), { wrapper });

      // Trigger mutation
      result.current.mutate(mockParams);

      // Check cache was updated optimistically (movie removed)
      await waitFor(() => {
        const cacheData = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
        expect(cacheData).toHaveLength(1);
        expect(cacheData[0].movie_id).toBe(456);
      });

      // Wait for mutation to complete
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(removeFromUserMovies).toHaveBeenCalledWith(123, 'bookmarked');
    });

    it('should revert optimistic removal on error', async () => {
      const mockParams = {
        movieId: 123,
        status: 'bookmarked' as const,
      };

      const initialData = [
        { movie_id: 123, status: 'bookmarked', movies: { title: 'Test Movie' } },
        { movie_id: 456, status: 'bookmarked', movies: { title: 'Another Movie' } },
      ];

      // Mock failed API call
      (removeFromUserMovies as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Network error',
      });

      // Pre-populate cache
      queryClient.setQueryData(['user-movies', 'bookmarked'], initialData);

      const { result } = renderHook(() => useRemoveFromUserMovies(), { wrapper });

      // Trigger mutation
      result.current.mutate(mockParams);

      // Wait for error
      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      // Cache should be reverted to original state (movie restored)
      const cacheData = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
      expect(cacheData).toEqual(initialData);
      expect(cacheData).toHaveLength(2);
    });

    it('should only update queries matching the status', async () => {
      const mockParams = {
        movieId: 123,
        status: 'bookmarked' as const,
      };

      (removeFromUserMovies as jest.Mock).mockResolvedValue({ success: true });

      // Pre-populate cache with different statuses
      queryClient.setQueryData(['user-movies', 'bookmarked'], [
        { movie_id: 123, status: 'bookmarked' },
        { movie_id: 456, status: 'bookmarked' },
      ]);
      queryClient.setQueryData(['user-movies', 'watched'], [
        { movie_id: 123, status: 'watched' }, // Same movie, different status
      ]);

      const { result } = renderHook(() => useRemoveFromUserMovies(), { wrapper });

      result.current.mutate(mockParams);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Bookmarked cache should have movie removed
      const bookmarkedCache = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
      expect(bookmarkedCache).toHaveLength(1);
      expect(bookmarkedCache[0].movie_id).toBe(456);

      // Watched cache should remain unchanged
      const watchedCache = queryClient.getQueryData(['user-movies', 'watched']) as any[];
      expect(watchedCache).toHaveLength(1);
      expect(watchedCache[0].movie_id).toBe(123);
    });
  });

  describe('Integration - Toggle Bookmark', () => {
    it('should handle bookmark -> unbookmark -> bookmark sequence with optimistic updates', async () => {
      const mockMovie = {
        movieId: 123,
        status: 'bookmarked' as const,
        movieDetails: {
          id: 123,
          title: 'Test Movie',
          poster_path: '/test.jpg',
          backdrop_path: null,
          overview: '',
          release_date: '2024-01-01',
          runtime: 120,
          vote_average: 0,
          vote_count: 0,
          genres: [],
          credits: {
            cast: [],
            crew: [],
          },
        },
      };

      (addToUserMovies as jest.Mock).mockResolvedValue({ success: true });
      (removeFromUserMovies as jest.Mock).mockResolvedValue({ success: true });

      // Start with empty cache
      queryClient.setQueryData(['user-movies', 'bookmarked'], []);

      const addHook = renderHook(() => useAddToUserMovies(), { wrapper });
      const removeHook = renderHook(() => useRemoveFromUserMovies(), { wrapper });

      // 1. Add bookmark
      addHook.result.current.mutate(mockMovie);

      await waitFor(() => {
        const cache = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
        expect(cache).toHaveLength(1);
        expect(cache[0].movie_id).toBe(123);
      });

      // 2. Remove bookmark
      removeHook.result.current.mutate({ movieId: 123, status: 'bookmarked' });

      await waitFor(() => {
        const cache = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
        expect(cache).toHaveLength(0);
      });

      // 3. Add bookmark again
      addHook.result.current.mutate(mockMovie);

      await waitFor(() => {
        const cache = queryClient.getQueryData(['user-movies', 'bookmarked']) as any[];
        expect(cache).toHaveLength(1);
        expect(cache[0].movie_id).toBe(123);
      });
    });
  });
});
