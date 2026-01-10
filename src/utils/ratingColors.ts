/**
 * Get colors based on rating value
 * Uses the same color system as RatingBadge component
 * All colors use Tailwind 300-level for consistent pastel aesthetic
 */
export const getRatingColors = (rating: number) => {
  if (rating >= 8) {
    // Green for great ratings (8-10)
    return {
      background: '#86efac', // green-300
      text: '#1a1a1a',
    };
  } else if (rating >= 5) {
    // Yellow for okay ratings (5-7)
    return {
      background: '#fcd34d', // yellow-300
      text: '#1a1a1a',
    };
  } else {
    // Red for poor ratings (1-4)
    return {
      background: '#fca5a5', // red-300
      text: '#1a1a1a',
    };
  }
};

// Color constants for reuse
export const RATING_COLORS = {
  POOR: '#fca5a5',    // red-300
  OKAY: '#fcd34d',    // yellow-300
  GREAT: '#86efac',   // green-300
  TEXT: '#1a1a1a',    // black text for all
};
