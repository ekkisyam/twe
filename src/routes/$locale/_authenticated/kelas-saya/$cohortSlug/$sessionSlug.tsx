import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createFileRoute,
  Link,
  notFound,
  rootRouteId,
  useParams,
} from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  GitBranch,
  List,
  Lock,
  Radio,
  Settings,
} from 'lucide-react';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import {
  TableOfContents,
  type TOCItem,
} from '@/components/tutorials/table-of-contents';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SessionSubmissionPanel } from '@/components/workshops/session-submission-panel';
import { VideoEmbedCard } from '@/components/workshops/video-embed-card';
import { useTranslation } from 'react-i18next';
import { authQueryOptions } from '@/lib/auth.query';
import i18n from '@/lib/i18n';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { createSeoHead } from '@/lib/seo';
import {
  formatAttendanceStatusLabel,
  formatResourceKindLabel,
  isVideoResourceKind,
} from '@/lib/workshop-classroom';
import { getWorkshopSessionDetail } from '@/server/workshop-classroom.fn';

export const Route = createFileRoute(
  '/$locale/_authenticated/kelas-saya/$cohortSlug/$sessionSlug',
)({
  beforeLoad: ({ params }) => {
    if (params.locale !== 'id') {
      notFound({ throw: true, routeId: rootRouteId });
    }
  },
  component: SessionDetailPage,
  head: ({ params }) => {
    const locale = params.locale || 'id';
    return createSeoHead({
      title: i18n.t('workshops:classroom.seo.sessionTitle', { lng: locale }),
      description: i18n.t('workshops:classroom.seo.sessionDescription', {
        lng: locale,
      }),
      path: `/kelas-saya/${params.cohortSlug}/${params.sessionSlug}`,
      locale,
      noIndex: true,
    });
  },
});

const PRACTICE_TITLES: Record<string, string> = {
  'js-variables-types': 'Variabel & Tipe Data JS (const, let, string, number)',
  'js-objects-for-tests': 'Object JSON untuk Payload & Response API',
  'js-arrays-test-data': 'Array untuk Daftar Test Data',
  'js-functions-basics': 'Dasar Function JavaScript',
  'ts-function-types': 'Tipe Fungsi TypeScript',
  'js-destructuring': 'Destructuring ({ page }, { token })',
  'async-await-basics': 'Dasar async / await di Playwright',
  'async-boss': 'Tantangan Async & Chaining API',
  'ts-type-annotations': 'Anotasi Tipe Dasar TypeScript',
  'ts-interfaces-basics': 'Interface TypeScript untuk Kontrak Data',
  'pw-first-test': 'Test Playwright Pertama',
  'pw-get-by-role': 'Semantic Locator getByRole()',
  'pw-locators-boss': 'Tantangan Locator & Strict Mode',
  'pw-assertions-boss': 'Tantangan Web-First Assertions',
  'pw-action-outcome-sync': 'Sinkronisasi Aksi tanpa waitForTimeout',
  'pom-login-basics': 'Dasar Page Object Model (LoginPage)',
  'pw-debug-flaky-test': 'Debugging & Triage Test Flaky',
  'pw-api-request-recovery': 'APIRequestContext & Recovery Error',
  'pw-capstone-checkout': 'Latihan Capstone E2E Checkout',
};

function getPracticeLabel(slug: string): string {
  const known = PRACTICE_TITLES[slug];
  if (known) return known;
  return slug
    .replace(/^(pw|js|ts)-/, '')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function stripInlineMarkdown(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/[`*_]/g, '')
    .trim();
}

function slugifyHeading(text: string): string {
  return stripInlineMarkdown(text).toLowerCase().replace(/[^\w]+/g, '-');
}

const OPTIONAL_TAB_REGEX = /^<!--\s*OPTIONAL_TAB:\s*(.+?)\s*-->$/m;

function splitHandoutTabs(markdown: string): {
  mainMarkdown: string;
  optionalTabLabel: string | null;
  optionalMarkdown: string | null;
} {
  const match = markdown.match(OPTIONAL_TAB_REGEX);
  if (!match || match.index === undefined) {
    return {
      mainMarkdown: markdown,
      optionalTabLabel: null,
      optionalMarkdown: null,
    };
  }
  const mainMarkdown = markdown
    .slice(0, match.index)
    .replace(/\n---\s*$/, '')
    .trim();
  const optionalMarkdown = markdown
    .slice(match.index + match[0].length)
    .trim();
  return {
    mainMarkdown,
    optionalTabLabel: match[1]?.trim() || 'Materi Tambahan (Opsional)',
    optionalMarkdown,
  };
}

function SessionDetailPage() {
  const { t } = useTranslation('workshops');
  const { locale, cohortSlug, sessionSlug } = useParams({
    from: '/$locale/_authenticated/kelas-saya/$cohortSlug/$sessionSlug',
  });
  const { data: auth } = useSuspenseQuery(authQueryOptions);
  const params = localeParams(locale);
  const contentRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState('');
  const [activeHandoutTab, setActiveHandoutTab] = useState<'main' | 'optional'>(
    'main',
  );

  useEffect(() => {
    setActiveHandoutTab('main');
  }, [sessionSlug]);

  const { data, isLoading } = useQuery({
    queryKey: ['workshop-session', cohortSlug, sessionSlug, auth.user?.id],
    queryFn: async () =>
      getWorkshopSessionDetail({ data: { cohortSlug, sessionSlug } }),
  });

  const rawMarkdownContent =
    data?.success && !data.data.locked ? data.data.session.contentMarkdown : '';

  const handoutTabs = useMemo(
    () => splitHandoutTabs(rawMarkdownContent),
    [rawMarkdownContent],
  );

  const activeMarkdown =
    activeHandoutTab === 'optional' && handoutTabs.optionalMarkdown
      ? handoutTabs.optionalMarkdown
      : handoutTabs.mainMarkdown;

  const toc = useMemo<TOCItem[]>(() => {
    if (!activeMarkdown) return [];
    const items: TOCItem[] = [];
    let inCodeBlock = false;
    for (const line of activeMarkdown.split('\n')) {
      if (line.trim().startsWith('```')) {
        inCodeBlock = !inCodeBlock;
        continue;
      }
      if (inCodeBlock) continue;
      const match = line.match(/^(##|###)\s+(.+)$/);
      if (!match?.[1] || !match[2]) continue;
      const cleanText = stripInlineMarkdown(match[2]);
      items.push({
        id: slugifyHeading(cleanText),
        text: cleanText,
        level: match[1] === '##' ? 2 : 3,
      });
    }
    return items;
  }, [activeMarkdown]);

  useEffect(() => {
    if (!activeMarkdown) return;
    const element = contentRef.current;
    if (!element) return;

    const updateActiveHeading = () => {
      const headings = Array.from(
        element.querySelectorAll<HTMLHeadingElement>('h2, h3'),
      );
      if (!headings.length) {
        setActiveId('');
        return;
      }
      const first = headings[0];
      if (!first) return;
      let current = first;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > 120) break;
        current = heading;
      }
      setActiveId((prev) => (prev === current.id ? prev : current.id));
    };

    updateActiveHeading();
    window.addEventListener('scroll', updateActiveHeading, { passive: true });
    window.addEventListener('resize', updateActiveHeading);
    return () => {
      window.removeEventListener('scroll', updateActiveHeading);
      window.removeEventListener('resize', updateActiveHeading);
    };
  }, [activeMarkdown]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!data || !data.success) {
    const errorCode = data?.success === false ? data.error : 'INTERNAL_ERROR';
    return (
      <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-xl rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-8 text-center">
          <Lock
            className="mx-auto h-10 w-10 text-[var(--brand-orange-text)]"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-2xl font-semibold">
            {errorCode === 'NOT_FOUND'
              ? 'Sesi tidak ditemukan'
              : 'Akses ditolak'}
          </h1>
          <p className="mt-2 text-sm text-[var(--muted-graphite)]">
            {errorCode === 'NOT_FOUND'
              ? 'Materi sesi ini belum tersedia atau URL tidak sesuai.'
              : 'Pastikan kamu login dengan email peserta yang terdaftar di cohort ini.'}
          </p>
          <Button variant="outline" asChild className="mt-6">
            <Link
              to={LocaleRoutes.myClassCohort}
              params={{ locale: params.locale, cohortSlug }}
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Kembali ke Ruang Kelas
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const detail = data.data;

  if (detail.locked) {
    return (
      <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-8 text-[var(--graphite)] sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto max-w-4xl space-y-6">
          <Link
            to={LocaleRoutes.myClassCohort}
            params={{ locale: params.locale, cohortSlug: detail.cohort.slug }}
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--muted-graphite)] hover:text-[var(--graphite)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke {detail.cohort.title}
          </Link>

          <section className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="gap-1">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Sesi {detail.session.sessionNumber} Belum Dibuka
              </Badge>
              {detail.session.scheduleLabel && (
                <span className="font-mono text-xs text-[var(--muted-graphite)]">
                  {detail.session.scheduleLabel}
                </span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {detail.session.title}
            </h1>
            {detail.session.summary && (
              <p className="mt-2 text-sm leading-6 text-[var(--muted-graphite)] sm:text-base">
                {detail.session.summary}
              </p>
            )}
            <p className="mt-4 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3 text-xs text-[var(--muted-graphite)]">
              Handout lengkap, slide, rekaman live, dan tugas PR akan terbuka
              setelah mentor merilis sesi ini.
            </p>
          </section>

          {detail.preClassVideos.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold tracking-[-0.02em]">
                Video Persiapan Sebelum Kelas
              </h2>
              {detail.preClassVideos.map((video) => (
                <VideoEmbedCard
                  key={video.id}
                  title={video.title}
                  description={video.description}
                  url={video.url}
                  kind={video.kind}
                  durationLabel={video.durationLabel}
                  defaultExpanded
                />
              ))}
            </section>
          )}
        </div>
      </div>
    );
  }

  const { cohort, enrollment, isAdminPreview, session, resources, attendance, submission, prevSession, nextSession } = detail;

  const preClassVideos = resources.filter((r) => r.kind === 'PRE_CLASS_VIDEO');
  const recordings = resources.filter((r) => r.kind === 'RECORDING');
  const bonusVideos = resources.filter((r) => r.kind === 'BONUS_VIDEO');
  const supportResources = resources.filter((r) => !isVideoResourceKind(r.kind));

  const hasAnyVideos =
    preClassVideos.length > 0 ||
    recordings.length > 0 ||
    bonusVideos.length > 0;

  return (
    <div className="min-h-screen bg-[var(--warm-canvas)] px-4 py-8 text-[var(--graphite)] sm:px-8 sm:py-10 lg:px-12">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]"
          >
            <Link
              to={LocaleRoutes.myClasses}
              params={params}
              className="hover:text-[var(--brand-orange-text)]"
            >
              Kelas Saya
            </Link>
            <span>/</span>
            <Link
              to={LocaleRoutes.myClassCohort}
              params={{ locale: params.locale, cohortSlug: cohort.slug }}
              className="truncate hover:text-[var(--brand-orange-text)]"
            >
              {cohort.title}
            </Link>
            <span>/</span>
            <span className="text-[var(--graphite)]">
              Sesi {session.sessionNumber}
            </span>
          </nav>

          {isAdminPreview && (
            <Button variant="outline" size="sm" asChild>
              <Link
                to="/admin/workshops/$cohortSlug"
                params={{ cohortSlug: cohort.slug }}
              >
                <Settings className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Edit Sesi (Admin)
              </Link>
            </Button>
          )}
        </div>

        {/* Session Header */}
        <header className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[var(--orange-tint)] px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--brand-orange-text)]">
              Sesi {session.sessionNumber}
            </span>
            {session.durationLabel && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted-graphite)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {session.durationLabel}
              </span>
            )}
            {session.scheduleLabel && (
              <span className="font-mono text-[11px] text-[var(--muted-graphite)]">
                · {session.scheduleLabel}
              </span>
            )}
            {attendance && (
              <Badge variant="outline">
                Kehadiran: {formatAttendanceStatusLabel(attendance.status)}
              </Badge>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            {session.title}
          </h1>
          {session.summary && (
            <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--muted-graphite)]">
              {session.summary}
            </p>
          )}
          {session.coreComponents && (
            <p className="mt-3 font-mono text-xs text-[var(--brand-orange-text)]">
              Fokus: {session.coreComponents}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {session.effectiveMeetingUrl && (
              <Button
                asChild
                className="bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618]"
              >
                <a
                  href={session.effectiveMeetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Radio className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Gabung Live Meeting
                </a>
              </Button>
            )}
            {session.checkpointUrl && (
              <Button variant="outline" asChild>
                <a
                  href={session.checkpointUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitBranch className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Reference: {session.checkpointBranch}
                </a>
              </Button>
            )}
            {session.assignmentEnabled && (
              <Button
                variant="outline"
                onClick={() => {
                  const target = document.getElementById('session-submission');
                  if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
              >
                <ArrowDown className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {session.sessionNumber === 0
                  ? 'Ke Form Readiness Gate'
                  : 'Ke Form Tugas & PR'}
              </Button>
            )}
          </div>
        </header>

        {/* Videos: Pre-class, Live Recording, Bonus */}
        {hasAnyVideos && (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">
              Video &amp; Rekaman Sesi
            </h2>
            <div className="grid gap-4">
              {recordings.map((video) => (
                <VideoEmbedCard
                  key={video.id}
                  title={video.title}
                  description={video.description}
                  url={video.url}
                  kind={video.kind}
                  durationLabel={video.durationLabel}
                  defaultExpanded
                />
              ))}
              {preClassVideos.map((video) => (
                <VideoEmbedCard
                  key={video.id}
                  title={video.title}
                  description={video.description}
                  url={video.url}
                  kind={video.kind}
                  durationLabel={video.durationLabel}
                />
              ))}
              {bonusVideos.map((video) => (
                <VideoEmbedCard
                  key={video.id}
                  title={video.title}
                  description={video.description}
                  url={video.url}
                  kind={video.kind}
                  durationLabel={video.durationLabel}
                />
              ))}
            </div>
          </section>
        )}

        {/* Slides & Non-Video References (compact, above handout) */}
        {supportResources.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold tracking-[-0.025em]">
              Slide &amp; Referensi
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {supportResources.map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-4 transition-colors hover:border-[var(--brand-orange)]/45"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--brand-orange-text)]">
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      {formatResourceKindLabel(res.kind)}
                    </span>
                    <p className="font-semibold text-[var(--graphite)]">
                      {res.title}
                    </p>
                    {res.description && (
                      <p className="text-xs text-[var(--muted-graphite)]">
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
          </section>
        )}

        {/* Markdown Handout (with optional 2-tab split) + Sticky Scrollable TOC */}
        {rawMarkdownContent.trim().length > 0 && (
          <section className="space-y-4">
            {handoutTabs.optionalTabLabel && (
              <div
                role="tablist"
                aria-label="Bagian materi sesi"
                className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeHandoutTab === 'main'}
                  onClick={() => setActiveHandoutTab('main')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    activeHandoutTab === 'main'
                      ? 'bg-[var(--brand-orange-deep)] text-white shadow-sm'
                      : 'text-[var(--muted-graphite)] hover:bg-[var(--warm-canvas)] hover:text-[var(--graphite)]'
                  }`}
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {session.sessionNumber === 0
                    ? 'Panduan Setup (Wajib · ~15 mnt)'
                    : 'Panduan Utama'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeHandoutTab === 'optional'}
                  onClick={() => setActiveHandoutTab('optional')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    activeHandoutTab === 'optional'
                      ? 'bg-[var(--brand-orange-deep)] text-white shadow-sm'
                      : 'text-[var(--muted-graphite)] hover:bg-[var(--warm-canvas)] hover:text-[var(--graphite)]'
                  }`}
                >
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                  {handoutTabs.optionalTabLabel}
                </button>
              </div>
            )}

            {/* Mobile / Tablet Collapsible TOC */}
            {toc.length > 0 && (
              <details className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-4 lg:hidden">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[var(--graphite)]">
                  <List className="h-4 w-4 text-[var(--brand-orange-text)]" aria-hidden="true" />
                  Daftar Isi Modul ({toc.length} bagian)
                </summary>
                <div className="mt-3 border-t border-[var(--soft-border)] pt-3">
                  <TableOfContents headers={toc} activeId={activeId} showTitle={false} />
                </div>
              </details>
            )}

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
              <article
                ref={contentRef}
                className="min-w-0 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-8"
              >
                <MarkdownRenderer
                  content={activeMarkdown}
                  className="max-w-none"
                />

                {handoutTabs.optionalTabLabel && activeHandoutTab === 'main' && (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/35 p-4">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[var(--graphite)]">
                        Sudah selesai baca panduan wajib di atas?
                      </p>
                      <p className="text-xs text-[var(--muted-graphite)]">
                        Kamu bisa langsung kirim Readiness Gate di bawah, atau buka{' '}
                        <strong>{handoutTabs.optionalTabLabel}</strong> kalau ingin pemanasan.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setActiveHandoutTab('optional');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Buka {handoutTabs.optionalTabLabel}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </article>
              {toc.length > 0 && (
                <aside className="hidden lg:block">
                  <div className="sticky top-24 max-h-[calc(100vh-7.5rem)] overflow-y-auto pr-2">
                    <TableOfContents headers={toc} activeId={activeId} />
                  </div>
                </aside>
              )}
            </div>
          </section>
        )}

        {/* Optional Practice Shortcuts (placed below main handout) */}
        {session.practiceSlugs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold tracking-[-0.025em]">
              {t('classroom.optionalPracticeHeading')}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {session.practiceSlugs.map((practiceSlug) => (
                <Link
                  key={practiceSlug}
                  to={LocaleRoutes.practiceDetail}
                  params={{ locale: params.locale, slug: practiceSlug }}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-4 transition-colors hover:border-[var(--brand-orange)]/45"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--brand-orange-text)]">
                      <Code2 className="h-3 w-3" aria-hidden="true" />
                      Latihan Opsional · Browser Only
                    </span>
                    <p className="text-sm font-semibold text-[var(--graphite)]">
                      {getPracticeLabel(practiceSlug)}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--muted-graphite)]">
                      /id/practice/{practiceSlug}
                    </p>
                  </div>
                  <ArrowRight
                    className="mt-1 h-4 w-4 shrink-0 text-[var(--muted-graphite)]"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Assignment / PR Submission */}
        {session.assignmentEnabled && (
          <div id="session-submission" className="scroll-mt-24">
            <SessionSubmissionPanel
              cohortSlug={cohort.slug}
              sessionSlug={session.slug}
              sessionNumber={session.sessionNumber}
              assignmentTitle={session.assignmentTitle}
              assignmentMarkdown={session.assignmentMarkdown}
              requiresCiUrl={session.requiresCiUrl}
              requiresSelfCheck={session.requiresSelfCheck}
              enrollmentStatus={enrollment?.status ?? null}
              isAdminPreview={isAdminPreview}
              defaultRepoUrl={enrollment?.githubRepoUrl ?? null}
              existingSubmission={submission}
            />
          </div>
        )}

        {/* Prev / Next Navigation */}
        <nav
          aria-label="Navigasi sesi"
          className="flex flex-col gap-3 border-t border-[var(--soft-border)] pt-6 sm:flex-row sm:items-center sm:justify-between"
        >
          {prevSession ? (
            <Button variant="outline" asChild className="justify-start">
              <Link
                to={LocaleRoutes.myClassSession}
                params={{
                  locale: params.locale,
                  cohortSlug: cohort.slug,
                  sessionSlug: prevSession.slug,
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
                Sesi {prevSession.sessionNumber}: {prevSession.title}
              </Link>
            </Button>
          ) : (
            <div />
          )}

          {nextSession && (
            <Button variant="outline" asChild className="justify-end">
              <Link
                to={LocaleRoutes.myClassSession}
                params={{
                  locale: params.locale,
                  cohortSlug: cohort.slug,
                  sessionSlug: nextSession.slug,
                }}
              >
                Sesi {nextSession.sessionNumber}: {nextSession.title}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </nav>
      </div>
    </div>
  );
}
