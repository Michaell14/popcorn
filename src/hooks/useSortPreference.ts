import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SortOption, getDefaultSort } from '@/utils/sorting';
import { logger } from '@/utils/logger';

const STORAGE_KEY = 'user_sort_preferences';

interface SortPreferences {
  watched: SortOption;
  bookmarked: SortOption;
  avoided: SortOption;
}

/**
 * Hook to manage sort preferences for different list types
 * Persists user's sort choice in AsyncStorage
 */
export function useSortPreference(
  listType: 'watched' | 'bookmarked' | 'avoided'
) {
  const [sortBy, setSortBy] = useState<SortOption>(getDefaultSort(listType));
  const [loading, setLoading] = useState(true);

  // Load saved preference on mount or when listType changes
  useEffect(() => {
    loadPreference();
  }, [listType]);

  const loadPreference = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const preferences: SortPreferences = JSON.parse(saved);
        const savedSort = preferences[listType];
        if (savedSort) {
          setSortBy(savedSort);
          logger.debug(`[SortPreference] Loaded ${listType} sort:`, savedSort);
        }
      }
    } catch (error) {
      logger.error('[SortPreference] Failed to load preference:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSort = async (newSort: SortOption) => {
    setSortBy(newSort);
    logger.debug(`[SortPreference] Updating ${listType} sort to:`, newSort);

    try {
      // Load existing preferences
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const preferences: SortPreferences = saved
        ? JSON.parse(saved)
        : {
            watched: 'recently_watched',
            bookmarked: 'recently_added',
            avoided: 'recently_avoided',
          };

      // Update for current list type
      preferences[listType] = newSort;

      // Save back to storage
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
      logger.debug('[SortPreference] Saved preferences:', preferences);
    } catch (error) {
      logger.error('[SortPreference] Failed to save preference:', error);
    }
  };

  return {
    sortBy,
    setSortBy: updateSort,
    loading,
  };
}
