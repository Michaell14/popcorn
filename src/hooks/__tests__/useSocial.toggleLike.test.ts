import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useToggleLike } from '../useSocial';
import { toggleLike } from '../../services/social';
import type { ActivityFeedItem } from '../../types';
import React from 'react';

// Mock the social service
jest.mock('../../services/social', () => ({
  toggleLike: jest.fn(),
}));

// Mock logger
jest.mock('../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('useToggleLike - Optimistic Updates', () => {
  let queryClient: QueryClient;
  let wrapper: React.FC<{ children: React.ReactNode }>;

  const mockActivity: ActivityFeedItem = {
    id: 'activity-1',
    user_id: 'user-1',
    movie_id: 123,
    action_type: 'watched',
    rating: 8.5,
    review: 'Great movie!',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    likes_count: 5,
    comments_count: 3,
    is_liked: false,
    users: {
      id: 'user-1',
      username: 'testuser',
      display_name: 'Test User',
      avatar_url: undefined,
    },
    movies: {
      id: 123,
      title: 'Test Movie',
      poster_path: '/test.jpg',
      release_date: '2024-01-01',
      rating: 8.0,
    },
  };

  beforeEach(() => {
    // Create a fresh QueryClient for each test
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
        mutations: {
          retry: false,
        },
      },
    });

    // Create wrapper with QueryClientProvider
    wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children);

    jest.clearAllMocks();
  });

  afterEach(() => {
    queryClient.clear();
  });

  describe('Optimistic Updates for activity-feed', () => {
    it('should optimistically update activity-feed when toggling like', async () => {
      // Pre-populate the cache with activity feed data
      const initialData: ActivityFeedItem[] = [mockActivity];
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], initialData);

      // Mock successful API call
      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      // Call the mutation
      result.current.mutate();

      // Check that the data was optimistically updated (before API call completes)
      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
        expect(updatedData).toBeDefined();
        expect(updatedData[0].is_liked).toBe(true);
        expect(updatedData[0].likes_count).toBe(6);
      });

      // Wait for mutation to complete
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Verify API was called
      expect(toggleLike).toHaveBeenCalledWith('activity-1', 'current-user');
    });

    it('should decrement likes_count when unliking', async () => {
      // Pre-populate with liked activity
      const likedActivity: ActivityFeedItem = {
        ...mockActivity,
        is_liked: true,
        likes_count: 6,
      };
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [likedActivity]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
        expect(updatedData[0].is_liked).toBe(false);
        expect(updatedData[0].likes_count).toBe(5);
      });
    });

    it('should not allow likes_count to go below 0', async () => {
      // Pre-populate with activity that has 1 like
      const almostZeroActivity: ActivityFeedItem = {
        ...mockActivity,
        is_liked: true,
        likes_count: 1,
      };
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [almostZeroActivity]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
        expect(updatedData[0].likes_count).toBe(0);
      });
    });
  });

  describe('Optimistic Updates for followed-users-feed', () => {
    it('should optimistically update followed-users-feed when toggling like', async () => {
      // Pre-populate the cache with followed users feed data
      const initialData: ActivityFeedItem[] = [mockActivity];
      queryClient.setQueryData(['followed-users-feed', 'current-user', 20], initialData);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['followed-users-feed', 'current-user', 20]) as ActivityFeedItem[];
        expect(updatedData).toBeDefined();
        expect(updatedData[0].is_liked).toBe(true);
        expect(updatedData[0].likes_count).toBe(6);
      });
    });

    it('should update multiple query keys simultaneously', async () => {
      // Pre-populate both feed types
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [mockActivity]);
      queryClient.setQueryData(['followed-users-feed', 'current-user', 20], [mockActivity]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      // Both feeds should be updated
      await waitFor(() => {
        const activityFeedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
        const followedFeedData = queryClient.getQueryData(['followed-users-feed', 'current-user', 20]) as ActivityFeedItem[];

        expect(activityFeedData[0].is_liked).toBe(true);
        expect(activityFeedData[0].likes_count).toBe(6);

        expect(followedFeedData[0].is_liked).toBe(true);
        expect(followedFeedData[0].likes_count).toBe(6);
      });
    });
  });

  describe('Error Handling and Rollback', () => {
    it('should rollback optimistic update on error', async () => {
      const initialData: ActivityFeedItem[] = [mockActivity];
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], initialData);

      // Mock API failure
      (toggleLike as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      // Wait for mutation to fail
      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      // Data should be rolled back to original state
      const rolledBackData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
      expect(rolledBackData[0].is_liked).toBe(false);
      expect(rolledBackData[0].likes_count).toBe(5);
    });

    it('should rollback both feed types on error', async () => {
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [mockActivity]);
      queryClient.setQueryData(['followed-users-feed', 'current-user', 20], [mockActivity]);

      (toggleLike as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      // Both feeds should be rolled back
      const activityFeedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
      const followedFeedData = queryClient.getQueryData(['followed-users-feed', 'current-user', 20]) as ActivityFeedItem[];

      expect(activityFeedData[0].is_liked).toBe(false);
      expect(activityFeedData[0].likes_count).toBe(5);

      expect(followedFeedData[0].is_liked).toBe(false);
      expect(followedFeedData[0].likes_count).toBe(5);
    });
  });

  describe('Multiple Activities', () => {
    it('should only update the specific activity being liked', async () => {
      const activity1: ActivityFeedItem = { ...mockActivity, id: 'activity-1' };
      const activity2: ActivityFeedItem = { ...mockActivity, id: 'activity-2' };
      const activity3: ActivityFeedItem = { ...mockActivity, id: 'activity-3' };

      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [activity1, activity2, activity3]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-2', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];

        // Only activity-2 should be updated
        expect(updatedData[0].is_liked).toBe(false); // activity-1 unchanged
        expect(updatedData[1].is_liked).toBe(true);  // activity-2 liked
        expect(updatedData[2].is_liked).toBe(false); // activity-3 unchanged

        expect(updatedData[0].likes_count).toBe(5);
        expect(updatedData[1].likes_count).toBe(6);
        expect(updatedData[2].likes_count).toBe(5);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty activity feed', async () => {
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], []);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      // Should not crash with empty feed
      result.current.mutate();

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });
    });

    it('should handle undefined likes_count', async () => {
      const activityWithUndefinedCount: ActivityFeedItem = {
        ...mockActivity,
        likes_count: undefined as any,
      };

      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [activityWithUndefinedCount]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
        expect(updatedData[0].likes_count).toBe(1); // Should treat undefined as 0, then increment
      });
    });

    it('should handle activity not found in feed', async () => {
      const differentActivity: ActivityFeedItem = {
        ...mockActivity,
        id: 'different-activity',
      };

      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [differentActivity]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        const updatedData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];
        // Activity should remain unchanged since the ID doesn't match
        expect(updatedData[0].is_liked).toBe(false);
        expect(updatedData[0].likes_count).toBe(5);
      });
    });

    it('should handle non-array query data gracefully', async () => {
      // Set invalid data (not an array)
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], null);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      // Should not crash with invalid data
      result.current.mutate();

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });
    });
  });

  describe('Query Invalidation', () => {
    it('should invalidate activity-feed queries after mutation settles', async () => {
      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [mockActivity]);

      (toggleLike as jest.Mock).mockResolvedValueOnce({ success: true });

      const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      result.current.mutate();

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Should invalidate both feed types
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['activity-feed'] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['followed-users-feed'] });
    });
  });

  describe('Concurrent Mutations', () => {
    it('should handle multiple simultaneous like toggles', async () => {
      const activity1: ActivityFeedItem = { ...mockActivity, id: 'activity-1' };
      const activity2: ActivityFeedItem = { ...mockActivity, id: 'activity-2' };

      queryClient.setQueryData(['activity-feed', 20, 'current-user'], [activity1, activity2]);

      (toggleLike as jest.Mock).mockResolvedValue({ success: true });

      const { result: result1 } = renderHook(() => useToggleLike('activity-1', 'current-user'), {
        wrapper,
      });

      const { result: result2 } = renderHook(() => useToggleLike('activity-2', 'current-user'), {
        wrapper,
      });

      // Trigger both mutations simultaneously
      result1.current.mutate();
      result2.current.mutate();

      await waitFor(() => {
        expect(result1.current.isSuccess).toBe(true);
        expect(result2.current.isSuccess).toBe(true);
      });

      const finalData = queryClient.getQueryData(['activity-feed', 20, 'current-user']) as ActivityFeedItem[];

      // Both should be updated
      expect(finalData[0].is_liked).toBe(true);
      expect(finalData[1].is_liked).toBe(true);
    });
  });
});
