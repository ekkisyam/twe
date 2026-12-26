import {
  createFileRoute,
  Link,
  notFound,
  rootRouteId,
  useParams,
} from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Film,
  GraduationCap,
  Lock,
  Settings,
  Video,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from 'react-i18next';
import { authQueryOptions } from '@/lib/auth.query';
import i18n from '@/lib/i18n';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { createSeoHead } from '@/lib/seo';
import {
  formatCohortStatusLabel,
  formatEnrollmentStatusLabel,
} from '@/lib/workshop-classroom';
import { getMyWorkshopCohorts } from '@/server/workshop-classroom.fn';

export const Route = createFileRoute('/$locale/_authenticated/kelas-saya/')({
  beforeLoad: ({ params }) => {
    if (params.locale !== 'id') {
      notFound({ throw: true, routeId: rootRouteId });
    }
  },
  component: MyClassesPage,
  head: ({ params }) => {
    const locale = params.locale || 'id';
    return createSeoHead({
      title: i18n.t('workshops:classroom.seo.indexTitle', { lng: locale }),
      description: i18n.t('workshops:classroom.seo.indexDescription', {
        lng: locale,
      }),
      path: '/kelas-saya',
      locale,
      noIndex: true,
    });
  },
});

function MyClassesPage() {
  const { t } = useTranslation('workshops');
  const { locale } = useParams({ from: '/$locale/_authenticated/kelas-saya/' });
  const { data: auth } = useSuspenseQuery(authQueryOptions);
  const isAdmin = auth.user?.role === 'ADMIN';
  const params = localeParams(locale);

  const { data, isLoading, error } = useQuery({
    queryKey: ['my-workshop-cohorts', auth.user?.id],
    queryFn: async () => {
      const res = await getMyWorkshopCohorts();
      if (!res.success) {
        throw new Error(res.error);
      }
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="grid gap-5 md:grid-cols-2">
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  const cohorts = data ?? [];

  return (
    <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-10 text-[var(--graphite)] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col gap-4 border-b border-[var(--soft-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--brand-orange-text)]">
              Ruang Kelas Privat · Invite-Only
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Kelas Saya
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-graphite)] sm:text-base">
              Akses materi, video persiapan sebelum kelas, rekaman sesi live,
              sandbox pribadi, dan pengumpulan PR checkpoint dari cohort yang
              kamu ikuti.
            </p>
          </div>
          {isAdmin && (
            <Button variant="outline" asChild className="shrink-0">
              <Link to="/admin/workshops">
                <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                Kelola Cohort (Admin)
              </Link>
            </Button>
          )}
        </header>

        {isAdmin && (
          <div className="rounded-xl border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/55 px-4 py-3 text-sm text-[var(--graphite)]">
            <strong>Mode Admin:</strong> kamu melihat seluruh cohort (termasuk
            status Draft) untuk keperluan preview dan pengelolaan.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive"
          >
            Gagal memuat daftar kelas. Silakan muat ulang halaman.
          </div>
        )}

        {!error && cohorts.length === 0 ? (
          <Card className="border-[var(--soft-border)] bg-[var(--paper-surface)] shadow-none">
            <CardContent className="flex flex-col items-start gap-5 p-6 sm:p-10">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--orange-tint)] text-[var(--brand-orange-text)]">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                  {t('classroom.emptyTitle')}
                </h2>
                <p className="max-w-xl text-sm leading-6 text-[var(--muted-graphite)] sm:text-base">
                  {t('classroom.emptyDescriptionBeforeEmail')}
                  <strong className="text-[var(--graphite)]">
                    {auth.user?.email}
                  </strong>
                  {t('classroom.emptyDescriptionAfterEmail')}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  asChild
                  className="bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618]"
                >
                  <Link
                    to={LocaleRoutes.playwrightWorkshop}
                    params={{ locale: 'id' }}
                  >
                    {t('classroom.viewPlaywrightInfo')}
                    <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to={LocaleRoutes.contact} params={params}>
                    {t('classroom.contactEkki')}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {cohorts.map((cohort) => (
              <article
                key={cohort.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6 transition-colors hover:border-[var(--brand-orange)]/45"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="border-[var(--brand-orange)]/30 bg-[var(--orange-tint)] text-[var(--brand-orange-text)]"
                    >
                      {cohort.isAdminPreview
                        ? 'Admin Preview'
                        : cohort.enrollmentStatus
                          ? formatEnrollmentStatusLabel(cohort.enrollmentStatus)
                          : 'Terdaftar'}
                    </Badge>
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted-graphite)]">
                      {formatCohortStatusLabel(cohort.status)}
                    </span>
                  </div>

                  <h2 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-[var(--graphite)]">
                    {cohort.title}
                  </h2>
                  {cohort.subtitle && (
                    <p className="mt-1.5 text-sm leading-6 text-[var(--muted-graphite)]">
                      {cohort.subtitle}
                    </p>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3.5 text-xs">
                    <div className="flex items-center gap-2 text-[var(--graphite)]">
                      <GraduationCap
                        className="h-4 w-4 text-[var(--brand-orange-text)]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>
                          {cohort.publishedSessions}/{cohort.totalSessions}
                        </strong>{' '}
                        sesi dibuka
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--graphite)]">
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>{cohort.attendedSessions}</strong> hadir ·{' '}
                        <strong>{cohort.submittedCount}</strong> PR
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--muted-graphite)]">
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{cohort.preClassVideoCount} video persiapan</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--muted-graphite)]">
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{cohort.recordingCount} rekaman</span>
                    </div>
                  </div>

                  {cohort.nextSessionLabel && (
                    <p className="mt-4 flex items-center gap-2 text-xs text-[var(--muted-graphite)]">
                      <CalendarDays
                        className="h-3.5 w-3.5 text-[var(--brand-orange-text)]"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        Fokus berikutnya: {cohort.nextSessionLabel}
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--soft-border)] pt-4">
                  <Button
                    asChild
                    className="flex-1 bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618] sm:flex-none"
                  >
                    <Link
                      to={LocaleRoutes.myClassCohort}
                      params={{
                        locale: params.locale,
                        cohortSlug: cohort.slug,
                      }}
                    >
                      Masuk Ruang Kelas
                      <ArrowRight
                        className="ml-1.5 h-4 w-4"
                        aria-hidden="true"
                      />
                    </Link>
                  </Button>
                  {isAdmin && (
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        to="/admin/workshops/$cohortSlug"
                        params={{ cohortSlug: cohort.slug }}
                      >
                        Kelola
                      </Link>
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
