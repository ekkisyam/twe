import {
  createFileRoute,
  redirect,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { z } from 'zod';
import { LoginForm } from '@/components/auth';
import { sanitizeRedirectPath } from '@/lib/auth-redirect';
import { localeParams, LocaleRoutes } from '@/lib/navigation';
import { omitUndefined } from '@/lib/omit-undefined';
import { createSeoHead } from '@/lib/seo';
import i18n from '@/lib/i18n';

const AuthRedirectSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/$locale/login')({
  validateSearch: AuthRedirectSearchSchema,
  beforeLoad: ({ context, params, search }) => {
    const { auth } = context;
    if (auth?.isAuthenticated) {
      const safeTarget = search.redirect
        ? sanitizeRedirectPath(search.redirect, '')
        : '';
      if (safeTarget) {
        redirect({
          href: safeTarget,
          throw: true,
        });
      }
      redirect({
        to: LocaleRoutes.home,
        params: localeParams(params.locale),
        throw: true,
      });
    }
  },
  component: LoginPage,
  head: ({ params }) => {
    const locale = params.locale || 'en';
    return createSeoHead({
      title: i18n.t('auth:seo.login.title', { lng: locale }),
      description: i18n.t('auth:seo.login.description', { lng: locale }),
      path: '/login',
      locale,
      noIndex: true,
    });
  },
});

function LoginPage() {
  const { locale } = useParams({ from: '/$locale/login' });
  const { redirect: redirectParam } = Route.useSearch();
  const navigate = useNavigate();
  const safeRedirect = redirectParam
    ? sanitizeRedirectPath(redirectParam, `/${locale}`)
    : undefined;

  const handleLoginSuccess = () => {
    if (safeRedirect) {
      void navigate({ to: safeRedirect });
    } else {
      void navigate({ to: LocaleRoutes.home, params: localeParams(locale) });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 animate-in fade-in-0 duration-200 ease-(--ease-ui-out)">
        <LoginForm
          {...omitUndefined({ redirectTo: safeRedirect })}
          onSuccess={handleLoginSuccess}
          onRegisterClick={() => {
            void navigate({
              to: LocaleRoutes.register,
              params: localeParams(locale),
              search: safeRedirect ? { redirect: safeRedirect } : {},
            });
          }}
        />
      </div>
    </div>
  );
}
