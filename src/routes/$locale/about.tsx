import { createFileRoute, getRouteApi, Link } from '@tanstack/react-router';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Code2,
  FlaskConical,
  Github,
  GraduationCap,
  Linkedin,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  AboutSpecimenHero,
  type AboutSpecimenCopy,
} from '@/components/about/about-specimen-hero';
import {
  CareerTraceViewer,
  type CareerTraceChapter,
  type CareerTraceCopy,
} from '@/components/about/career-trace-viewer';
import {
  createPersonSchema,
  createProfilePageSchema,
  createSeoHead,
} from '@/lib/seo';
import { LocaleRoutes, localeParams } from '@/lib/navigation';
import { stagger } from '@/lib/motion';
import { cn } from '@/lib/utils';
import i18n from '@/lib/i18n';
import {
  getAboutCatalogSummary,
  type AboutCatalogSummary,
} from '@/server/about.fn';

interface HeroMetric {
  value: string;
  label: string;
}

interface FieldNote {
  id: string;
  number: string;
  title: string;
  body: string;
}

interface ProjectItem {
  id: string;
  category: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
  url: string;
  repoUrl: string;
}

const YOUTUBE_URL = 'https://www.youtube.com/@TestingWithEkki';
const GITHUB_URL = 'https://github.com/ekkisyam';
const LINKEDIN_URL = 'https://www.linkedin.com/in/ekkisyamsugiardi/';
const MENTORING_CALENDAR_URL = 'https://calendar.app.google/CKy4ozvuwXQouzkJ6';

function isAboutCatalogSummary(value: unknown): value is AboutCatalogSummary {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['modules'] === 'number' &&
    typeof candidate['lessons'] === 'number' &&
    typeof candidate['challenges'] === 'number'
  );
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function formatCountTemplate(
  template: string,
  replacements: Record<string, number>,
): string {
  return Object.entries(replacements).reduce(
    (result, [key, count]) => result.replaceAll(`{{${key}}}`, String(count)),
    template,
  );
}

export const Route = createFileRoute('/$locale/about')({
  loader: () => getAboutCatalogSummary(),
  component: AboutPage,
  head: ({ params }) => {
    const locale = params.locale || 'en';
    return createSeoHead({
      title: i18n.t('about:seo.title', { lng: locale }),
      description: i18n.t('about:seo.description', { lng: locale }),
      path: '/about',
      locale,
      jsonLd: [
        createProfilePageSchema({
          locale,
          title: i18n.t('about:seo.title', { lng: locale }),
          description: i18n.t('about:seo.description', { lng: locale }),
        }),
        createPersonSchema({
          description: i18n.t('about:seo.description', { lng: locale }),
        }),
      ],
    });
  },
});

const routeApi = getRouteApi('/$locale/about');

export function AboutPage() {
  const { locale } = routeApi.useParams();
  const loaderData: unknown = routeApi.useLoaderData();
  const catalogSummary = isAboutCatalogSummary(loaderData) ? loaderData : null;
  const { t } = useTranslation('about');
  const params = localeParams(locale);

  const heroMetrics = asArray<HeroMetric>(
    t('hero.metrics', { returnObjects: true }),
  );
  const chapters = asArray<CareerTraceChapter>(
    t('trace.chapters', { returnObjects: true }),
  );
  const fieldNotes = asArray<FieldNote>(
    t('why.notes', { returnObjects: true }),
  );
  const projects = asArray<ProjectItem>(
    t('projects.items', { returnObjects: true }),
  );

  const specimenCopy: AboutSpecimenCopy = {
    label: t('specimen.label'),
    photoAlt: t('specimen.photoAlt'),
    inspectOn: t('specimen.inspectOn'),
    inspectOff: t('specimen.inspectOff'),
    roleLabel: t('specimen.roleLabel'),
    roleValue: t('specimen.roleValue'),
    baseLabel: t('specimen.baseLabel'),
    baseValue: t('specimen.baseValue'),
    focusLabel: t('specimen.focusLabel'),
    focusValue: t('specimen.focusValue'),
    inspector: {
      locator: t('specimen.inspector.locator'),
      roleKey: t('specimen.inspector.roleKey'),
      roleValue: t('specimen.inspector.roleValue'),
      domainsKey: t('specimen.inspector.domainsKey'),
      domainsValue: t('specimen.inspector.domainsValue'),
      philosophyKey: t('specimen.inspector.philosophyKey'),
      philosophyValue: t('specimen.inspector.philosophyValue'),
      statusKey: t('specimen.inspector.statusKey'),
      statusValue: t('specimen.inspector.statusValue'),
    },
  };

  const traceCopy: CareerTraceCopy = {
    chromeUri: t('trace.chromeUri'),
    shortChromeUri: t('trace.shortChromeUri'),
    verifiedBadge: t('trace.verifiedBadge'),
    playLabel: t('trace.playLabel'),
    pauseLabel: t('trace.pauseLabel'),
    replayLabel: t('trace.replayLabel'),
    tablistLabel: t('trace.tablistLabel'),
    actionLogLabel: t('trace.actionLogLabel'),
    artifactLabel: t('trace.artifactLabel'),
    takeawayLabel: t('trace.takeawayLabel'),
    prevLabel: t('trace.prevLabel'),
    nextLabel: t('trace.nextLabel'),
    chapterLabel: t('trace.chapterLabel'),
    keyboardHint: t('trace.keyboardHint'),
    chapters,
  };

  const learnBadge = catalogSummary
    ? formatCountTemplate(t('find.learn.badgeTemplate'), {
        modules: catalogSummary.modules,
        lessons: catalogSummary.lessons,
      })
    : t('find.learn.badgeFallback');

  const practiceBadge = catalogSummary
    ? formatCountTemplate(t('find.practice.badgeTemplate'), {
        challenges: catalogSummary.challenges,
      })
    : t('find.practice.badgeFallback');

  const ecosystemItems = [
    {
      key: 'learn',
      to: LocaleRoutes.learn,
      icon: BookOpen,
      badge: learnBadge,
      title: t('find.learn.title'),
      description: t('find.learn.description'),
      cta: t('find.learn.cta'),
    },
    {
      key: 'practice',
      to: LocaleRoutes.practice,
      icon: Code2,
      badge: practiceBadge,
      title: t('find.practice.title'),
      description: t('find.practice.description'),
      cta: t('find.practice.cta'),
    },
    {
      key: 'labs',
      to: LocaleRoutes.labs,
      icon: FlaskConical,
      badge: t('find.labs.badge'),
      title: t('find.labs.title'),
      description: t('find.labs.description'),
      cta: t('find.labs.cta'),
    },
    ...(locale === 'id'
      ? [
          {
            key: 'workshop',
            to: LocaleRoutes.playwrightWorkshop,
            icon: Sparkles,
            badge: t('find.workshop.badge'),
            title: t('find.workshop.title'),
            description: t('find.workshop.description'),
            cta: t('find.workshop.cta'),
          },
        ]
      : []),
  ];

  return (
    <div className="overflow-x-clip bg-[var(--warm-canvas)] text-[var(--graphite)]">
      {/* 1. Editorial Dossier Hero + Interactive Specimen Card */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-8 sm:px-8 sm:pb-16 sm:pt-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:px-12 lg:pb-24 lg:pt-16">
        <div className="min-w-0 max-w-xl">
          <p className="reveal font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('hero.eyebrow')}
          </p>
          <h1 className="reveal-solid mt-5 text-[clamp(2.85rem,6vw,4.5rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
            {t('hero.title')}
            <span className="text-[var(--brand-orange-text)]">.</span>
          </h1>
          <p
            className="reveal mt-5 max-w-lg text-xl font-medium leading-8 text-[var(--graphite)]"
            style={stagger(1)}
          >
            {t('hero.subtitle')}
          </p>
          <p
            className="reveal mt-4 max-w-lg text-base leading-7 text-[var(--muted-graphite)]"
            style={stagger(2)}
          >
            {t('hero.description')}
          </p>

          <div
            className="reveal mt-7 flex flex-wrap items-center gap-2.5"
            style={stagger(3)}
          >
            <SocialLink
              href={LINKEDIN_URL}
              label={t('hero.linkedin')}
              icon={<Linkedin className="h-4 w-4" aria-hidden="true" />}
            />
            <SocialLink
              href={GITHUB_URL}
              label={t('hero.github')}
              icon={<Github className="h-4 w-4" aria-hidden="true" />}
            />
            <SocialLink
              href={YOUTUBE_URL}
              label={t('hero.youtube')}
              icon={<Youtube className="h-4 w-4" aria-hidden="true" />}
            />
            <a
              href="#career-trace"
              className="motion-hover-arrow-group inline-flex min-h-10 items-center gap-1.5 px-2 text-sm font-medium text-[var(--brand-orange-text)] transition-colors hover:text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
            >
              <span>{t('hero.jumpToTrace')}</span>
              <ArrowDownRight
                className="motion-hover-arrow h-4 w-4"
                aria-hidden="true"
              />
            </a>
          </div>

          {heroMetrics.length > 0 && (
            <dl
              className="reveal mt-8 grid grid-cols-3 gap-2.5 border-t border-[var(--soft-border)] pt-5 sm:mt-9 sm:gap-5 sm:pt-6"
              style={stagger(4)}
            >
              {heroMetrics.map((metric) => (
                <div key={metric.value} className="min-w-0">
                  <dt className="font-mono text-[15px] font-semibold leading-5 tabular-nums tracking-[-0.03em] text-[var(--graphite)] sm:text-2xl">
                    {metric.value}
                  </dt>
                  <dd className="mt-1 text-[11px] leading-4 text-[var(--muted-graphite)] sm:text-xs sm:leading-5">
                    {metric.label}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <AboutSpecimenHero copy={specimenCopy} />
      </section>

      {/* 2. Signature Centerpiece: Interactive Career Trace Viewer */}
      <section
        id="career-trace"
        className="reveal-scroll mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-28"
      >
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
            {t('trace.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            {t('trace.title')}
          </h2>
          <p className="mt-4 text-base leading-7 text-[var(--muted-graphite)]">
            {t('trace.description')}
          </p>
        </div>

        {chapters.length > 0 && <CareerTraceViewer copy={traceCopy} />}

        <p className="mt-5 flex items-start gap-2.5 text-sm leading-6 text-[var(--muted-graphite)]">
          <GraduationCap
            className="mt-1 h-4 w-4 shrink-0 text-[var(--brand-orange-text)]"
            aria-hidden="true"
          />
          <span>{t('trace.educationFootnote')}</span>
        </p>
      </section>

      {/* 3. Why TWE + Expandable QA Field Notes */}
      <section className="reveal-scroll mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-28">
        <div className="grid grid-cols-1 gap-8 rounded-2xl bg-[var(--orange-tint)]/55 p-5 sm:gap-10 sm:p-10 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14 lg:p-14">
          <div className="flex flex-col justify-center">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('why.eyebrow')}
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('why.title')}
            </h2>
            <blockquote className="mt-6 border-l-2 border-[var(--brand-orange)] pl-5 text-xl font-medium leading-8 text-[var(--graphite)]">
              {t('why.quote')}
            </blockquote>
            <p className="mt-6 text-base leading-7 text-[var(--muted-graphite)]">
              {t('why.paragraph1')}
            </p>
            <p className="mt-4 text-base leading-7 text-[var(--muted-graphite)]">
              {t('why.paragraph2')}
            </p>
          </div>

          <div
            data-testid="about-field-notes"
            className="min-w-0 rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-4 sm:p-7"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--brand-orange-text)]">
              {t('why.fieldNotesEyebrow')}
            </p>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.025em]">
              {t('why.fieldNotesTitle')}
            </h3>

            <div className="mt-5 divide-y divide-[var(--soft-border)] border-t border-[var(--soft-border)]">
              {fieldNotes.map((note, index) => (
                <details
                  key={note.id}
                  open={index === 0}
                  className="about-field-note group"
                >
                  <summary className="flex cursor-pointer items-start gap-3 py-4 text-left text-[15px] font-semibold leading-6 text-[var(--graphite)] transition-colors hover:text-[var(--brand-orange-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]">
                    <ChevronRight
                      className="about-field-note-chevron mt-1 h-4 w-4 shrink-0 text-[var(--brand-orange-text)]"
                      aria-hidden="true"
                    />
                    <span className="mt-0.5 font-mono text-xs tabular-nums text-[var(--muted-graphite)]">
                      {note.number}
                    </span>
                    <span className="min-w-0 flex-1">{note.title}</span>
                  </summary>
                  <p className="pb-4 pl-7 text-sm leading-6 text-[var(--muted-graphite)]">
                    {note.body}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Built Beyond TWE: Open-Source QA Tools & Experiments */}
      <section className="reveal-scroll mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-28">
        <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('projects.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('projects.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
              {t('projects.description')}
            </p>
          </div>
        </div>

        <div className="about-subgrid-grid">
          {projects.map((project, index) => (
            <article
              key={project.id}
              style={stagger(index)}
              className="about-subgrid-card reveal-scroll motion-hover-lift rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 transition-colors hover:border-[var(--brand-orange)]/60 sm:p-6"
            >
              {/* Row 1: Category & link cue */}
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand-orange-text)]">
                  {project.category}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-[var(--muted-graphite)]"
                  aria-hidden="true"
                />
              </div>

              {/* Row 2: Title & tagline */}
              <div className="mt-4">
                <h3 className="text-xl font-semibold tracking-[-0.025em] text-[var(--graphite)]">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--brand-orange-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
                  >
                    {project.title}
                  </a>
                </h3>
                <p className="mt-1 text-sm font-medium text-[var(--graphite)]/85">
                  {project.tagline}
                </p>
              </div>

              {/* Row 3: Description */}
              <p className="mt-3 text-sm leading-6 text-[var(--muted-graphite)]">
                {project.description}
              </p>

              {/* Row 4: Stack tags & links */}
              <div className="mt-6 space-y-4 border-t border-[var(--soft-border)] pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[var(--soft-border)] bg-[var(--warm-canvas)] px-2 py-0.5 font-mono text-[10px] text-[var(--graphite)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="motion-hover-arrow-group inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand-orange-text)] hover:text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
                  >
                    <span>{t('projects.ctaLabel')}</span>
                    <ArrowRight
                      className="motion-hover-arrow h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  </a>
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--muted-graphite)] hover:text-[var(--graphite)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
                    >
                      <Github className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('projects.repoLabel')}</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Inside TestingWithEkki: Clickable Live Ecosystem */}
      <section className="reveal-scroll mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-28">
        <div className="rounded-2xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--brand-orange-text)]">
              {t('find.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('find.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--muted-graphite)]">
              {t('find.description')}
            </p>
          </div>

          <div
            data-testid="about-ecosystem-grid"
            className={cn(
              'mt-8 grid grid-cols-1 gap-4 sm:mt-9',
              ecosystemItems.length === 4 ? 'md:grid-cols-2' : 'md:grid-cols-3',
            )}
          >
            {ecosystemItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  params={params}
                  style={stagger(index)}
                  className="motion-hover-lift motion-hover-arrow-group group flex min-w-0 flex-col rounded-xl border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-5 transition-colors hover:border-[var(--brand-orange)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--orange-tint)] text-[var(--brand-orange-text)]">
                      <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <span className="rounded border border-[var(--soft-border)] bg-[var(--paper-surface)] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--brand-orange-text)]">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-semibold tracking-[-0.025em] text-[var(--graphite)] group-hover:text-[var(--brand-orange-text)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted-graphite)]">
                    {item.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand-orange-text)] group-hover:text-[var(--graphite)]">
                    <span>{item.cta}</span>
                    <ArrowRight
                      className="motion-hover-arrow h-4 w-4"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Creator Connect & Collaborations Finale */}
      <section className="reveal-scroll mx-auto max-w-7xl px-4 pb-20 sm:px-8 sm:pb-24 lg:px-12 lg:pb-32">
        <div className="surface-dark flex flex-col gap-7 rounded-2xl bg-[var(--graphite)] px-5 py-8 text-[var(--paper-surface)] sm:gap-8 sm:px-12 sm:py-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--orange-tint)]">
              {t('contact.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('contact.title')}
            </h2>
            <p className="mt-3 text-base leading-7 text-[#d2d0c9]">
              {t('contact.description')}
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:shrink-0 lg:items-stretch">
            <Link
              to={LocaleRoutes.contact}
              params={params}
              className="motion-hover-lift motion-press inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand-orange-deep)] px-5 text-[15px] font-medium text-white hover:bg-[#9c3618] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--graphite)]"
            >
              <span>{t('contact.cta')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={MENTORING_CALENDAR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#4a4e49] bg-[#242624] px-4 text-sm font-medium text-[#f2f1ec] transition-colors hover:border-[var(--brand-orange)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
              >
                <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('contact.mentoringCta')}</span>
              </a>
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#4a4e49] bg-[#242624] px-4 text-sm font-medium text-[#f2f1ec] transition-colors hover:border-[var(--brand-orange)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
              >
                <Youtube className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('contact.youtubeCta')}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function SocialLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3.5 text-sm font-medium text-[var(--graphite)] transition-colors hover:border-[var(--brand-orange)] hover:text-[var(--brand-orange-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
    >
      {icon}
      <span>{label}</span>
    </a>
  );
}
