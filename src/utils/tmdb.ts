/**
 * Utility functions for TMDB API
 */

const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

export type TMDBImageSize =
  | 'w92'
  | 'w154'
  | 'w185'
  | 'w342'
  | 'w500'
  | 'w780'
  | 'original';

export type TMDBBackdropSize =
  | 'w300'
  | 'w780'
  | 'w1280'
  | 'original';

/**
 * Generates a full TMDB image URL from a poster path
 * @param path - The poster/backdrop path from TMDB (e.g., "/abc123.jpg")
 * @param size - The desired image size
 * @returns Full image URL
 */
export function getTMDBImageUrl(
  path: string | null | undefined,
  size: TMDBImageSize | TMDBBackdropSize = 'w500'
): string {
  if (!path) {
    return '';
  }

  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  return `${TMDB_IMAGE_BASE_URL}/${size}${cleanPath}`;
}

/**
 * Generates a poster URL with the specified size
 */
export function getPosterUrl(
  posterPath: string | null | undefined,
  size: TMDBImageSize = 'w500'
): string {
  return getTMDBImageUrl(posterPath, size);
}

/**
 * Generates a backdrop URL with the specified size
 */
export function getBackdropUrl(
  backdropPath: string | null | undefined,
  size: TMDBBackdropSize = 'w1280'
): string {
  return getTMDBImageUrl(backdropPath, size);
}

/**
 * Extracts the year from a TMDB release date string
 */
export function getYearFromDate(dateString: string | null | undefined): string {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    const year = date.getFullYear();
    // Check if year is valid (not NaN)
    if (isNaN(year)) {
      return '';
    }
    return year.toString();
  } catch {
    return '';
  }
}

/**
 * Formats runtime in minutes to hours and minutes (e.g., "2h 15m")
 */
export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return '';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return `${mins}m`;
  }

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}m`;
}
