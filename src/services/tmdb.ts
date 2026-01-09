import { Config } from '../constants/config';
import {
  TMDBMovie,
  TMDBMovieDetails,
  DiscoverFilters,
  Genre,
} from '../types/movie';
import { logger } from '../utils/logger';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

const apiKey = Config.tmdb.apiKey;

/**
 * Fetch wrapper that adds a timeout to prevent hanging on slow networks
 * @param url - The URL to fetch
 * @param options - Fetch options
 * @param timeout - Timeout in milliseconds (default: 10000 = 10 seconds)
 * @returns Promise<Response>
 * @throws Error if timeout is reached or network fails
 */
const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeout = 10000
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error.name === 'AbortError') {
      throw new Error('Request timeout. Please check your internet connection and try again.');
    }

    throw error;
  }
};

// Helper function to build URL with API key
const buildUrl = (endpoint: string, params: Record<string, any> = {}) => {
  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.append('api_key', apiKey);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value.toString());
    }
  });

  return url.toString();
};

// Helper Functions
export const getPosterUrl = (
  path: string | null,
  size: 'small' | 'medium' | 'large' = 'medium'
): string => {
  if (!path) {
    return 'https://via.placeholder.com/500x750?text=No+Poster';
  }

  const sizeMap = {
    small: 'w185',
    medium: 'w342',
    large: 'w500',
  };

  return `${TMDB_IMAGE_BASE_URL}/${sizeMap[size]}${path}`;
};

export const getBackdropUrl = (
  path: string | null,
  size: 'medium' | 'large' = 'medium'
): string => {
  if (!path) {
    return 'https://via.placeholder.com/1280x720?text=No+Backdrop';
  }

  const sizeMap = {
    medium: 'w780',
    large: 'w1280',
  };

  return `${TMDB_IMAGE_BASE_URL}/${sizeMap[size]}${path}`;
};

export const formatRuntime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return `${mins}m`;
  }

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}m`;
};

export const formatReleaseDate = (date: string): string => {
  if (!date) return 'N/A';
  return date.split('-')[0]; // Return just the year
};

// API Functions
export const searchMovies = async (
  query: string,
  page: number = 1
): Promise<{ data: { results: TMDBMovie[]; total_pages: number; total_results: number } | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Searching for movies:', query);

    const url = buildUrl('/search/movie', {
      query,
      page,
    });

    const response = await fetchWithTimeout(url, {}, 10000);

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      data: {
        results: data.results || [],
        total_pages: data.total_pages || 0,
        total_results: data.total_results || 0,
      },
      error: null,
    };
  } catch (error: any) {
    logger.error('[TMDB] Search error:', error);
    return {
      data: null,
      error: error.message || 'Failed to search movies',
    };
  }
};

export const getMovieDetails = async (
  movieId: number
): Promise<{ data: TMDBMovieDetails | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Fetching movie details:', movieId);

    const url = buildUrl(`/movie/${movieId}`, {
      append_to_response: 'credits',
    });

    const response = await fetchWithTimeout(url, {}, 10000);

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      data: data as TMDBMovieDetails,
      error: null,
    };
  } catch (error: any) {
    logger.error('[TMDB] Get details error:', error);
    return {
      data: null,
      error: error.message || 'Failed to fetch movie details',
    };
  }
};

export const discoverMovies = async (
  filters: DiscoverFilters = {}
): Promise<{ data: { results: TMDBMovie[] } | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Discovering movies with filters:', filters);

    const url = buildUrl('/discover/movie', {
      ...filters,
      sort_by: filters.sort_by || 'popularity.desc',
    });

    const response = await fetchWithTimeout(url, {}, 10000);

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      data: {
        results: data.results || [],
      },
      error: null,
    };
  } catch (error: any) {
    logger.error('[TMDB] Discover error:', error);
    return {
      data: null,
      error: error.message || 'Failed to discover movies',
    };
  }
};

export const getGenres = async (): Promise<{ data: Genre[] | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Fetching genres');

    const url = buildUrl('/genre/movie/list');

    const response = await fetchWithTimeout(url, {}, 10000);

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      data: data.genres || [],
      error: null,
    };
  } catch (error: any) {
    logger.error('[TMDB] Get genres error:', error);
    return {
      data: null,
      error: error.message || 'Failed to fetch genres',
    };
  }
};

export const searchMovieByTitleAndYear = async (
  title: string,
  year: number
): Promise<{ data: TMDBMovie | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Searching for movie by title and year:', title, year);

    const url = buildUrl('/search/movie', {
      query: title,
      year,
    });

    const response = await fetchWithTimeout(url, {}, 10000);

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.results && data.results.length > 0) {
      return {
        data: data.results[0],
        error: null,
      };
    }

    return {
      data: null,
      error: 'No movie found',
    };
  } catch (error: any) {
    logger.error('[TMDB] Search by title and year error:', error);
    return {
      data: null,
      error: error.message || 'Failed to search movie',
    };
  }
};

export const getTrendingMovies = async (
  timeWindow: 'day' | 'week' = 'week'
): Promise<{ data: { results: TMDBMovie[] } | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Fetching trending movies');

    const url = buildUrl(`/trending/movie/${timeWindow}`);

    const response = await fetchWithTimeout(url, {}, 10000);

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      data: {
        results: data.results || [],
      },
      error: null,
    };
  } catch (error: any) {
    logger.error('[TMDB] Get trending movies error:', error);
    return {
      data: null,
      error: error.message || 'Failed to fetch trending movies',
    };
  }
};

export interface SearchWithFilters {
  genres?: number[];
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  sortBy?: string;
}

export const searchMoviesWithFilters = async (
  query: string,
  filters?: SearchWithFilters,
  page: number = 1
): Promise<{ data: { results: TMDBMovie[]; total_pages: number; total_results: number } | null; error: string | null }> => {
  try {
    logger.debug('[TMDB] Searching movies with filters:', { query, filters });

    // If no query, use discover endpoint with filters
    if (!query || query.length < 3) {
      if (!filters || (filters.genres?.length === 0 && !filters.yearFrom && !filters.yearTo && !filters.minRating)) {
        return { data: { results: [], total_pages: 0, total_results: 0 }, error: null };
      }

      // Use discover endpoint
      const discoverParams: Record<string, any> = {
        page,
        sort_by: filters.sortBy || 'popularity.desc',
      };

      if (filters.genres && filters.genres.length > 0) {
        discoverParams.with_genres = filters.genres.join(',');
      }

      if (filters.yearFrom) {
        discoverParams['primary_release_date.gte'] = `${filters.yearFrom}-01-01`;
      }

      if (filters.yearTo) {
        discoverParams['primary_release_date.lte'] = `${filters.yearTo}-12-31`;
      }

      if (filters.minRating && filters.minRating > 0) {
        discoverParams['vote_average.gte'] = filters.minRating;
      }

      const url = buildUrl('/discover/movie', discoverParams);
      const response = await fetchWithTimeout(url, {}, 10000);

      if (!response.ok) {
        throw new Error(`TMDB API error: ${response.status}`);
      }

      const data = await response.json();

      return {
        data: {
          results: data.results || [],
          total_pages: data.total_pages || 0,
          total_results: data.total_results || 0,
        },
        error: null,
      };
    }

    // If there's a query, use search endpoint and filter results client-side
    const searchResult = await searchMovies(query, page);

    if (searchResult.error || !searchResult.data) {
      return searchResult;
    }

    let filteredResults = searchResult.data.results;

    // Apply filters client-side
    if (filters) {
      filteredResults = filteredResults.filter((movie) => {
        // Filter by genres
        if (filters.genres && filters.genres.length > 0) {
          const hasMatchingGenre = movie.genre_ids.some((genreId) =>
            filters.genres?.includes(genreId)
          );
          if (!hasMatchingGenre) return false;
        }

        // Filter by year range
        if (movie.release_date) {
          const releaseYear = parseInt(movie.release_date.split('-')[0]);

          if (filters.yearFrom && releaseYear < filters.yearFrom) {
            return false;
          }

          if (filters.yearTo && releaseYear > filters.yearTo) {
            return false;
          }
        }

        // Filter by minimum rating
        if (filters.minRating && filters.minRating > 0) {
          if (movie.vote_average < filters.minRating) {
            return false;
          }
        }

        return true;
      });

      // Apply sorting
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'vote_average.desc':
            filteredResults.sort((a, b) => b.vote_average - a.vote_average);
            break;
          case 'release_date.desc':
            filteredResults.sort((a, b) =>
              b.release_date.localeCompare(a.release_date)
            );
            break;
          case 'title.asc':
            filteredResults.sort((a, b) => a.title.localeCompare(b.title));
            break;
          case 'popularity.desc':
          default:
            // Already sorted by popularity from TMDB
            break;
        }
      }
    }

    return {
      data: {
        results: filteredResults,
        total_pages: searchResult.data.total_pages,
        total_results: filteredResults.length,
      },
      error: null,
    };
  } catch (error: any) {
    logger.error('[TMDB] Search with filters error:', error);
    return {
      data: null,
      error: error.message || 'Failed to search movies with filters',
    };
  }
};
