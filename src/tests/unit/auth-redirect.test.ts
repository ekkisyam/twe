import { describe, expect, test } from 'bun:test';
import {
  buildAuthCallbackUrl,
  sanitizeRedirectPath,
} from '@/lib/auth-redirect';

describe('auth redirect sanitization', () => {
  test('allows safe relative internal paths', () => {
    expect(
      sanitizeRedirectPath('/id/practice/pw-first-test', '/id'),
    ).toBe('/id/practice/pw-first-test');
    expect(
      sanitizeRedirectPath('/en/learn/universal-mindset', '/en'),
    ).toBe('/en/learn/universal-mindset');
    expect(
      buildAuthCallbackUrl('/id/practice/pw-get-by-role', 'id'),
    ).toBe('/id/practice/pw-get-by-role');
  });

  test('rejects external, protocol-relative, backslash, and empty targets', () => {
    expect(sanitizeRedirectPath('https://evil.com', '/en')).toBe('/en');
    expect(sanitizeRedirectPath('http://evil.com/phish', '/id')).toBe('/id');
    expect(sanitizeRedirectPath('//evil.com', '/en')).toBe('/en');
    expect(sanitizeRedirectPath('/\\evil.com', '/id')).toBe('/id');
    expect(sanitizeRedirectPath('', '/en')).toBe('/en');
    expect(sanitizeRedirectPath(undefined, '/id')).toBe('/id');
    expect(sanitizeRedirectPath(null, '/en')).toBe('/en');
  });
});
