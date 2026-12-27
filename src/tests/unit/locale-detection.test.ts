import { describe, expect, test } from 'bun:test';
import {
  detectPreferredLocale,
  LOCALE_COOKIE_NAME,
} from '@/lib/locale-detection';

describe('locale detection', () => {
  test('prefers Indonesian when Accept-Language ranks id highest', () => {
    expect(detectPreferredLocale('id-ID,id;q=0.9,en;q=0.8')).toBe('id');
    expect(detectPreferredLocale('en;q=0.5,id-ID;q=0.9')).toBe('id');
  });

  test('prefers English when Accept-Language ranks en highest or header is missing', () => {
    expect(detectPreferredLocale('en-US,en;q=0.9,id;q=0.5')).toBe('en');
    expect(detectPreferredLocale(undefined)).toBe('en');
    expect(detectPreferredLocale('')).toBe('en');
    expect(detectPreferredLocale('fr-FR,ja;q=0.8')).toBe('en');
  });

  test('gives explicit twe-locale cookie precedence over Accept-Language', () => {
    expect(
      detectPreferredLocale(
        'id-ID,id;q=0.9',
        `twe-consent=granted; ${LOCALE_COOKIE_NAME}=en`,
      ),
    ).toBe('en');
    expect(
      detectPreferredLocale(
        'en-US,en;q=0.9',
        `${LOCALE_COOKIE_NAME}=id; foo=bar`,
      ),
    ).toBe('id');
  });

  test('ignores invalid cookie values and falls back to Accept-Language', () => {
    expect(
      detectPreferredLocale('id-ID,id;q=0.9', `${LOCALE_COOKIE_NAME}=jp`),
    ).toBe('id');
  });
});
