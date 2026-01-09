/**
 * Consistent spacing constants used throughout the app
 * Following an 8px grid system
 */

export const SPACING = {
  // Screen-level spacing
  screenHorizontal: 16,    // Padding from screen edges (2 * 8px)
  screenVertical: 16,      // Vertical screen padding

  // Card spacing
  cardMargin: 12,          // Space between cards (1.5 * 8px)
  cardPadding: 16,         // Internal card padding (2 * 8px)
  cardRadius: 12,          // Card border radius

  // List items
  listItemPadding: 16,     // List item internal padding
  listItemGap: 12,         // Gap between list items

  // Sections
  sectionGap: 24,          // Gap between major sections (3 * 8px)
  sectionHeaderGap: 12,    // Gap between section header and content

  // Components
  componentGap: 8,         // Small gap between related components
  componentGapLarge: 16,   // Larger gap between components

  // Poster dimensions (maintaining 2:3 aspect ratio)
  posterWidth: 56,         // 7 * 8px
  posterHeight: 84,        // Maintains 2:3 ratio
} as const;

export type SpacingKey = keyof typeof SPACING;
