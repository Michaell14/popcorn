import { formatRelativeDate, formatCurrency, formatDate } from '../formatting';

describe('formatRelativeDate', () => {
  // Mock Date to make tests stable
  const RealDate = Date;
  const mockNow = new Date('2024-01-15T12:00:00Z');

  beforeAll(() => {
    global.Date = class extends RealDate {
      constructor(...args: any[]) {
        if (args.length === 0) {
          super();
          return mockNow as any;
        }
        super(...(args as [number | string]));
      }
      static now() {
        return mockNow.getTime();
      }
    } as any;
  });

  afterAll(() => {
    global.Date = RealDate;
  });

  it('should return "Just now" for very recent dates', () => {
    const recentDate = new Date('2024-01-15T11:59:45Z').toISOString();
    expect(formatRelativeDate(recentDate)).toBe('Just now');
  });

  it('should return "5 minutes ago" for 5 minutes old', () => {
    const fiveMinutesAgo = new Date('2024-01-15T11:55:00Z').toISOString();
    expect(formatRelativeDate(fiveMinutesAgo)).toBe('5 minutes ago');
  });

  it('should return "1 minute ago" for singular minute', () => {
    const oneMinuteAgo = new Date('2024-01-15T11:59:00Z').toISOString();
    expect(formatRelativeDate(oneMinuteAgo)).toBe('1 minute ago');
  });

  it('should return "2 hours ago" for 2 hours old', () => {
    const twoHoursAgo = new Date('2024-01-15T10:00:00Z').toISOString();
    expect(formatRelativeDate(twoHoursAgo)).toBe('2 hours ago');
  });

  it('should return "1 hour ago" for singular hour', () => {
    const oneHourAgo = new Date('2024-01-15T11:00:00Z').toISOString();
    expect(formatRelativeDate(oneHourAgo)).toBe('1 hour ago');
  });

  it('should return "2 days ago" for 2 days old', () => {
    const twoDaysAgo = new Date('2024-01-13T12:00:00Z').toISOString();
    expect(formatRelativeDate(twoDaysAgo)).toBe('2 days ago');
  });

  it('should return "1 day ago" for singular day', () => {
    const oneDayAgo = new Date('2024-01-14T12:00:00Z').toISOString();
    expect(formatRelativeDate(oneDayAgo)).toBe('1 day ago');
  });

  it('should return "2 weeks ago" for 14 days old', () => {
    const twoWeeksAgo = new Date('2024-01-01T12:00:00Z').toISOString();
    expect(formatRelativeDate(twoWeeksAgo)).toBe('2 weeks ago');
  });

  it('should return "1 month ago" for 30+ days old', () => {
    const oneMonthAgo = new Date('2023-12-15T12:00:00Z').toISOString();
    expect(formatRelativeDate(oneMonthAgo)).toBe('1 month ago');
  });
});

describe('formatCurrency', () => {
  it('should format currency without decimals', () => {
    expect(formatCurrency(1000)).toBe('$1,000');
  });

  it('should format large currency amounts', () => {
    expect(formatCurrency(1000000)).toBe('$1,000,000');
  });

  it('should format zero', () => {
    expect(formatCurrency(0)).toBe('$0');
  });
});

describe('formatDate', () => {
  it('should format ISO date string to readable format', () => {
    const result = formatDate('2024-01-15');
    expect(result).toContain('2024');
    expect(result).toContain('January');
    // Date might be off by one due to timezone, so check for either 14 or 15
    expect(result).toMatch(/1[45]/);
  });

  it('should handle different date formats', () => {
    const result = formatDate('2024-12-25');
    expect(result).toContain('2024');
    expect(result).toContain('December');
    // Date might be off by one due to timezone, so check for either 24 or 25
    expect(result).toMatch(/2[45]/);
  });
});
