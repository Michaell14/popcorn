import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useUserSearch, useUserSearchMutation } from '../useSocial';
import * as socialService from '../../services/social';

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

describe('useUserSearch Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useUserSearch (Query)', () => {
    it('returns empty array for empty query', async () => {
      mockSocialService.searchUsers.mockResolvedValue({
        users: [],
        error: null,
      });

      const { result } = renderHook(
        () => useUserSearch('', 'user-123'),
        { wrapper: createWrapper() }
      );

      // Query is disabled for empty string
      await waitFor(() => {
        expect(result.current.data).toBeUndefined();
      });

      // Ensure searchUsers was not called
      expect(mockSocialService.searchUsers).not.toHaveBeenCalled();
    });

    it('does not query when query is less than 2 characters', async () => {
      const { result } = renderHook(
        () => useUserSearch('a', 'user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(result.current.data).toBeUndefined();
      });

      expect(mockSocialService.searchUsers).not.toHaveBeenCalled();
    });

    it('successfully searches for users with valid query', async () => {
      const mockUsers = [
        {
          id: 'user-456',
          username: 'testuser',
          display_name: 'Test User',
          bio: 'Test bio',
          avatar_url: null,
          followers_count: 10,
          is_following: false,
        },
        {
          id: 'user-789',
          username: 'anotheruser',
          display_name: 'Another User',
          bio: null,
          avatar_url: null,
          followers_count: 5,
          is_following: true,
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
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockUsers);
      expect(mockSocialService.searchUsers).toHaveBeenCalledWith('test', 'user-123');
    });

    it('returns empty array when no users found', async () => {
      mockSocialService.searchUsers.mockResolvedValue({
        users: [],
        error: null,
      });

      const { result } = renderHook(
        () => useUserSearch('nonexistent', 'user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual([]);
    });

    it('handles search errors gracefully', async () => {
      mockSocialService.searchUsers.mockResolvedValue({
        users: [],
        error: 'Database connection failed',
      });

      const { result } = renderHook(
        () => useUserSearch('test', 'user-123'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      // Even with error, should return empty array
      expect(result.current.data).toEqual([]);
    });

    it('excludes current user from results', async () => {
      const mockUsers = [
        {
          id: 'user-456',
          username: 'otheruser',
          display_name: 'Other User',
          bio: null,
          avatar_url: null,
          followers_count: 0,
          is_following: false,
        },
      ];

      mockSocialService.searchUsers.mockResolvedValue({
        users: mockUsers,
        error: null,
      });

      const { result } = renderHook(
        () => useUserSearch('user', 'current-user-id'),
        { wrapper: createWrapper() }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockSocialService.searchUsers).toHaveBeenCalledWith('user', 'current-user-id');
      expect(result.current.data?.every(u => u.id !== 'current-user-id')).toBe(true);
    });
  });

  describe('useUserSearchMutation', () => {
    it('successfully searches for users', async () => {
      const mockUsers = [
        {
          id: 'user-456',
          username: 'testuser',
          display_name: 'Test User',
          bio: 'Test bio',
          avatar_url: null,
          followers_count: 10,
          is_following: false,
        },
      ];

      mockSocialService.searchUsers.mockResolvedValue({
        users: mockUsers,
        error: null,
      });

      const { result } = renderHook(() => useUserSearchMutation(), { wrapper: createWrapper() });

      result.current.mutate({
        query: 'test',
        currentUserId: 'current-user-id',
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(result.current.data).toHaveLength(1);
      expect(result.current.data?.[0].username).toBe('testuser');
    });

    it('rejects queries shorter than 2 characters', async () => {
      const { result } = renderHook(() => useUserSearchMutation(), { wrapper: createWrapper() });

      result.current.mutate({
        query: 'a',
        currentUserId: 'current-user-id',
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error?.message).toContain('at least 2 characters');
    });

    it('handles service errors', async () => {
      mockSocialService.searchUsers.mockResolvedValue({
        users: [],
        error: 'Database error',
      });

      const { result } = renderHook(() => useUserSearchMutation(), { wrapper: createWrapper() });

      result.current.mutate({
        query: 'test',
        currentUserId: 'current-user-id',
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error?.message).toBe('Database error');
    });

    it('returns empty array when no users found', async () => {
      mockSocialService.searchUsers.mockResolvedValue({
        users: [],
        error: null,
      });

      const { result } = renderHook(() => useUserSearchMutation(), { wrapper: createWrapper() });

      result.current.mutate({
        query: 'nonexistent',
        currentUserId: 'current-user-id',
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toHaveLength(0);
    });
  });
});
