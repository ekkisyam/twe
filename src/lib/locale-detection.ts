import { fallbackLng, isValidLocale, type Locale } from '@/lib/i18n/settings';

export const LOCALE_COOKIE_NAME = 'twe-locale';

/**
 * Reads an explicit user-selected locale from a cookie header string.
 */
export function parseLocaleCookie(
  cookieHeader: string | null | undefined,
): Locale | null {
  if (!cookieHeader) return null;

  const entry = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE_NAME}=`));

  if (!entry) return null;
  const value = entry.slice(LOCALE_COOKIE_NAME.length + 1).trim();
  return isValidLocale(value) ? value : null;
}

interface LanguagePreference {
  tag: string;
  quality: number;
  index: number;
}

/**
 * Detects the best supported locale from explicit cookie preference first,
 * then HTTP Accept-Language / navigator.languages priority order.
 */
export function detectPreferredLocale(
  acceptLanguage: string | null | undefined,
  cookieHeader?: string | null,
): Locale {
  const cookieLocale = parseLocaleCookie(cookieHeader);
  if (cookieLocale) return cookieLocale;

  if (!acceptLanguage || !acceptLanguage.trim()) return fallbackLng;

  const preferences: LanguagePreference[] = acceptLanguage
    .split(',')
    .map((rawPart, index) => {
      const [rawTag, ...params] = rawPart.trim().split(';');
      const tag = (rawTag ?? '').trim().toLowerCase();
      let quality = 1;

      for (const param of params) {
        const trimmed = param.trim().toLowerCase();
        if (trimmed.startsWith('q=')) {
          const parsed = Number.parseFloat(trimmed.slice(2));
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
            quality = parsed;
          } else {
            quality = 0;
          }
        }
      }

      return { tag, quality, index };
    })
    .filter((item) => item.tag.length > 0 && item.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const preference of preferences) {
    if (isValidLocale(preference.tag)) {
      return preference.tag;
    }

    const primarySubtag = preference.tag.split('-')[0];
    if (primarySubtag && isValidLocale(primarySubtag)) {
      return primarySubtag;
    }
  }

  return fallbackLng;
}
