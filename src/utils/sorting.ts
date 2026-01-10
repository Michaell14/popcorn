import { UserMovie } from '../types';

export type SortOption =
  | 'recently_added'
  | 'recently_watched'
  | 'recently_avoided'
  | 'title_asc'
  | 'title_desc'
  | 'rating_desc'
  | 'rating_asc'
  | 'year_newest'
  | 'year_oldest'
  | 'popularity_desc';

export interface SortConfig {
  value: SortOption;
  label: string;
  icon: string;
}

/**
 * Get available sort options for each list type
 */
export function getSortOptions(
  listType: 'watched' | 'bookmarked' | 'avoided'
): SortConfig[] {
  const commonOptions: SortConfig[] = [
    { value: 'title_asc', label: 'Title (A-Z)', icon: 'text-outline' },
    { value: 'title_desc', label: 'Title (Z-A)', icon: 'text-outline' },
    {
      value: 'year_newest',
      label: 'Release Year (Newest)',
      icon: 'calendar-outline',
    },
    {
      value: 'year_oldest',
      label: 'Release Year (Oldest)',
      icon: 'calendar-outline',
    },
  ];

  switch (listType) {
    case 'watched':
      return [
        {
          value: 'recently_watched',
          label: 'Recently Added',
          icon: 'time-outline',
        },
        ...commonOptions,
        {
          value: 'rating_desc',
          label: 'Your Rating (High to Low)',
          icon: 'star-outline',
        },
        {
          value: 'rating_asc',
          label: 'Your Rating (Low to High)',
          icon: 'star-outline',
        },
      ];

    case 'bookmarked':
      return [
        {
          value: 'recently_added',
          label: 'Recently Added',
          icon: 'time-outline',
        },
        ...commonOptions,
        {
          value: 'popularity_desc',
          label: 'Popularity',
          icon: 'trending-up-outline',
        },
      ];

    case 'avoided':
      return [
        {
          value: 'recently_avoided',
          label: 'Recently Added',
          icon: 'time-outline',
        },
        ...commonOptions,
      ];
  }
}

/**
 * Get default sort option for each list type
 */
export function getDefaultSort(
  listType: 'watched' | 'bookmarked' | 'avoided'
): SortOption {
  switch (listType) {
    case 'watched':
      return 'recently_watched';
    case 'bookmarked':
      return 'recently_added';
    case 'avoided':
      return 'recently_avoided';
  }
}

/**
 * Sort movies array based on the selected sort option
 * Returns a new sorted array without mutating the original
 */
export function sortMovies(
  movies: UserMovie[],
  sortBy: SortOption
): UserMovie[] {
  // Create a shallow copy to avoid mutating the original array
  const sorted = [...movies];

  switch (sortBy) {
    case 'recently_added':
    case 'recently_avoided':
      // Sort by created_at (most recent first)
      return sorted.sort((a, b) => {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();
        return dateB - dateA; // Most recent first
      });

    case 'recently_watched':
      // Sort by watched_date if available, otherwise created_at
      return sorted.sort((a, b) => {
        const dateA = new Date(a.watched_date || a.created_at).getTime();
        const dateB = new Date(b.watched_date || b.created_at).getTime();
        return dateB - dateA; // Most recent first
      });

    case 'title_asc':
      // Sort alphabetically A-Z
      return sorted.sort((a, b) => {
        const titleA = a.movies?.title || '';
        const titleB = b.movies?.title || '';
        return titleA.localeCompare(titleB);
      });

    case 'title_desc':
      // Sort alphabetically Z-A
      return sorted.sort((a, b) => {
        const titleA = a.movies?.title || '';
        const titleB = b.movies?.title || '';
        return titleB.localeCompare(titleA);
      });

    case 'rating_desc':
      // Sort by user rating (high to low)
      // Movies without ratings go to the bottom
      return sorted.sort((a, b) => {
        const ratingA = a.rating ?? -1;
        const ratingB = b.rating ?? -1;
        return ratingB - ratingA;
      });

    case 'rating_asc':
      // Sort by user rating (low to high)
      // Movies without ratings go to the bottom
      return sorted.sort((a, b) => {
        const ratingA = a.rating ?? Infinity;
        const ratingB = b.rating ?? Infinity;
        return ratingA - ratingB;
      });

    case 'year_newest':
      // Sort by release year (newest first)
      // Movies without release dates go to the bottom
      return sorted.sort((a, b) => {
        const yearA = parseInt(
          a.movies?.release_date?.split('-')[0] || '0'
        );
        const yearB = parseInt(
          b.movies?.release_date?.split('-')[0] || '0'
        );
        return yearB - yearA;
      });

    case 'year_oldest':
      // Sort by release year (oldest first)
      // Movies without release dates go to the bottom
      return sorted.sort((a, b) => {
        const yearA = parseInt(
          a.movies?.release_date?.split('-')[0] || '9999'
        );
        const yearB = parseInt(
          b.movies?.release_date?.split('-')[0] || '9999'
        );
        return yearA - yearB;
      });

    case 'popularity_desc':
      // Sort by TMDB rating/popularity (high to low)
      return sorted.sort((a, b) => {
        const popA = a.movies?.rating || 0;
        const popB = b.movies?.rating || 0;
        return popB - popA;
      });

    default:
      return sorted;
  }
}
