import { searchMoviesWithFilters, SearchWithFilters } from '../tmdb';

// Mock fetch
global.fetch = jest.fn();

describe('TMDB Service - Filter Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('searchMoviesWithFilters - No Query (Discover Mode)', () => {
    it('should use discover endpoint when no search query', async () => {
      const mockResponse = {
        results: [
          {
            id: 1,
            title: 'Test Movie',
            genre_ids: [28, 12],
            release_date: '2020-05-01',
            vote_average: 7.5,
          },
        ],
        total_pages: 1,
        total_results: 1,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const filters: SearchWithFilters = {
        genres: [28],
        yearFrom: 2020,
        yearTo: 2023,
        minRating: 7,
        sortBy: 'vote_average.desc',
      };

      const result = await searchMoviesWithFilters('', filters);

      expect(global.fetch).toHaveBeenCalled();
      const callUrl = (global.fetch as jest.Mock).mock.calls[0][0];

      // Verify discover endpoint is used
      expect(callUrl).toContain('/discover/movie');

      // Verify filter parameters are included
      expect(callUrl).toContain('with_genres=28');
      expect(callUrl).toContain('primary_release_date.gte=2020-01-01');
      expect(callUrl).toContain('primary_release_date.lte=2023-12-31');
      expect(callUrl).toContain('vote_average.gte=7');
      expect(callUrl).toContain('sort_by=vote_average.desc');

      expect(result.data?.results).toEqual(mockResponse.results);
      expect(result.error).toBeNull();
    });

    it('should handle multiple genres', async () => {
      const mockResponse = {
        results: [],
        total_pages: 0,
        total_results: 0,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const filters: SearchWithFilters = {
        genres: [28, 12, 35], // Action, Adventure, Comedy
      };

      await searchMoviesWithFilters('', filters);

      const callUrl = (global.fetch as jest.Mock).mock.calls[0][0];
      // URL encoding converts commas to %2C
      expect(callUrl).toContain('with_genres=28%2C12%2C35');
    });

    it('should return empty results when no query and no filters', async () => {
      const mockResponse = {
        results: [],
        total_pages: 0,
        total_results: 0,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await searchMoviesWithFilters('', {});

      expect(result.data?.results).toEqual([]);
      expect(result.error).toBeNull();
    });
  });

  describe('searchMoviesWithFilters - With Query (Search + Client-side Filter)', () => {
    it('should search and filter by genre client-side', async () => {
      const mockSearchResults = {
        results: [
          {
            id: 1,
            title: 'Action Movie',
            genre_ids: [28], // Action
            release_date: '2020-05-01',
            vote_average: 7.5,
          },
          {
            id: 2,
            title: 'Comedy Movie',
            genre_ids: [35], // Comedy
            release_date: '2021-06-01',
            vote_average: 6.8,
          },
          {
            id: 3,
            title: 'Action Comedy',
            genre_ids: [28, 35], // Both
            release_date: '2022-07-01',
            vote_average: 8.2,
          },
        ],
        total_pages: 1,
        total_results: 3,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockSearchResults,
      });

      const filters: SearchWithFilters = {
        genres: [28], // Only Action
      };

      const result = await searchMoviesWithFilters('movie', filters);

      // Should only return movies with Action genre
      expect(result.data?.results).toHaveLength(2);
      expect(result.data?.results[0].id).toBe(1);
      expect(result.data?.results[1].id).toBe(3);
    });

    it('should filter by year range client-side', async () => {
      const mockSearchResults = {
        results: [
          {
            id: 1,
            title: 'Old Movie',
            genre_ids: [],
            release_date: '2015-05-01',
            vote_average: 7.0,
          },
          {
            id: 2,
            title: 'Recent Movie',
            genre_ids: [],
            release_date: '2021-06-01',
            vote_average: 7.5,
          },
          {
            id: 3,
            title: 'New Movie',
            genre_ids: [],
            release_date: '2023-07-01',
            vote_average: 8.0,
          },
        ],
        total_pages: 1,
        total_results: 3,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockSearchResults,
      });

      const filters: SearchWithFilters = {
        yearFrom: 2020,
        yearTo: 2022,
      };

      const result = await searchMoviesWithFilters('movie', filters);

      // Should only return movies from 2020-2022
      expect(result.data?.results).toHaveLength(1);
      expect(result.data?.results[0].id).toBe(2);
    });

    it('should filter by minimum rating client-side', async () => {
      const mockSearchResults = {
        results: [
          { id: 1, title: 'Low Rated', genre_ids: [], release_date: '2020-01-01', vote_average: 5.5 },
          { id: 2, title: 'Medium Rated', genre_ids: [], release_date: '2020-01-01', vote_average: 7.0 },
          { id: 3, title: 'High Rated', genre_ids: [], release_date: '2020-01-01', vote_average: 8.5 },
        ],
        total_pages: 1,
        total_results: 3,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockSearchResults,
      });

      const filters: SearchWithFilters = {
        minRating: 7,
      };

      const result = await searchMoviesWithFilters('movie', filters);

      // Should only return movies with rating >= 7
      expect(result.data?.results).toHaveLength(2);
      expect(result.data?.results[0].id).toBe(2);
      expect(result.data?.results[1].id).toBe(3);
    });

    it('should apply combined filters', async () => {
      const mockSearchResults = {
        results: [
          {
            id: 1,
            title: 'Perfect Match',
            genre_ids: [28],
            release_date: '2021-05-01',
            vote_average: 8.0,
          },
          {
            id: 2,
            title: 'Wrong Genre',
            genre_ids: [35],
            release_date: '2021-06-01',
            vote_average: 8.5,
          },
          {
            id: 3,
            title: 'Wrong Year',
            genre_ids: [28],
            release_date: '2015-07-01',
            vote_average: 8.2,
          },
          {
            id: 4,
            title: 'Low Rating',
            genre_ids: [28],
            release_date: '2021-08-01',
            vote_average: 6.0,
          },
        ],
        total_pages: 1,
        total_results: 4,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockSearchResults,
      });

      const filters: SearchWithFilters = {
        genres: [28],
        yearFrom: 2020,
        yearTo: 2022,
        minRating: 7,
      };

      const result = await searchMoviesWithFilters('movie', filters);

      // Should only return "Perfect Match"
      expect(result.data?.results).toHaveLength(1);
      expect(result.data?.results[0].id).toBe(1);
    });

    it('should sort by rating when specified', async () => {
      const mockSearchResults = {
        results: [
          { id: 1, title: 'Movie A', genre_ids: [], release_date: '2020-01-01', vote_average: 6.5 },
          { id: 2, title: 'Movie B', genre_ids: [], release_date: '2020-01-01', vote_average: 8.5 },
          { id: 3, title: 'Movie C', genre_ids: [], release_date: '2020-01-01', vote_average: 7.2 },
        ],
        total_pages: 1,
        total_results: 3,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockSearchResults,
      });

      const filters: SearchWithFilters = {
        sortBy: 'vote_average.desc',
      };

      const result = await searchMoviesWithFilters('movie', filters);

      // Should be sorted by rating (high to low)
      expect(result.data?.results[0].id).toBe(2); // 8.5
      expect(result.data?.results[1].id).toBe(3); // 7.2
      expect(result.data?.results[2].id).toBe(1); // 6.5
    });

    it('should sort by title alphabetically', async () => {
      const mockSearchResults = {
        results: [
          { id: 1, title: 'Zorro', genre_ids: [], release_date: '2020-01-01', vote_average: 7.0 },
          { id: 2, title: 'Avatar', genre_ids: [], release_date: '2020-01-01', vote_average: 7.0 },
          { id: 3, title: 'Matrix', genre_ids: [], release_date: '2020-01-01', vote_average: 7.0 },
        ],
        total_pages: 1,
        total_results: 3,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockSearchResults,
      });

      const filters: SearchWithFilters = {
        sortBy: 'title.asc',
      };

      const result = await searchMoviesWithFilters('movie', filters);

      // Should be sorted alphabetically
      expect(result.data?.results[0].title).toBe('Avatar');
      expect(result.data?.results[1].title).toBe('Matrix');
      expect(result.data?.results[2].title).toBe('Zorro');
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 401,
      });

      const result = await searchMoviesWithFilters('test');

      expect(result.error).toBeTruthy();
      expect(result.data).toBeNull();
    });

    it('should handle network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      const result = await searchMoviesWithFilters('test');

      expect(result.error).toBe('Network error');
      expect(result.data).toBeNull();
    });
  });
});
