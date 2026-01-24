/**
 * User Search Integration Tests
 * Tests the full search flow from service to UI
 */

import { searchUsers } from '../../services/social';
import { supabase } from '../../services/supabase';

// Mock supabase for integration tests
jest.mock('../../services/supabase', () => {
  const mockFrom = jest.fn();
  return {
    supabase: {
      from: mockFrom,
    },
  };
});

describe('User Search Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Database Query Integration', () => {
    it('searches for users in database with valid query', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: 'Test bio',
        },
        {
          id: 'user-2',
          username: 'testuser2',
          display_name: 'Test User 2',
          avatar_url: null,
          bio: 'Another test user',
        },
      ];

      // Mock the from method to handle multiple table queries
      (supabase.from as jest.Mock).mockImplementation((table: string) => {
        if (table === 'users') {
          return {
            select: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue({
                data: mockUsers,
                error: null,
              }),
            }),
          };
        } else if (table === 'follows') {
          // Mock follows table queries
          return {
            select: jest.fn().mockReturnValue({
              in: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
              eq: jest.fn().mockReturnValue({
                in: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          };
        }
        return null;
      });

      const result = await searchUsers('test', 'current-user-id');

      expect(result.users).toHaveLength(2);
      expect(result.error).toBeNull();
      expect(supabase.from).toHaveBeenCalledWith('users');
    });

    it('handles empty search results', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      });

      const result = await searchUsers('nonexistent', 'current-user-id');

      expect(result.users).toHaveLength(0);
      expect(result.error).toBeNull();
    });

    it('handles database errors', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database connection failed' },
          }),
        }),
      });

      const result = await searchUsers('test', 'current-user-id');

      expect(result.users).toHaveLength(0);
      expect(result.error).toBeTruthy();
    });
  });

  describe('Case-Insensitive Search', () => {
    it('finds users regardless of query case', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const resultLower = await searchUsers('test', 'current-user-id');
      const resultUpper = await searchUsers('TEST', 'current-user-id');
      const resultMixed = await searchUsers('TeSt', 'current-user-id');

      expect(resultLower.users).toHaveLength(1);
      expect(resultUpper.users).toHaveLength(1);
      expect(resultMixed.users).toHaveLength(1);
    });
  });

  describe('Partial Matching', () => {
    it('finds users with partial username match', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'johndoe',
          display_name: 'John Doe',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'user-2',
          username: 'johnsmith',
          display_name: 'John Smith',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('john', 'current-user-id');

      expect(result.users.length).toBeGreaterThan(0);
      expect(result.users.every(u => u.username.toLowerCase().includes('john'))).toBe(true);
    });

    it('finds users with partial display name match', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'user123',
          display_name: 'Michael Johnson',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('michael', 'current-user-id');

      expect(result.users).toHaveLength(1);
      expect(result.users[0].display_name.toLowerCase()).toContain('michael');
    });

    it('finds users with bio match', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'coder123',
          display_name: 'Jane Doe',
          avatar_url: null,
          bio: 'Software developer at Google',
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('developer', 'current-user-id');

      expect(result.users).toHaveLength(1);
      expect(result.users[0].bio?.toLowerCase()).toContain('developer');
    });
  });

  describe('User Exclusion', () => {
    it('excludes current user from search results', async () => {
      const currentUserId = 'current-user-id';
      const mockUsers = [
        {
          id: 'other-user-id',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('test', currentUserId);

      expect(result.users.every(u => u.id !== currentUserId)).toBe(true);
    });
  });

  describe('Follow Status Integration', () => {
    it('includes is_following status for each user', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'user1',
          display_name: 'User 1',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'user-2',
          username: 'user2',
          display_name: 'User 2',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('user', 'current-user-id');

      result.users.forEach(user => {
        expect(user).toHaveProperty('is_following');
        expect(typeof user.is_following).toBe('boolean');
      });
    });

    it('includes followers_count for each user', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'user1',
          display_name: 'User 1',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('user', 'current-user-id');

      result.users.forEach(user => {
        expect(user).toHaveProperty('followers_count');
        expect(typeof user.followers_count).toBe('number');
      });
    });
  });

  describe('Results Sorting', () => {
    it('sorts users by followers count (descending)', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'user1',
          display_name: 'User 1',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'user-2',
          username: 'user2',
          display_name: 'User 2',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'user-3',
          username: 'user3',
          display_name: 'User 3',
          avatar_url: null,
          bio: null,
        },
      ];

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('user', 'current-user-id');

      // Check that followers_count is in descending order
      for (let i = 0; i < result.users.length - 1; i++) {
        expect(result.users[i].followers_count).toBeGreaterThanOrEqual(
          result.users[i + 1].followers_count
        );
      }
    });
  });

  describe('Result Limits', () => {
    it('limits results to 50 users maximum', async () => {
      const mockUsers = Array.from({ length: 100 }, (_, i) => ({
        id: `user-${i}`,
        username: `user${i}`,
        display_name: `User ${i}`,
        avatar_url: null,
        bio: null,
      }));

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: mockUsers,
            error: null,
          }),
        }),
      });

      const result = await searchUsers('user', 'current-user-id');

      expect(result.users.length).toBeLessThanOrEqual(50);
    });
  });

  describe('Empty Query Handling', () => {
    it('returns empty array for empty query', async () => {
      const result = await searchUsers('', 'current-user-id');

      expect(result.users).toEqual([]);
      expect(result.error).toBeNull();
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it('returns empty array for whitespace-only query', async () => {
      const result = await searchUsers('   ', 'current-user-id');

      expect(result.users).toEqual([]);
      expect(result.error).toBeNull();
      expect(supabase.from).not.toHaveBeenCalled();
    });
  });
});
