import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, Circle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  clearGuestSprintProgress,
  getGuestCompletedSprintSlugs,
  isSprintTicketCompleted,
} from '@/lib/sprint-progress';
import { localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import type { PracticeChallenge } from '@/lib/practice-catalog';
import { SprintSignoffPanel } from './sprint-signoff-panel';

interface SprintReleaseHubProps {
  tickets: PracticeChallenge[];
  drillCount: number;
  locale: string;
  isAuthenticated: boolean;
  onSwitchToDrills: () => void;
}

function getSeverityDotClass(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'bg-brand-error';
    case 'high':
      return 'bg-brand-warning';
    default:
      return 'bg-muted-foreground';
  }
}

function getGateBadgeClass(ticketType: string): string {
  switch (ticketType) {
    case 'bug_hunt':
      return 'border-brand-error/30 bg-brand-error/8 text-brand-error';
    case 'pr_refactor':
      return 'border-brand-warning/35 bg-brand-warning/10 text-brand-warning';
    case 'e2e_release':
      return 'border-brand-orange/35 bg-brand-orange/10 text-[var(--brand-orange-text)]';
    default:
      return 'border-border bg-background text-muted-foreground';
  }
}

export function SprintReleaseHub({
  tickets,
  drillCount,
  locale,
  isAuthenticated,
  onSwitchToDrills,
}: SprintReleaseHubProps) {
  const { t } = useTranslation(['challenges']);
  const [guestSlugs, setGuestSlugs] = useState<string[]>([]);

  useEffect(() => {
    setGuestSlugs(getGuestCompletedSprintSlugs());
  }, []);

  const orderedTickets = [...tickets].sort(
    (a, b) =>
      (a.sprint?.ticketOrder ?? a.order) - (b.sprint?.ticketOrder ?? b.order) ||
      a.slug.localeCompare(b.slug),
  );

  const resolvedTickets = orderedTickets.map((ticket) => ({
    ticket,
    isCompleted: isSprintTicketCompleted(
      ticket.slug,
      ticket.isCompleted,
      guestSlugs,
    ),
  }));

  const releaseVersion = orderedTickets[0]?.sprint?.releaseVersion ?? 'v1.4.3';
  const totalCount = resolvedTickets.length;
  const completedCount = resolvedTickets.filter((item) => item.isCompleted).length;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const totalXp = orderedTickets.reduce(
    (sum, ticket) => sum + ticket.xpReward,
    0,
  );

  const nextTicketItem =
    resolvedTickets.find((item) => !item.isCompleted)?.ticket ??
    orderedTickets[0];
  const allApproved = totalCount > 0 && completedCount === totalCount;
  const hasGuestProgress = resolvedTickets.some(
    ({ ticket }) => !ticket.isCompleted && guestSlugs.includes(ticket.slug),
  );

  const handleResetGuestProgress = () => {
    clearGuestSprintProgress();
    setGuestSlugs([]);
  };

  return (
    <div
      data-testid="sprint-release-hub"
      className="space-y-5"
    >
      {/* CI Release Pipeline Header Panel */}
      <section
        aria-labelledby="sprint-release-title"
        className="rounded-lg border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--brand-orange-text)]">
                {t('challenges:sprint.hub.eyebrow', { version: releaseVersion })}
              </p>
              <span
                data-testid="sprint-pipeline-status"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]',
                  allApproved
                    ? 'border-brand-success/35 bg-brand-success/10 text-brand-success'
                    : 'border-brand-error/30 bg-brand-error/8 text-brand-error',
                )}
              >
                {allApproved ? (
                  <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                {allApproved
                  ? t('challenges:sprint.hub.statusReady', {
                      completed: completedCount,
                      total: totalCount,
                    })
                  : t('challenges:sprint.hub.statusBlocked', {
                      completed: completedCount,
                      total: totalCount,
                    })}
              </span>
            </div>

            <h2
              id="sprint-release-title"
              className="text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-[26px]"
            >
              {t('challenges:sprint.hub.title')}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              {t('challenges:sprint.hub.description')}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end lg:shrink-0">
            <div className="min-w-[200px] space-y-1.5">
              <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground tabular-nums">
                  {t('challenges:sprint.hub.checksPassing', {
                    completed: completedCount,
                    total: totalCount,
                  })}
                </span>
                <span className="tabular-nums">{progressPercent}%</span>
              </div>
              <div
                className="h-[3px] w-full overflow-hidden rounded-full bg-border"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t('challenges:sprint.hub.checksPassing', {
                  completed: completedCount,
                  total: totalCount,
                })}
              >
                <div
                  className={cn(
                    'h-full transition-[width] duration-300',
                    allApproved ? 'bg-brand-success' : 'bg-brand-orange',
                  )}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {allApproved ? (
              <Button asChild size="sm" className="h-9 shrink-0 gap-1.5 bg-brand-success text-xs font-medium text-white hover:bg-brand-success/90">
                <a href="#sprint-signoff">
                  {t('challenges:sprint.hub.viewSignoff')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Button>
            ) : nextTicketItem ? (
              <Button asChild size="sm" className="h-9 shrink-0 gap-1.5 text-xs font-medium">
                <Link
                  to={LocaleRoutes.practiceDetail}
                  params={localeSlugParams(locale, nextTicketItem.slug)}
                >
                  {t('challenges:sprint.hub.openNextCheck', {
                    key: nextTicketItem.sprint?.ticketKey ?? nextTicketItem.slug,
                  })}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {/* CI Release Queue Table */}
      <div
        data-testid="sprint-release-queue"
        className="overflow-hidden rounded-lg border border-border bg-card divide-y divide-border"
      >
        <div
          aria-hidden="true"
          className="hidden lg:grid lg:grid-cols-[7.5rem_minmax(0,1fr)_8.75rem_6.5rem_6.5rem] items-center gap-x-4 bg-muted/40 px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
        >
          <span>{t('challenges:sprint.hub.columns.ticket')}</span>
          <span>{t('challenges:sprint.hub.columns.summary')}</span>
          <span>{t('challenges:sprint.hub.columns.gate')}</span>
          <span>{t('challenges:sprint.hub.columns.severity')}</span>
          <span className="text-right">{t('challenges:sprint.hub.columns.action')}</span>
        </div>

        {resolvedTickets.map(({ ticket, isCompleted }) => {
          const sprint = ticket.sprint;
          const ticketKey = sprint?.ticketKey ?? ticket.slug;
          const ticketType = sprint?.ticketType ?? 'ci_triage';
          const severity = sprint?.severity ?? 'medium';
          const severityDot = getSeverityDotClass(severity);
          const gateBadgeClass = getGateBadgeClass(ticketType);
          const sourceLine = sprint
            ? [
                sprint.reporter.name,
                sprint.reporter.role,
                sprint.prNumber,
              ]
                .filter(Boolean)
                .join(' · ')
            : undefined;

          return (
            <Link
              key={ticket.slug}
              to={LocaleRoutes.practiceDetail}
              params={localeSlugParams(locale, ticket.slug)}
              data-testid={`sprint-ticket-row-${ticketKey.toLowerCase()}`}
              className="group grid gap-x-4 gap-y-2.5 px-4 py-4 transition-colors hover:bg-foreground/[0.025] focus-visible:bg-foreground/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:px-5 lg:grid-cols-[7.5rem_minmax(0,1fr)_8.75rem_6.5rem_6.5rem] lg:items-center"
            >
              <div className="flex items-center gap-2.5">
                {isCompleted ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-brand-success"
                    aria-label={t('challenges:sprint.hub.statusVerified')}
                  />
                ) : (
                  <Circle
                    className="h-4 w-4 shrink-0 text-muted-foreground/60"
                    aria-label={t('challenges:sprint.hub.statusOpen')}
                  />
                )}
                <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                  {ticketKey}
                </span>
              </div>

              <div className="min-w-0 space-y-0.5">
                <p className="text-[15px] font-semibold leading-5 tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary">
                  {ticket.title}
                </p>
                {sourceLine && (
                  <p className="font-mono text-[10px] tracking-[0.02em] text-muted-foreground truncate">
                    {sourceLine}
                  </p>
                )}
                <p className="line-clamp-1 text-xs leading-5 text-muted-foreground/90">
                  {ticket.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:block">
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] whitespace-nowrap',
                    gateBadgeClass,
                  )}
                >
                  {t(`challenges:sprint.types.${ticketType}`)}
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground lg:hidden">
                  <span
                    className={cn('h-1.5 w-1.5 rounded-full', severityDot)}
                    aria-hidden="true"
                  />
                  {t(`challenges:sprint.severity.${severity}`)}
                </span>

                <span
                  className={cn(
                    'ml-auto inline-flex items-center gap-1 font-mono text-xs lg:hidden',
                    isCompleted ? 'text-brand-success' : 'text-foreground',
                  )}
                >
                  {isCompleted
                    ? t('challenges:sprint.hub.statusVerified')
                    : t('challenges:sprint.hub.inspectTicket')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>

              <div className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
                <span
                  className={cn('h-1.5 w-1.5 rounded-full shrink-0', severityDot)}
                  aria-hidden="true"
                />
                <span>{t(`challenges:sprint.severity.${severity}`)}</span>
              </div>

              <div
                className={cn(
                  'hidden items-center justify-end gap-1.5 font-mono text-[11px] font-medium lg:flex whitespace-nowrap',
                  isCompleted ? 'text-brand-success' : 'text-muted-foreground group-hover:text-primary',
                )}
              >
                <span>
                  {isCompleted
                    ? t('challenges:sprint.hub.statusVerified')
                    : t('challenges:sprint.hub.inspectTicket')}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Release Gate Status / Approved Sign-Off Report */}
      <SprintSignoffPanel
        releaseVersion={releaseVersion}
        locale={locale}
        tickets={resolvedTickets.map(({ ticket, isCompleted }) => ({
          slug: ticket.slug,
          ticketKey: ticket.sprint?.ticketKey ?? ticket.slug,
          ticketType: ticket.sprint?.ticketType ?? 'ci_triage',
          isCompleted,
        }))}
        drillCount={drillCount}
        totalXp={totalXp}
        isAuthenticated={isAuthenticated}
        hasGuestProgress={hasGuestProgress}
        onSwitchToDrills={onSwitchToDrills}
        onResetGuestProgress={handleResetGuestProgress}
      />
    </div>
  );
}
