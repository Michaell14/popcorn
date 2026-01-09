import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import {
  useUserSearch,
  useFriendshipStatus,
  useSendFriendRequest,
  useAcceptFriendRequest,
  useRemoveFriend,
  useFriends,
  usePendingRequests,
} from '../useSocial';
import * as socialService from '../../services/social';
import type { User } from '../../types';

// Mock the social service
jest.mock('../../services/social');

const mockSocialService = socialService as jest.Mocked<typeof socialService>;

// Helper to create a wrapper with QueryClient
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useSocial Hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useUserSearch', () => {
    it('should return empty array for empty query', async () => {
      mockSocialService.searchUsers.mockResolvedValue({
        users: [],
        error: null,
      });

      const { result } = renderHook(
        () => useUserSearch('', 'user-123'),
        { wrapper: createWrapper() }
      );

      // Query is disabled for empty string, so data may be undefined
      await waitFor(() => {
        expect(result.current.data === undefined || result.current.data?.length === 0).toBe(true);
      });
    });

    it('should debounce search query', async () => {
      jest.useFakeTimers();

      mockSocialService.searchUsers.mockResolvedValue({
        users: [
          {
            id: 'user-456',
            username: 'testuser',
            display_name: 'Test User',
          } as User,
        ],
        error: null,
      });

      const { result, rerender } = renderHook(
        ({ query }) => useUserSearch(query, 'user-123', 300),
        {
          wrapper: createWrapper(),
          initialProps: { query: '' },
        }
      );

      // Change query
      rerender({ query: 't' });
      rerender({ query: 'te' });
      rerender({ query: 'tes' });
      rerender({ query: 'test' });

      // Debounce hasn't fired yet
      expect(mockSocialService.searchUsers).not.toHaveBeenCalled();

      // Fast-forward time by 300ms
      jest.advanceTimersByTime(300);

      await waitFor(() => {
        expect(mockSocialService.searchUsers).toHaveBeenCalledTimes(1);
        expect(mockSocialService.searchUsers).toHaveBeenCalledWith('test', 'user-123');
      });

      jest.useRealTimers();
    });

    it('should return users from searchUsers service', async () => {
      const mockUsers: User[] = [
        {
          id: 'user-456',
          username: 'testuser',
          display_name: 'Test User',
          bio: 'Test bio',
        },
        {
          id: 'user-789',
          username: 'anotheruser',
          display_name: 'Another User',
        },
      ];

      mockSocialService.searchUsers.mockResolvedValue({
        users: mockUsers,
        error: null,
      });

      const { result } = renderHook(
        () => useUserSearch('test', 'user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(result.current.data).toEqual(mockUsers);
      });
    });

    it('should not query when query is empty', async () => {
      const { result } = renderHook(
        () => useUserSearch('   ', 'user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(mockSocialService.searchUsers).not.toHaveBeenCalled();
      });
    });
  });

  describe('useFriendshipStatus', () => {
    it('should not query when user IDs are missing', async () => {
      const { result } = renderHook(
        () => useFriendshipStatus(undefined, undefined),
        { wrapper: createWrapper() }
      );

      // Query is disabled, so data will be undefined
      await waitFor(() => {
        expect(mockSocialService.getFriendshipStatus).not.toHaveBeenCalled();
        expect(result.current.data).toBeUndefined();
      });
    });

    it('should fetch friendship status from service', async () => {
      mockSocialService.getFriendshipStatus.mockResolvedValue({
        status: 'friends',
        error: null,
      });

      const { result } = renderHook(
        () => useFriendshipStatus('user-123', 'user-456'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(mockSocialService.getFriendshipStatus).toHaveBeenCalledWith('user-123', 'user-456');
        expect(result.current.data?.status).toBe('friends');
      });
    });

    it('should not query when currentUserId equals targetUserId', async () => {
      const { result } = renderHook(
        () => useFriendshipStatus('user-123', 'user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(mockSocialService.getFriendshipStatus).not.toHaveBeenCalled();
      });
    });

    it('should handle all friendship statuses', async () => {
      const statuses: Array<'none' | 'pending_sent' | 'pending_received' | 'friends' | 'blocked'> = [
        'none',
        'pending_sent',
        'pending_received',
        'friends',
        'blocked',
      ];

      for (const status of statuses) {
        mockSocialService.getFriendshipStatus.mockResolvedValue({
          status,
          error: null,
        });

        const { result } = renderHook(
          () => useFriendshipStatus('user-123', 'user-456'),
          { wrapper: createWrapper() }
        );

        await waitFor(() => {
          expect(result.current.data?.status).toBe(status);
        });
      }
    });
  });

  describe('useSendFriendRequest', () => {
    it('should call sendFriendRequest service', async () => {
      mockSocialService.sendFriendRequest.mockResolvedValue({
        success: true,
        error: null,
      });

      const { result } = renderHook(
        () => useSendFriendRequest('user-123'),
        { wrapper: createWrapper() }
      );

      result.current.mutate('user-456');

      await waitFor(() => {
        expect(mockSocialService.sendFriendRequest).toHaveBeenCalledWith('user-123', 'user-456');
        expect(result.current.isSuccess).toBe(true);
      });
    });

    it('should handle errors', async () => {
      mockSocialService.sendFriendRequest.mockResolvedValue({
        success: false,
        error: 'Failed to send request',
      });

      const { result } = renderHook(
        () => useSendFriendRequest('user-123'),
        { wrapper: createWrapper() }
      );

      result.current.mutate('user-456');

      await waitFor(() => {
        expect(result.current.isError).toBe(false); // Service doesn't throw, returns error
      });
    });
  });

  describe('useAcceptFriendRequest', () => {
    it('should call acceptFriendRequest service', async () => {
      mockSocialService.acceptFriendRequest.mockResolvedValue({
        success: true,
        error: null,
      });

      const { result } = renderHook(
        () => useAcceptFriendRequest('user-123'),
        { wrapper: createWrapper() }
      );

      result.current.mutate('user-456');

      await waitFor(() => {
        expect(mockSocialService.acceptFriendRequest).toHaveBeenCalledWith('user-123', 'user-456');
        expect(result.current.isSuccess).toBe(true);
      });
    });
  });

  describe('useRemoveFriend', () => {
    it('should call removeFriend service', async () => {
      mockSocialService.removeFriend.mockResolvedValue({
        success: true,
        error: null,
      });

      const { result } = renderHook(
        () => useRemoveFriend('user-123'),
        { wrapper: createWrapper() }
      );

      result.current.mutate('user-456');

      await waitFor(() => {
        expect(mockSocialService.removeFriend).toHaveBeenCalledWith('user-123', 'user-456');
        expect(result.current.isSuccess).toBe(true);
      });
    });
  });

  describe('useFriends', () => {
    it('should not query when userId is undefined', async () => {
      const { result } = renderHook(
        () => useFriends(undefined),
        { wrapper: createWrapper() }
      );

      // Query is disabled, so data will be undefined
      await waitFor(() => {
        expect(mockSocialService.getFriends).not.toHaveBeenCalled();
        expect(result.current.data).toBeUndefined();
      });
    });

    it('should fetch friends list from service', async () => {
      const mockFriends: User[] = [
        {
          id: 'user-456',
          username: 'friend1',
          display_name: 'Friend One',
        },
        {
          id: 'user-789',
          username: 'friend2',
          display_name: 'Friend Two',
        },
      ];

      mockSocialService.getFriends.mockResolvedValue({
        friends: mockFriends,
        error: null,
      });

      const { result } = renderHook(
        () => useFriends('user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(mockSocialService.getFriends).toHaveBeenCalledWith('user-123');
        expect(result.current.data).toEqual(mockFriends);
      });
    });
  });

  describe('usePendingRequests', () => {
    it('should not query when userId is undefined', async () => {
      const { result } = renderHook(
        () => usePendingRequests(undefined),
        { wrapper: createWrapper() }
      );

      // Query is disabled, so data will be undefined
      await waitFor(() => {
        expect(mockSocialService.getPendingRequests).not.toHaveBeenCalled();
        expect(result.current.data).toBeUndefined();
      });
    });

    it('should fetch pending requests from service', async () => {
      const mockRequests: User[] = [
        {
          id: 'user-456',
          username: 'requester1',
          display_name: 'Requester One',
        },
      ];

      mockSocialService.getPendingRequests.mockResolvedValue({
        requests: mockRequests,
        error: null,
      });

      const { result } = renderHook(
        () => usePendingRequests('user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(mockSocialService.getPendingRequests).toHaveBeenCalledWith('user-123');
        expect(result.current.data).toEqual(mockRequests);
      });
    });

    it('should refetch periodically', async () => {
      jest.useFakeTimers();

      mockSocialService.getPendingRequests.mockResolvedValue({
        requests: [],
        error: null,
      });

      const { result } = renderHook(
        () => usePendingRequests('user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(mockSocialService.getPendingRequests).toHaveBeenCalledTimes(1);
      });

      // Fast-forward 60 seconds (refetch interval)
      jest.advanceTimersByTime(60000);

      await waitFor(() => {
        expect(mockSocialService.getPendingRequests).toHaveBeenCalledTimes(2);
      });

      jest.useRealTimers();
    });
  });
});
