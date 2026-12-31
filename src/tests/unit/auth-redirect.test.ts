import { describe, expect, test } from 'bun:test';
import {
  buildAuthCallbackUrl,
  buildLoginRedirectParam,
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

  test('builds login redirect params while omitting home and auth pages', () => {
    expect(
      buildLoginRedirectParam(
        '/id/practice',
        '?mode=drills&track=selectors',
        'id',
      ),
    ).toBe('/id/practice?mode=drills&track=selectors');
    expect(
      buildLoginRedirectParam('/en/learn/dom-tree-hierarchy', '', 'en'),
    ).toBe('/en/learn/dom-tree-hierarchy');
    expect(buildLoginRedirectParam('/', '', 'en')).toBeUndefined();
    expect(buildLoginRedirectParam('/en', '', 'en')).toBeUndefined();
    expect(buildLoginRedirectParam('/id/', '', 'id')).toBeUndefined();
    expect(buildLoginRedirectParam('/en/login', '', 'en')).toBeUndefined();
    expect(buildLoginRedirectParam('/id/register', '', 'id')).toBeUndefined();
    expect(
      buildLoginRedirectParam('//evil.com/path', '', 'en'),
    ).toBeUndefined();
  });
});
