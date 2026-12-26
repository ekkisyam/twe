import {
  createFileRoute,
  Link,
  notFound,
  rootRouteId,
  useParams,
} from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Film,
  Lock,
  MessageCircle,
  Radio,
  Settings,
  Video,
} from 'lucide-react';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SandboxSetupCard } from '@/components/workshops/sandbox-setup-card';
import { VideoEmbedCard } from '@/components/workshops/video-embed-card';
import { useTranslation } from 'react-i18next';
import { authQueryOptions } from '@/lib/auth.query';
import i18n from '@/lib/i18n';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { createSeoHead } from '@/lib/seo';
import {
  formatAttendanceStatusLabel,
  formatEnrollmentStatusLabel,
  formatResourceKindLabel,
  formatSubmissionStatusLabel,
} from '@/lib/workshop-classroom';
import { getWorkshopClassroomDashboard } from '@/server/workshop-classroom.fn';

export const Route = createFileRoute(
  '/$locale/_authenticated/kelas-saya/$cohortSlug/',
)({
  beforeLoad: ({ params }) => {
    if (params.locale !== 'id') {
      notFound({ throw: true, routeId: rootRouteId });
    }
  },
  component: CohortClassroomPage,
  head: ({ params }) => {
    const locale = params.locale || 'id';
    return createSeoHead({
      title: i18n.t('workshops:classroom.seo.cohortTitle', { lng: locale }),
      description: i18n.t('workshops:classroom.seo.cohortDescription', {
        lng: locale,
      }),
      path: `/kelas-saya/${params.cohortSlug}`,
      locale,
      noIndex: true,
    });
  },
});

function CohortClassroomPage() {
  const { t } = useTranslation('workshops');
  const { locale, cohortSlug } = useParams({
    from: '/$locale/_authenticated/kelas-saya/$cohortSlug/',
  });
  const { data: auth } = useSuspenseQuery(authQueryOptions);
  const params = localeParams(locale);

  const { data, isLoading } = useQuery({
    queryKey: ['workshop-classroom', cohortSlug, auth.user?.id],
    queryFn: async () => getWorkshopClassroomDashboard({ data: { cohortSlug } }),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!data || !data.success) {
    const errorCode = data?.success === false ? data.error : 'INTERNAL_ERROR';
    const message =
      errorCode === 'EMAIL_NOT_VERIFIED'
        ? 'Silakan verifikasi alamat email akun kamu terlebih dahulu untuk membuka akses peserta yang terdaftar.'
        : errorCode === 'FORBIDDEN'
          ? 'Akun ini belum terdaftar (atau akses telah dicabut) untuk cohort ini.'
          : errorCode === 'NOT_FOUND'
            ? 'Cohort yang kamu cari tidak ditemukan.'
            : 'Gagal memuat ruang kelas. Silakan coba lagi sebentar lagi.';

    return (
      <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-xl rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-8 text-center">
          <Lock
            className="mx-auto h-10 w-10 text-[var(--brand-orange-text)]"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-2xl font-semibold text-[var(--graphite)]">
            Akses Ruang Kelas Terbatas
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--muted-graphite)]">
            {message}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" asChild>
              <Link to={LocaleRoutes.myClasses} params={params}>
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Kembali ke Kelas Saya
              </Link>
            </Button>
            <Button asChild>
              <Link to={LocaleRoutes.contact} params={params}>
                {t('classroom.contactEkki')}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const {
    cohort,
    enrollment,
    isAdminPreview,
    stats,
    cohortResources,
    preClassVideos,
    sessions,
  } = data.data;
  const nonVideoCohortResources = cohortResources.filter(
    (r) =>
      r.kind !== 'PRE_CLASS_VIDEO' &&
      r.kind !== 'RECORDING' &&
      r.kind !== 'BONUS_VIDEO',
  );

  return (
    <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-8 text-[var(--graphite)] sm:px-8 sm:py-10 lg:px-12">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Back link & Admin button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={LocaleRoutes.myClasses}
            params={params}
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--muted-graphite)] hover:text-[var(--graphite)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Kelas Saya
          </Link>
          {isAdminPreview && (
            <Button variant="outline" size="sm" asChild>
              <Link
                to="/admin/workshops/$cohortSlug"
                params={{ cohortSlug: cohort.slug }}
              >
                <Settings className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Kelola Cohort Ini
              </Link>
            </Button>
          )}
        </div>

        {/* Hero / Header */}
        <section className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="border-[var(--brand-orange)]/30 bg-[var(--orange-tint)] text-[var(--brand-orange-text)]"
                >
                  {isAdminPreview && !enrollment
                    ? 'Admin Preview'
                    : enrollment
                      ? formatEnrollmentStatusLabel(enrollment.status)
                      : 'Peserta'}
                </Badge>
                {cohort.scheduleSummary && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--muted-graphite)]">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {cohort.scheduleSummary}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                {cohort.title}
              </h1>
              {cohort.subtitle && (
                <p className="mt-2 text-base leading-7 text-[var(--muted-graphite)]">
                  {cohort.subtitle}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                {cohort.liveMeetingUrl && (
                  <Button
                    asChild
                    className="bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618]"
                  >
                    <a
                      href={cohort.liveMeetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Radio className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Gabung Live Class
                    </a>
                  </Button>
                )}
                {cohort.communityUrl && (
                  <Button variant="outline" asChild>
                    <a
                      href={cohort.communityUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle
                        className="mr-1.5 h-4 w-4"
                        aria-hidden="true"
                      />
                      Grup Kelas
                    </a>
                  </Button>
                )}
              </div>
            </div>

            {/* Compact Progress Stats */}
            <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[260px] lg:grid-cols-2">
              <div className="rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]">
                  Sesi Dibuka
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {stats.publishedSessions}/{stats.totalSessions}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]">
                  Kehadiran
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {stats.attendedCount}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]">
                  PR Dikirim
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {stats.submittedCount}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]">
                  Rekaman
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {stats.recordingCount}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Mentor Announcement */}
        {cohort.announcementMarkdown && (
          <section className="rounded-xl border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/45 p-5 sm:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--brand-orange-text)]">
              Pengumuman Mentor
            </p>
            <div className="mt-2">
              <MarkdownRenderer
                content={cohort.announcementMarkdown}
                className="prose-sm max-w-none"
              />
            </div>
          </section>
        )}

        {/* Sandbox & Repo Setup Card */}
        <SandboxSetupCard
          cohortSlug={cohort.slug}
          sandboxId={enrollment?.sandboxId ?? null}
          githubRepoUrl={enrollment?.githubRepoUrl ?? null}
          sutUrl={cohort.sutUrl}
          sutDocsUrl={cohort.sutDocsUrl}
          referenceRepoUrl={cohort.referenceRepoUrl}
          canEditRepo={Boolean(enrollment)}
        />

        {/* Pre-class Videos & Starter Resources */}
        {(preClassVideos.length > 0 || nonVideoCohortResources.length > 0) && (
          <section className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--brand-orange-text)]">
                Persiapan Sebelum Kelas
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">
                Video Persiapan &amp; Link Penting
              </h2>
            </div>

            {preClassVideos.length > 0 && (
              <div className="grid gap-4">
                {preClassVideos.map((video) => (
                  <VideoEmbedCard
                    key={video.id}
                    title={video.title}
                    description={video.description}
                    url={video.url}
                    kind={video.kind}
                    durationLabel={video.durationLabel}
                    sessionLabel={
                      video.sessionNumber !== null
                        ? `Sesi ${video.sessionNumber}`
                        : 'Umum Cohort'
                    }
                  />
                ))}
              </div>
            )}

            {nonVideoCohortResources.length > 0 && (
              <div className="grid gap-3 md:grid-cols-2">
                {nonVideoCohortResources.map((res) => (
                  <a
                    key={res.id}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-4 transition-colors hover:border-[var(--brand-orange)]/45"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--brand-orange-text)]">
                        {formatResourceKindLabel(res.kind)}
                      </span>
                      <p className="font-semibold text-[var(--graphite)]">
                        {res.title}
                      </p>
                      {res.description && (
                        <p className="text-xs leading-5 text-[var(--muted-graphite)]">
                          {res.description}
                        </p>
                      )}
                    </div>
                    <ExternalLink
                      className="mt-1 h-4 w-4 shrink-0 text-[var(--muted-graphite)]"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Session List */}
        <section className="space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--brand-orange-text)]">
              Kurikulum &amp; Rekaman
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">
              Daftar Sesi Kelas
            </h2>
          </div>

          {sessions.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-sm text-[var(--muted-graphite)]">
                Belum ada sesi yang dipublikasikan untuk cohort ini.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => {
                const isInteractive = session.canOpen || session.hasPreClassVideo;

                return (
                  <article
                    key={session.id}
                    className="flex flex-col gap-4 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 transition-colors hover:border-[var(--brand-orange)]/35 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[var(--orange-tint)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--brand-orange-text)]">
                          Sesi {session.sessionNumber}
                        </span>
                        {session.status === 'LOCKED' && (
                          <Badge variant="secondary" className="gap-1">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Belum Dibuka
                          </Badge>
                        )}
                        {session.status === 'DRAFT' && (
                          <Badge variant="outline">Draft (Admin)</Badge>
                        )}
                        {session.durationLabel && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted-graphite)]">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {session.durationLabel}
                          </span>
                        )}
                        {session.scheduleLabel && (
                          <span className="font-mono text-[11px] text-[var(--muted-graphite)]">
                            · {session.scheduleLabel}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-semibold tracking-[-0.02em] text-[var(--graphite)]">
                        {session.title}
                      </h3>
                      {session.summary && (
                        <p className="text-sm leading-6 text-[var(--muted-graphite)]">
                          {session.summary}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        {session.hasPreClassVideo && (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-800 dark:text-amber-200">
                            <Film className="h-3 w-3" aria-hidden="true" />
                            Video Persiapan
                          </span>
                        )}
                        {session.hasRecording && (
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--brand-orange)]/30 bg-[var(--orange-tint)] px-2 py-0.5 text-[var(--brand-orange-text)]">
                            <Video className="h-3 w-3" aria-hidden="true" />
                            Rekaman Tersedia
                          </span>
                        )}
                        {session.hasBonusVideo && (
                          <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-800 dark:text-emerald-200">
                            <Film className="h-3 w-3" aria-hidden="true" />
                            Video Tambahan
                          </span>
                        )}
                        {session.hasSlides && (
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--soft-border)] bg-[var(--warm-canvas)] px-2 py-0.5 text-[var(--graphite)]">
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            Slide
                          </span>
                        )}
                        {session.attendanceStatus && (
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--soft-border)] bg-[var(--warm-canvas)] px-2 py-0.5 text-[var(--graphite)]">
                            <CheckCircle2
                              className="h-3 w-3 text-emerald-600"
                              aria-hidden="true"
                            />
                            {formatAttendanceStatusLabel(
                              session.attendanceStatus,
                            )}
                          </span>
                        )}
                        {session.submissionStatus && (
                          <span className="inline-flex items-center gap-1 rounded border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-blue-700 dark:text-blue-300">
                            PR:{' '}
                            {formatSubmissionStatusLabel(
                              session.submissionStatus,
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isInteractive ? (
                        <Button
                          asChild
                          variant={session.canOpen ? 'default' : 'outline'}
                          className={
                            session.canOpen
                              ? 'bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618]'
                              : undefined
                          }
                        >
                          <Link
                            to={LocaleRoutes.myClassSession}
                            params={{
                              locale: params.locale,
                              cohortSlug: cohort.slug,
                              sessionSlug: session.slug,
                            }}
                          >
                            {session.canOpen ? (
                              <>
                                <BookOpen
                                  className="mr-1.5 h-4 w-4"
                                  aria-hidden="true"
                                />
                                Buka Materi
                              </>
                            ) : (
                              <>
                                <Film
                                  className="mr-1.5 h-4 w-4"
                                  aria-hidden="true"
                                />
                                Tonton Video Persiapan
                              </>
                            )}
                            <ArrowRight
                              className="ml-1.5 h-4 w-4"
                              aria-hidden="true"
                            />
                          </Link>
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] px-3 py-2 text-xs text-[var(--muted-graphite)]">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Menunggu dibuka mentor
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
