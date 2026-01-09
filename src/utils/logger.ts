/**
 * Logging utility that only logs in development
 *
 * In production builds, only errors are logged.
 * Debug and info logs are stripped out to prevent leaking sensitive information.
 */
export const logger = {
  /**
   * Log debug information (only in development)
   */
  debug: (...args: any[]) => {
    if (__DEV__) {
      console.log('[DEBUG]', ...args);
    }
  },

  /**
   * Log informational messages (only in development)
   */
  info: (...args: any[]) => {
    if (__DEV__) {
      console.info('[INFO]', ...args);
    }
  },

  /**
   * Log warnings (only in development)
   */
  warn: (...args: any[]) => {
    if (__DEV__) {
      console.warn('[WARN]', ...args);
    }
  },

  /**
   * Log errors (always logged, even in production)
   * In production, these should be sent to an error tracking service
   */
  error: (...args: any[]) => {
    console.error('[ERROR]', ...args);

    // In production, send to error tracking service
    // if (!__DEV__) {
    //   Sentry.captureException(args[0]);
    // }
  },
};
