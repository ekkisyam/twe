import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import type { Locale } from '@/lib/i18n/settings';
import { detectPreferredLocale } from '@/lib/locale-detection';

export const getPreferredLocale = createServerFn({ method: 'GET' }).handler(
  (): Locale =>
    detectPreferredLocale(
      getRequestHeader('accept-language'),
      getRequestHeader('cookie'),
    ),
);
