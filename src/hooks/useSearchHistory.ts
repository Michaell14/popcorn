import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import {
  getRecentSearches,
  addSearchToHistory,
  removeSearchFromHistory,
  clearSearchHistory,
  SearchType,
} from '../services/searchHistory';
import { logger } from '../utils/logger';

/**
 * Hook to fetch recent search history
 * @param searchType - Type of search ('movies' or 'users')
 * @param limit - Number of recent searches to fetch
 */
export function useSearchHistory(searchType: SearchType, limit: number = 10) {
  const { userProfile } = useAuth();
  const userId = userProfile?.id;

  return useQuery({
    queryKey: ['search-history', userId, searchType, limit],
    queryFn: async () => {
      if (!userId) return [];
      const result = await getRecentSearches(userId, searchType, limit);
      if (result.error) {
        throw new Error(result.error);
      }
      return result.searches;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to add search to history
 */
export function useAddSearchToHistory() {
  const queryClient = useQueryClient();
  const { userProfile } = useAuth();
  const userId = userProfile?.id || '';

  return useMutation({
    mutationFn: async ({ query, searchType }: { query: string; searchType: SearchType }) => {
      if (!userId) {
        throw new Error('User not authenticated');
      }
      return await addSearchToHistory(userId, query, searchType);
    },
    onSuccess: () => {
      // Invalidate search history to refetch
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
    onError: (error: any) => {
      logger.error('[useAddSearchToHistory] Failed:', error);
    },
  });
}

/**
 * Hook to remove search from history
 */
export function useRemoveSearchFromHistory() {
  const queryClient = useQueryClient();
  const { userProfile } = useAuth();
  const userId = userProfile?.id || '';

  return useMutation({
    mutationFn: async (searchId: string) => {
      if (!userId) {
        throw new Error('User not authenticated');
      }
      return await removeSearchFromHistory(userId, searchId);
    },
    onMutate: async (searchId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['search-history'] });

      // Get all matching queries
      const queryCache = queryClient.getQueryCache();
      const searchHistoryQueries = queryCache.findAll({ queryKey: ['search-history'] });
      const previousData: any[] = [];

      // Optimistically remove the search from all cached queries
      searchHistoryQueries.forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          previousData.push({ queryKey, data: oldData });

          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old || !Array.isArray(old)) return old;
            return old.filter((item: any) => item.id !== searchId);
          });
        }
      });

      return { previousData };
    },
    onError: (_err, _searchId, context) => {
      // Revert on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
  });
}

/**
 * Hook to clear all search history
 */
export function useClearSearchHistory() {
  const queryClient = useQueryClient();
  const { userProfile } = useAuth();
  const userId = userProfile?.id || '';

  return useMutation({
    mutationFn: async (searchType: SearchType) => {
      if (!userId) {
        throw new Error('User not authenticated');
      }
      return await clearSearchHistory(userId, searchType);
    },
    onMutate: async (searchType) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['search-history'] });

      // Get all matching queries for this search type
      const queryCache = queryClient.getQueryCache();
      const searchHistoryQueries = queryCache.findAll({
        queryKey: ['search-history', userId, searchType]
      });
      const previousData: any[] = [];

      // Optimistically clear searches for this type
      searchHistoryQueries.forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          previousData.push({ queryKey, data: oldData });
          queryClient.setQueryData(queryKey, []);
        }
      });

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      // Revert on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
  });
}
