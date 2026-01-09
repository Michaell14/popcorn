import { supabase } from './supabase';
import { logger } from '../utils/logger';

export type SearchType = 'movies' | 'users';

export interface SearchHistoryItem {
  id: string;
  user_id: string;
  query: string;
  search_type: SearchType;
  created_at: string;
}

/**
 * Get recent search queries for the current user
 * @param userId - User ID
 * @param searchType - Type of search ('movies' or 'users')
 * @param limit - Maximum number of results (default: 10)
 * @returns Array of recent searches ordered by date
 */
export async function getRecentSearches(userId: string, searchType: SearchType, limit: number = 10) {
  try {
    const { data, error } = await supabase
      .from('search_history')
      .select('*')
      .eq('user_id', userId)
      .eq('search_type', searchType)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return { searches: data as SearchHistoryItem[] || [], error: null };
  } catch (error: any) {
    logger.error('[SearchHistory] Failed to fetch recent searches:', error);
    return { searches: [], error: error.message };
  }
}

/**
 * Add a search query to history (upserts to update timestamp if already exists)
 * @param userId - User ID
 * @param query - Search query
 * @param searchType - Type of search ('movies' or 'users')
 * @returns Success status
 */
export async function addSearchToHistory(userId: string, query: string, searchType: SearchType) {
  try {
    // Trim and validate query
    const cleanQuery = query.trim();
    if (!cleanQuery || cleanQuery.length === 0) {
      return { success: false, error: 'Query cannot be empty' };
    }

    // Use upsert to update created_at if query already exists
    const { error } = await supabase
      .from('search_history')
      .upsert(
        {
          user_id: userId,
          query: cleanQuery,
          search_type: searchType,
          created_at: new Date().toISOString(),
        },
        {
          onConflict: 'user_id,query,search_type',
          ignoreDuplicates: false, // Update existing row
        }
      );

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[SearchHistory] Failed to add search:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Remove a specific search from history
 * @param userId - User ID
 * @param searchId - Search history item ID
 * @returns Success status
 */
export async function removeSearchFromHistory(userId: string, searchId: string) {
  try {
    const { error } = await supabase
      .from('search_history')
      .delete()
      .eq('id', searchId)
      .eq('user_id', userId); // Ensure user owns this search

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[SearchHistory] Failed to remove search:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Clear all search history for the current user
 * @param userId - User ID
 * @param searchType - Type of search ('movies' or 'users')
 * @returns Success status
 */
export async function clearSearchHistory(userId: string, searchType: SearchType) {
  try {
    const { error } = await supabase
      .from('search_history')
      .delete()
      .eq('user_id', userId)
      .eq('search_type', searchType);

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[SearchHistory] Failed to clear history:', error);
    return { success: false, error: error.message };
  }
}
