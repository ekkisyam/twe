/**
 * Validates and sanitizes internal redirect paths to prevent open redirects.
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback: string,
): string {
  if (typeof raw !== 'string') return fallback;
  if (!raw.startsWith('/')) return fallback;
  if (raw.startsWith('//')) return fallback;
  if (/^\/\\/.test(raw)) return fallback;
  return raw;
}

/**
 * Resolves a safe post-authentication callback URL for the active locale.
 */
export function buildAuthCallbackUrl(
  redirectPath: string | null | undefined,
  locale: string,
): string {
  return sanitizeRedirectPath(redirectPath, `/${locale}`);
}
