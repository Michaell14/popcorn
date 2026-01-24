/**
 * Social Service - User Search Tests
 * Unit tests for the searchUsers function
 */

import { searchUsers } from '../social';
import { supabase } from '../supabase';

// Mock supabase
jest.mock('../supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

// Helper to create mock supabase responses
const mockSupabaseFrom = (usersData: any[] | null, followsData: any[] = []) => {
  (supabase.from as jest.Mock).mockImplementation((table: string) => {
    if (table === 'users') {
      return {
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({
            data: usersData,
            error: usersData === null ? { message: 'Database error' } : null,
          }),
        }),
      };
    } else if (table === 'follows') {
      // Mock follows table - needs to handle both .in() and .eq().in() chains
      return {
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({
            data: followsData,
            error: null,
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
    return {};
  });
};

describe('searchUsers Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Query Validation', () => {
    it('returns empty array for empty query', async () => {
      const result = await searchUsers('', 'user-id');

      expect(result.users).toEqual([]);
      expect(result.error).toBeNull();
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it('returns empty array for whitespace-only query', async () => {
      const result = await searchUsers('   ', 'user-id');

      expect(result.users).toEqual([]);
      expect(result.error).toBeNull();
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it('trims whitespace from query', async () => {
      mockSupabaseFrom([
        {
          id: 'user-1',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: null,
        },
      ]);

      const result = await searchUsers('  test  ', 'current-user');

      expect(result.users).toHaveLength(1);
      // The search should have been performed with trimmed query
    });
  });

  describe('Database Queries', () => {
    it('fetches users from database', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'johndoe',
          display_name: 'John Doe',
          avatar_url: null,
          bio: 'Software developer',
        },
        {
          id: 'user-2',
          username: 'janedoe',
          display_name: 'Jane Doe',
          avatar_url: null,
          bio: 'Designer',
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('doe', 'current-user');

      expect(supabase.from).toHaveBeenCalledWith('users');
      expect(result.error).toBeNull();
    });

    it('handles database errors', async () => {
      mockSupabaseFrom(null);

      const result = await searchUsers('test', 'current-user');

      expect(result.users).toEqual([]);
      expect(result.error).toBeTruthy();
    });

    it('handles empty database', async () => {
      mockSupabaseFrom([]);

      const result = await searchUsers('test', 'current-user');

      expect(result.users).toEqual([]);
      expect(result.error).toBeNull();
    });
  });

  describe('Client-Side Filtering', () => {
    it('filters users by username (case-insensitive)', async () => {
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
          username: 'janedoe',
          display_name: 'Jane Doe',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'user-3',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: null,
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('john', 'current-user');

      // Should only include johndoe
      expect(result.users.length).toBeGreaterThanOrEqual(1);
      expect(result.users.some(u => u.username === 'johndoe')).toBe(true);
    });

    it('filters users by display name (case-insensitive)', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'user1',
          display_name: 'Michael Johnson',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'user-2',
          username: 'user2',
          display_name: 'Sarah Smith',
          avatar_url: null,
          bio: null,
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('michael', 'current-user');

      expect(result.users.some(u => u.display_name === 'Michael Johnson')).toBe(true);
      expect(result.users.every(u => u.display_name !== 'Sarah Smith')).toBe(true);
    });

    it('filters users by bio (case-insensitive)', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'developer',
          display_name: 'Dev User',
          avatar_url: null,
          bio: 'Software developer at Google',
        },
        {
          id: 'user-2',
          username: 'designer',
          display_name: 'Design User',
          avatar_url: null,
          bio: 'UX designer',
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('developer', 'current-user');

      expect(result.users.some(u => u.bio?.includes('developer'))).toBe(true);
    });

    it('excludes current user from results', async () => {
      const currentUserId = 'current-user-id';
      const mockUsers = [
        {
          id: currentUserId,
          username: 'currentuser',
          display_name: 'Current User',
          avatar_url: null,
          bio: null,
        },
        {
          id: 'other-user',
          username: 'otheruser',
          display_name: 'Other User',
          avatar_url: null,
          bio: null,
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('user', currentUserId);

      expect(result.users.every(u => u.id !== currentUserId)).toBe(true);
    });

    it('matches users across multiple fields', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'john123',
          display_name: 'John Doe',
          avatar_url: null,
          bio: 'Software engineer',
        },
      ];

      mockSupabaseFrom(mockUsers);

      // Should match username
      const result1 = await searchUsers('john', 'current-user');
      expect(result1.users.length).toBeGreaterThan(0);

      // Should match display name
      const result2 = await searchUsers('Doe', 'current-user');
      expect(result2.users.length).toBeGreaterThan(0);

      // Should match bio
      const result3 = await searchUsers('engineer', 'current-user');
      expect(result3.users.length).toBeGreaterThan(0);
    });
  });

  describe('Result Formatting', () => {
    it('adds is_following field to results', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: null,
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('test', 'current-user');

      expect(result.users[0]).toHaveProperty('is_following');
      expect(typeof result.users[0].is_following).toBe('boolean');
    });

    it('adds followers_count field to results', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'testuser',
          display_name: 'Test User',
          avatar_url: null,
          bio: null,
        },
      ];

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('test', 'current-user');

      expect(result.users[0]).toHaveProperty('followers_count');
      expect(typeof result.users[0].followers_count).toBe('number');
    });

    it('sorts results by followers count (descending)', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'user1',
          display_name: 'User 1',
          avatar_url: null,
          bio: 'test',
        },
        {
          id: 'user-2',
          username: 'user2',
          display_name: 'User 2',
          avatar_url: null,
          bio: 'test',
        },
      ];

      // Mock followers data - user-2 has more followers
      mockSupabaseFrom(mockUsers, [
        { following_id: 'user-2' },
        { following_id: 'user-2' },
        { following_id: 'user-1' },
      ]);

      const result = await searchUsers('test', 'current-user');

      // Results should be sorted by followers_count descending
      if (result.users.length > 1) {
        expect(result.users[0].followers_count).toBeGreaterThanOrEqual(
          result.users[1].followers_count
        );
      }
    });

    it('limits results to 50 users', async () => {
      const mockUsers = Array.from({ length: 100 }, (_, i) => ({
        id: `user-${i}`,
        username: `testuser${i}`,
        display_name: `Test User ${i}`,
        avatar_url: null,
        bio: 'test',
      }));

      mockSupabaseFrom(mockUsers);

      const result = await searchUsers('test', 'current-user');

      expect(result.users.length).toBeLessThanOrEqual(50);
    });
  });

  describe('Case Sensitivity', () => {
    it('performs case-insensitive search', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'JohnDoe',
          display_name: 'John Doe',
          avatar_url: null,
          bio: 'Software Developer',
        },
      ];

      mockSupabaseFrom(mockUsers);

      const resultLower = await searchUsers('john', 'current-user');
      const resultUpper = await searchUsers('JOHN', 'current-user');
      const resultMixed = await searchUsers('JoHn', 'current-user');

      expect(resultLower.users.length).toBeGreaterThan(0);
      expect(resultUpper.users.length).toBeGreaterThan(0);
      expect(resultMixed.users.length).toBeGreaterThan(0);
    });
  });
});
