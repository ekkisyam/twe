import { createFileRoute, redirect } from '@tanstack/react-router';
import { detectPreferredLocale } from '@/lib/locale-detection';
import { getPreferredLocale } from '@/server/locale.fn';

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const preferredLocale =
      typeof document !== 'undefined'
        ? detectPreferredLocale(
            navigator.languages?.join(',') || navigator.language,
            document.cookie,
          )
        : await getPreferredLocale();

    redirect({
      to: '/$locale',
      params: { locale: preferredLocale },
      replace: true,
      throw: true,
    });
  },
  component: () => null,
});
