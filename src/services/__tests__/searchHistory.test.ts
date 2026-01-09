import {
  getRecentSearches,
  addSearchToHistory,
  removeSearchFromHistory,
  clearSearchHistory,
} from '../searchHistory';
import { supabase } from '../supabase';

// Mock Supabase
jest.mock('../supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

describe('SearchHistory Service', () => {
  const mockUserId = 'user-123';
  const mockSearchId = 'search-456';
  const mockQuery = 'inception';
  const mockSearchType = 'movies' as const;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getRecentSearches', () => {
    it('should fetch recent searches for a user', async () => {
      const mockData = [
        { id: '1', user_id: mockUserId, query: 'inception', created_at: '2024-01-01' },
        { id: '2', user_id: mockUserId, query: 'interstellar', created_at: '2024-01-02' },
      ];

      const mockSelect = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue({
                data: mockData,
                error: null,
              }),
            }),
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      const result = await getRecentSearches(mockUserId, mockSearchType, 10);

      expect(result.searches).toEqual(mockData);
      expect(result.error).toBeNull();
      expect(supabase.from).toHaveBeenCalledWith('search_history');
      expect(mockSelect).toHaveBeenCalledWith('*');
    });

    it('should handle errors when fetching searches', async () => {
      const mockError = { message: 'Database error' };

      const mockSelect = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue({
                data: null,
                error: mockError,
              }),
            }),
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      const result = await getRecentSearches(mockUserId, mockSearchType, 10);

      expect(result.searches).toEqual([]);
      expect(result.error).toBe(mockError.message);
    });
  });

  describe('addSearchToHistory', () => {
    it('should add a new search to history', async () => {
      const mockUpsert = jest.fn().mockResolvedValue({
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        upsert: mockUpsert,
      });

      const result = await addSearchToHistory(mockUserId, mockQuery, mockSearchType);

      expect(result.success).toBe(true);
      expect(result.error).toBeNull();
      expect(supabase.from).toHaveBeenCalledWith('search_history');
      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: mockUserId,
          query: mockQuery,
          search_type: mockSearchType,
        }),
        {
          onConflict: 'user_id,query,search_type',
          ignoreDuplicates: false,
        }
      );
    });

    it('should update timestamp for duplicate query', async () => {
      const mockUpsert = jest.fn().mockResolvedValue({
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        upsert: mockUpsert,
      });

      // Add the same query twice
      await addSearchToHistory(mockUserId, mockQuery, mockSearchType);
      await addSearchToHistory(mockUserId, mockQuery, mockSearchType);

      // Both calls should succeed (upsert behavior)
      expect(mockUpsert).toHaveBeenCalledTimes(2);
      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          query: mockQuery,
          search_type: mockSearchType,
        }),
        {
          onConflict: 'user_id,query,search_type',
          ignoreDuplicates: false, // This ensures timestamp is updated
        }
      );
    });

    it('should trim whitespace from query', async () => {
      const mockUpsert = jest.fn().mockResolvedValue({
        error: null,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        upsert: mockUpsert,
      });

      await addSearchToHistory(mockUserId, '  inception  ', mockSearchType);

      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          query: 'inception', // Trimmed
        }),
        expect.any(Object)
      );
    });

    it('should reject empty queries', async () => {
      const result = await addSearchToHistory(mockUserId, '   ', mockSearchType);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Query cannot be empty');
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it('should handle database errors', async () => {
      const mockError = { message: 'Unique constraint violation' };

      const mockUpsert = jest.fn().mockResolvedValue({
        error: mockError,
      });

      (supabase.from as jest.Mock).mockReturnValue({
        upsert: mockUpsert,
      });

      const result = await addSearchToHistory(mockUserId, mockQuery, mockSearchType);

      expect(result.success).toBe(false);
      expect(result.error).toBe(mockError.message);
    });
  });

  describe('removeSearchFromHistory', () => {
    it('should remove a specific search', async () => {
      const mockDelete = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null,
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        delete: mockDelete,
      });

      const result = await removeSearchFromHistory(mockUserId, mockSearchId);

      expect(result.success).toBe(true);
      expect(result.error).toBeNull();
      expect(supabase.from).toHaveBeenCalledWith('search_history');
    });

    it('should handle errors when removing search', async () => {
      const mockError = { message: 'Not found' };

      const mockDelete = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: mockError,
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        delete: mockDelete,
      });

      const result = await removeSearchFromHistory(mockUserId, mockSearchId);

      expect(result.success).toBe(false);
      expect(result.error).toBe(mockError.message);
    });
  });

  describe('clearSearchHistory', () => {
    it('should clear all searches for a user', async () => {
      const mockDelete = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null,
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        delete: mockDelete,
      });

      const result = await clearSearchHistory(mockUserId, mockSearchType);

      expect(result.success).toBe(true);
      expect(result.error).toBeNull();
      expect(supabase.from).toHaveBeenCalledWith('search_history');
    });

    it('should handle errors when clearing history', async () => {
      const mockError = { message: 'Permission denied' };

      const mockDelete = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: mockError,
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        delete: mockDelete,
      });

      const result = await clearSearchHistory(mockUserId, mockSearchType);

      expect(result.success).toBe(false);
      expect(result.error).toBe(mockError.message);
    });
  });
});
