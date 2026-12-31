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

const AUTH_ROUTE_SEGMENTS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

/**
 * Builds a sanitized `?redirect=` value from the current location, omitting
 * home and authentication routes so sign-in always returns somewhere useful.
 */
export function buildLoginRedirectParam(
  pathname: string,
  searchStr: string | undefined,
  locale: string,
): string | undefined {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  if (normalizedPath === '/' || normalizedPath === `/${locale}`) {
    return undefined;
  }
  if (
    AUTH_ROUTE_SEGMENTS.some(
      (seg) => normalizedPath.endsWith(seg) || normalizedPath.includes(`${seg}/`),
    )
  ) {
    return undefined;
  }
  const raw = `${pathname}${searchStr || ''}`;
  const safe = sanitizeRedirectPath(raw, '');
  return safe || undefined;
}
