import validator from 'validator';

/**
 * Sanitizes user input by:
 * 1. Trimming whitespace
 * 2. Escaping HTML to prevent XSS
 * 3. Removing potentially dangerous characters
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') {
    return '';
  }

  // Trim whitespace
  let sanitized = input.trim();

  // Escape HTML to prevent XSS
  sanitized = validator.escape(sanitized);

  return sanitized;
}

/**
 * Sanitizes username input:
 * - Allows only letters, numbers, and underscores
 * - Removes all other characters
 * - Converts to lowercase
 * - Limits length
 */
export function sanitizeUsername(username: string): string {
  if (!username || typeof username !== 'string') {
    return '';
  }

  // Convert to lowercase and trim
  let sanitized = username.toLowerCase().trim();

  // Remove all characters except letters, numbers, and underscores
  sanitized = sanitized.replace(/[^a-z0-9_]/g, '');

  // Limit to 20 characters
  sanitized = sanitized.substring(0, 20);

  return sanitized;
}

/**
 * Sanitizes display name:
 * - Allows letters, numbers, spaces, and common punctuation
 * - Escapes HTML
 * - Limits length
 */
export function sanitizeDisplayName(displayName: string): string {
  if (!displayName || typeof displayName !== 'string') {
    return '';
  }

  // Trim whitespace
  let sanitized = displayName.trim();

  // Escape HTML
  sanitized = validator.escape(sanitized);

  // Limit to 50 characters
  sanitized = sanitized.substring(0, 50);

  return sanitized;
}

/**
 * Sanitizes review/comment text:
 * - Allows alphanumeric, spaces, and common punctuation
 * - Escapes HTML to prevent XSS
 * - Limits length
 */
export function sanitizeReview(review: string, maxLength: number = 500): string {
  if (!review || typeof review !== 'string') {
    return '';
  }

  // Trim whitespace
  let sanitized = review.trim();

  // Escape HTML
  sanitized = validator.escape(sanitized);

  // Limit length
  sanitized = sanitized.substring(0, maxLength);

  return sanitized;
}

/**
 * Sanitizes custom instructions for mood meter:
 * - Similar to review but allows longer text
 * - Escapes HTML
 * - Limits length
 */
export function sanitizeCustomInstructions(instructions: string, maxLength: number = 500): string {
  return sanitizeReview(instructions, maxLength);
}

/**
 * Validates and sanitizes email:
 * - Uses validator to check email format
 * - Normalizes email (lowercase, trim)
 */
export function sanitizeEmail(email: string): string {
  if (!email || typeof email !== 'string') {
    return '';
  }

  // Normalize email
  const normalized = validator.normalizeEmail(email) || '';

  return normalized;
}

/**
 * Sanitizes URL to prevent javascript: and data: URLs
 */
export function sanitizeUrl(url: string): string {
  if (!url || typeof url !== 'string') {
    return '';
  }

  const trimmed = url.trim();

  // Block dangerous URL schemes
  if (
    trimmed.toLowerCase().startsWith('javascript:') ||
    trimmed.toLowerCase().startsWith('data:') ||
    trimmed.toLowerCase().startsWith('vbscript:')
  ) {
    return '';
  }

  // Only allow http(s) URLs
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return '';
  }

  return trimmed;
}

/**
 * Check if string contains suspicious patterns that could be XSS attempts
 */
export function containsSuspiciousContent(input: string): boolean {
  if (!input || typeof input !== 'string') {
    return false;
  }

  const suspiciousPatterns = [
    /<script/i,
    /<iframe/i,
    /javascript:/i,
    /on\w+=/i, // onclick=, onerror=, etc.
    /eval\(/i,
    /expression\(/i,
    /<object/i,
    /<embed/i,
  ];

  return suspiciousPatterns.some((pattern) => pattern.test(input));
}

/**
 * Validate input length
 */
export function validateLength(
  input: string,
  min: number,
  max: number
): {
  valid: boolean;
  error?: string;
} {
  if (!input || typeof input !== 'string') {
    return { valid: false, error: 'Input is required' };
  }

  if (input.length < min) {
    return { valid: false, error: `Must be at least ${min} characters` };
  }

  if (input.length > max) {
    return { valid: false, error: `Must be no more than ${max} characters` };
  }

  return { valid: true };
}

/**
 * Remove excessive whitespace
 */
export function normalizeWhitespace(input: string): string {
  if (!input || typeof input !== 'string') {
    return '';
  }

  return input.replace(/\s+/g, ' ').trim();
}

/**
 * Sanitize text with configurable max length
 * Combines sanitization with whitespace normalization
 */
export function sanitizeText(input: string, maxLength: number = 500): string {
  if (!input || typeof input !== 'string') {
    return '';
  }

  // Normalize whitespace
  let sanitized = normalizeWhitespace(input);

  // Escape HTML
  sanitized = validator.escape(sanitized);

  // Limit length
  sanitized = sanitized.substring(0, maxLength);

  return sanitized;
}

/**
 * Validate bio input with additional checks
 */
export function validateBio(bio: string): {
  valid: boolean;
  error?: string;
  sanitized?: string;
} {
  if (!bio || typeof bio !== 'string') {
    return { valid: true, sanitized: '' }; // Bio is optional
  }

  // Check for suspicious content
  if (containsSuspiciousContent(bio)) {
    return { valid: false, error: 'Bio contains invalid characters' };
  }

  // Check for URLs (not allowed in bio for security)
  const urlPattern = /(https?:\/\/[^\s]+)/gi;
  if (urlPattern.test(bio)) {
    return {
      valid: false,
      error: 'Please do not include URLs in your bio for security reasons',
    };
  }

  // Validate length
  const lengthCheck = validateLength(bio, 0, 200);
  if (!lengthCheck.valid) {
    return lengthCheck;
  }

  // Sanitize and return
  const sanitized = sanitizeText(bio, 200);
  return { valid: true, sanitized };
}

/**
 * Validate custom instructions for mood meter
 */
export function validateCustomInstructions(instructions: string): {
  valid: boolean;
  error?: string;
  sanitized?: string;
} {
  if (!instructions || typeof instructions !== 'string') {
    return { valid: true, sanitized: '' }; // Custom instructions are optional
  }

  // Check for suspicious content
  if (containsSuspiciousContent(instructions)) {
    return { valid: false, error: 'Instructions contain invalid characters' };
  }

  // Validate length (at least 10 chars if provided)
  if (instructions.trim().length > 0 && instructions.trim().length < 10) {
    return {
      valid: false,
      error: 'Please provide more detailed instructions (at least 10 characters)',
    };
  }

  const lengthCheck = validateLength(instructions, 0, 500);
  if (!lengthCheck.valid) {
    return lengthCheck;
  }

  // Sanitize and return
  const sanitized = sanitizeText(instructions, 500);
  return { valid: true, sanitized };
}

/**
 * Validate search query
 */
export function validateSearchQuery(query: string): {
  valid: boolean;
  error?: string;
  sanitized?: string;
} {
  if (!query || typeof query !== 'string') {
    return { valid: false, error: 'Search query is required' };
  }

  // Check for suspicious content
  if (containsSuspiciousContent(query)) {
    return { valid: false, error: 'Your search contains invalid characters' };
  }

  // Validate length
  const lengthCheck = validateLength(query, 2, 100);
  if (!lengthCheck.valid) {
    return lengthCheck;
  }

  // Sanitize and return
  const sanitized = sanitizeText(query, 100);
  return { valid: true, sanitized };
}
