import {
  getTMDBImageUrl,
  getPosterUrl,
  getBackdropUrl,
  getYearFromDate,
  formatRuntime,
} from '../tmdb';

describe('getTMDBImageUrl', () => {
  it('should generate correct image URL with path and size', () => {
    const url = getTMDBImageUrl('/abc123.jpg', 'w500');
    expect(url).toBe('https://image.tmdb.org/t/p/w500/abc123.jpg');
  });

  it('should handle path without leading slash', () => {
    const url = getTMDBImageUrl('abc123.jpg', 'w500');
    expect(url).toBe('https://image.tmdb.org/t/p/w500/abc123.jpg');
  });

  it('should return empty string for null path', () => {
    const url = getTMDBImageUrl(null, 'w500');
    expect(url).toBe('');
  });

  it('should return empty string for undefined path', () => {
    const url = getTMDBImageUrl(undefined, 'w500');
    expect(url).toBe('');
  });

  it('should use default size w500 when not specified', () => {
    const url = getTMDBImageUrl('/abc123.jpg');
    expect(url).toBe('https://image.tmdb.org/t/p/w500/abc123.jpg');
  });

  it('should work with different sizes', () => {
    const url = getTMDBImageUrl('/abc123.jpg', 'original');
    expect(url).toBe('https://image.tmdb.org/t/p/original/abc123.jpg');
  });
});

describe('getPosterUrl', () => {
  it('should generate poster URL', () => {
    const url = getPosterUrl('/poster.jpg', 'w342');
    expect(url).toBe('https://image.tmdb.org/t/p/w342/poster.jpg');
  });

  it('should use default w500 size', () => {
    const url = getPosterUrl('/poster.jpg');
    expect(url).toBe('https://image.tmdb.org/t/p/w500/poster.jpg');
  });
});

describe('getBackdropUrl', () => {
  it('should generate backdrop URL', () => {
    const url = getBackdropUrl('/backdrop.jpg', 'w780');
    expect(url).toBe('https://image.tmdb.org/t/p/w780/backdrop.jpg');
  });

  it('should use default w1280 size', () => {
    const url = getBackdropUrl('/backdrop.jpg');
    expect(url).toBe('https://image.tmdb.org/t/p/w1280/backdrop.jpg');
  });
});

describe('getYearFromDate', () => {
  it('should extract year from ISO date string', () => {
    expect(getYearFromDate('2024-01-15')).toBe('2024');
  });

  it('should extract year from full datetime string', () => {
    expect(getYearFromDate('2024-12-25T00:00:00Z')).toBe('2024');
  });

  it('should return empty string for null', () => {
    expect(getYearFromDate(null)).toBe('');
  });

  it('should return empty string for undefined', () => {
    expect(getYearFromDate(undefined)).toBe('');
  });

  it('should return empty string for invalid date', () => {
    expect(getYearFromDate('invalid-date')).toBe('');
  });
});

describe('formatRuntime (tmdb)', () => {
  it('should format 90 minutes as "1h 30m"', () => {
    expect(formatRuntime(90)).toBe('1h 30m');
  });

  it('should format 45 minutes as "45m"', () => {
    expect(formatRuntime(45)).toBe('45m');
  });

  it('should format 120 minutes as "2h"', () => {
    expect(formatRuntime(120)).toBe('2h');
  });

  it('should handle 0 minutes', () => {
    expect(formatRuntime(0)).toBe('');
  });

  it('should handle null', () => {
    expect(formatRuntime(null)).toBe('');
  });

  it('should handle undefined', () => {
    expect(formatRuntime(undefined)).toBe('');
  });

  it('should format 150 minutes as "2h 30m"', () => {
    expect(formatRuntime(150)).toBe('2h 30m');
  });

  it('should format only hours when no minutes remainder', () => {
    expect(formatRuntime(180)).toBe('3h');
  });

  it('should format only minutes when less than 60', () => {
    expect(formatRuntime(30)).toBe('30m');
  });
});
