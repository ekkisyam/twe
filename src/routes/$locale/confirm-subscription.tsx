import { createFileRoute, Link, getRouteApi } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { confirmSubscription } from '@/server/newsletter.fn';
import { CheckCircle, XCircle, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { createSeoHead } from '@/lib/seo';
import i18n from '@/lib/i18n';

const searchSchema = z.object({
  token: z.string().optional(),
});

export const Route = createFileRoute('/$locale/confirm-subscription')({
  validateSearch: searchSchema,
  component: ConfirmSubscriptionPage,
  head: ({ params }) => {
    const locale = params.locale || 'en';
    return createSeoHead({
      title: i18n.t('auth:seo.confirmSubscription.title', { lng: locale }),
      description: i18n.t('auth:seo.confirmSubscription.description', { lng: locale }),
      path: '/confirm-subscription',
      locale,
      noIndex: true,
    });
  },
});

const routeApi = getRouteApi('/$locale/confirm-subscription');

function ConfirmSubscriptionPage() {
  const { token } = routeApi.useSearch();
  const { locale } = routeApi.useParams();
  const { t } = useTranslation('auth');

  const { isLoading, error } = useQuery({
    queryKey: ['confirm-subscription', token],
    queryFn: async () => {
      if (!token) throw new Error(t('confirmSubscription.noTokenError'));
      const res = await confirmSubscription({ data: { token } });
      if (!res.success)
        throw new Error(res.error || t('confirmSubscription.failedError'));
      return res;
    },
    enabled: !!token,
    retry: false,
  });

  if (!token) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center mb-4">
              <XCircle className="w-6 h-6 text-yellow-600" />
            </div>
            <CardTitle>{t('confirmSubscription.invalidTitle')}</CardTitle>
            <CardDescription>
              {t('confirmSubscription.invalidDescription')}
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button asChild>
              <Link to="/$locale" params={{ locale }}>
                {t('confirmSubscription.returnHome')}
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md text-center shadow-lg border-primary/10">
        <CardHeader>
          {isLoading ? (
            <div className="mx-auto w-12 h-12 flex items-center justify-center mb-4">
              <Loader2 className="w-8 h-8 animate-spin motion-reduce:animate-none text-primary" />
            </div>
          ) : error ? (
            <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          ) : (
            <div className="mx-auto w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          )}

          <CardTitle>
            {isLoading
              ? t('confirmSubscription.verifyingTitle')
              : error
                ? t('confirmSubscription.failedTitle')
                : t('confirmSubscription.confirmedTitle')}
          </CardTitle>
          <CardDescription>
            {isLoading
              ? t('confirmSubscription.verifyingDescription')
              : error
                ? error.message
                : t('confirmSubscription.confirmedDescription')}
          </CardDescription>
        </CardHeader>

        {!isLoading && (
          <CardContent>
            {error ? (
              <p className="text-sm text-muted-foreground">
                {t('confirmSubscription.failedHint')}
              </p>
            ) : null}
          </CardContent>
        )}

        <CardFooter className="justify-center">
          <Button asChild className="gap-2">
            <Link to="/$locale/learn" params={{ locale }}>
              {t('confirmSubscription.exploreLessons')} <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
