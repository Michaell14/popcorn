import { useQuery } from '@tanstack/react-query';
import {
  getMovieDetails,
  discoverMovies,
  getGenres,
  getTrendingMovies,
  searchMoviesWithFilters,
  SearchWithFilters,
} from '../services/tmdb';
import { DiscoverFilters } from '../types/movie';

export const useMovieSearch = (query: string, filters?: SearchWithFilters) => {
  const hasActiveFilters = filters && (
    (filters.genres && filters.genres.length > 0) ||
    !!filters.yearFrom ||
    !!filters.yearTo ||
    (filters.minRating && filters.minRating > 0)
  );

  return useQuery({
    queryKey: ['movies', 'search', query, filters],
    queryFn: async () => {
      const { data, error } = await searchMoviesWithFilters(query, filters);
      if (error) throw new Error(error);
      return data || { results: [], total_pages: 0, total_results: 0 };
    },
    enabled: query.length > 2 || !!hasActiveFilters,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useMovieDetails = (movieId: number) => {
  return useQuery({
    queryKey: ['movies', 'details', movieId],
    queryFn: async () => {
      const { data, error } = await getMovieDetails(movieId);
      if (error) throw new Error(error);
      return data;
    },
    enabled: !!movieId,
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
};

export const useDiscoverMovies = (filters: DiscoverFilters = {}) => {
  return useQuery({
    queryKey: ['movies', 'discover', filters],
    queryFn: async () => {
      const { data, error } = await discoverMovies(filters);
      if (error) throw new Error(error);
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useGenres = () => {
  return useQuery({
    queryKey: ['movies', 'genres'],
    queryFn: async () => {
      const { data, error } = await getGenres();
      if (error) throw new Error(error);
      return data;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours - genres don't change often
  });
};

export const useTrendingMovies = (timeWindow: 'day' | 'week' = 'week') => {
  return useQuery({
    queryKey: ['movies', 'trending', timeWindow],
    queryFn: async () => {
      const { data, error } = await getTrendingMovies(timeWindow);
      if (error) throw new Error(error);
      return data?.results || [];
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};
