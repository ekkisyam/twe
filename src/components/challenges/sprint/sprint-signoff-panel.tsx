import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, Copy, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics';
import { localeParams, LocaleRoutes } from '@/lib/navigation';
import { BASE_URL } from '@/lib/seo';

export interface SprintSignoffTicketItem {
  slug: string;
  ticketKey: string;
  ticketType: string;
  isCompleted: boolean;
}

interface SprintSignoffPanelProps {
  sprintId: string;
  sprintTitle: string;
  releaseVersion: string;
  locale: string;
  tickets: SprintSignoffTicketItem[];
  drillCount: number;
  totalXp: number;
  isAuthenticated: boolean;
  hasGuestProgress: boolean;
  onSwitchToDrills: () => void;
  onResetGuestProgress: () => void;
}

export function SprintSignoffPanel({
  sprintId,
  sprintTitle,
  releaseVersion,
  locale,
  tickets,
  drillCount,
  totalXp,
  isAuthenticated,
  hasGuestProgress,
  onSwitchToDrills,
  onResetGuestProgress,
}: SprintSignoffPanelProps) {
  const { t } = useTranslation(['challenges', 'common']);
  const [copied, setCopied] = useState(false);

  const totalCount = tickets.length;
  const completedCount = tickets.filter((ticket) => ticket.isCompleted).length;
  const remainingCount = Math.max(0, totalCount - completedCount);
  const allApproved = totalCount > 0 && completedCount === totalCount;
  const bugCatchCount = tickets.filter((ticket) => ticket.ticketType === 'bug_hunt').length;
  const manualToAutoCount = tickets.filter((ticket) => ticket.ticketType === 'manual_to_auto').length;
  const hasAbResilience = tickets.some((ticket) => ticket.ticketType === 'pr_refactor');

  const shareUrl = `${BASE_URL}/${locale}/practice?sprint=${encodeURIComponent(sprintId)}`;
  const shareText = t('challenges:sprint.signoff.shareText', {
    sprintTitle,
    version: releaseVersion,
    completed: completedCount,
    total: totalCount,
  });
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setCopied(true);
      trackEvent('share_clicked', {
        kind: 'track',
        platform: 'copy',
        slug: sprintId,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (!allApproved) {
    return (
      <div
        data-testid="sprint-blocked-strip"
        className="flex flex-col gap-3 rounded-lg border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-warning"
          />
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
              {t('challenges:sprint.hub.blockedTitle', {
                version: releaseVersion,
              })}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t('challenges:sprint.hub.blockedDescription', {
                remaining: remainingCount,
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
          {hasGuestProgress && !isAuthenticated && (
            <button
              type="button"
              onClick={onResetGuestProgress}
              className="font-mono text-[11px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              {t('challenges:sprint.hub.resetGuestProgress')}
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchToDrills}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            {t('challenges:sprint.hub.needDrillsLink', {
              count: drillCount,
            })}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      id="sprint-signoff"
      data-testid="sprint-signoff-report"
      aria-labelledby="sprint-signoff-title"
      className="rounded-lg border border-border bg-card p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-brand-success">
            {t('challenges:sprint.signoff.eyebrow', {
              version: releaseVersion,
            })}
          </p>
          <h2
            id="sprint-signoff-title"
            className="text-xl font-semibold tracking-[-0.025em] text-foreground sm:text-2xl"
          >
            {t('challenges:sprint.signoff.title', {
              sprintTitle,
              version: releaseVersion,
            })}
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">
            {t('challenges:sprint.signoff.description', {
              total: totalCount,
              sprintTitle,
            })}
          </p>
        </div>

        <span className="inline-flex items-center rounded-sm border border-brand-success/40 bg-brand-success/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-success">
          {t('challenges:sprint.signoff.stampApproved')}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2 divide-y divide-border border border-border sm:grid-cols-4 sm:divide-x sm:divide-y-0 rounded-md overflow-hidden">
        <div className="bg-background/60 px-4 py-3.5">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {t('challenges:sprint.signoff.metrics.checks')}
          </dt>
          <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
            {completedCount}/{totalCount}
          </dd>
        </div>
        <div className="bg-background/60 px-4 py-3.5">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {t('challenges:sprint.signoff.metrics.bugCaught')}
          </dt>
          <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-brand-success">
            {bugCatchCount}
          </dd>
        </div>
        <div className="bg-background/60 px-4 py-3.5">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {manualToAutoCount > 0
              ? t('challenges:sprint.signoff.metrics.manualToAuto')
              : t('challenges:sprint.signoff.metrics.resilience')}
          </dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-foreground tabular-nums">
            {manualToAutoCount > 0
              ? manualToAutoCount
              : hasAbResilience
                ? 'A / B'
                : '—'}
          </dd>
        </div>
        <div className="bg-background/60 px-4 py-3.5">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {t('challenges:sprint.signoff.metrics.xp')}
          </dt>
          <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--brand-orange-text)]">
            +{totalXp}
          </dd>
        </div>
      </dl>

      {!isAuthenticated && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-l-2 border-brand-orange/50 bg-background/60 px-4 py-3 text-xs text-muted-foreground">
          <span>{t('challenges:sprint.signoff.guestNote')}</span>
          <Link
            to={LocaleRoutes.login}
            params={localeParams(locale)}
            search={{
              redirect: `/${locale}/practice?sprint=${encodeURIComponent(sprintId)}`,
            }}
            className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
          >
            {t('common:actions.signIn')}
          </Link>
        </div>
      )}

      <div className="mt-5 space-y-2.5">
        <p className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          <Share2 className="h-3 w-3" aria-hidden="true" />
          {t('challenges:sprint.signoff.summaryTitle')}
        </p>
        <pre className="technical-surface overflow-x-auto rounded-md border border-border px-4 py-3.5 font-mono text-xs leading-5 text-workspace-text whitespace-pre-wrap break-words">
          {shareText}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => void handleCopySummary()}
              className="h-8 gap-1.5 text-xs font-medium"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied
                ? t('challenges:sprint.signoff.copied')
                : t('challenges:sprint.signoff.copySummary')}
            </Button>
            <Button
              asChild
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs font-medium"
            >
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('share_clicked', {
                    kind: 'track',
                    platform: 'linkedin',
                    slug: sprintId,
                  })
                }
              >
                {t('challenges:sprint.signoff.shareLinkedIn')}
              </a>
            </Button>
            <Button
              asChild
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs font-medium"
            >
              <a
                href={xShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('share_clicked', {
                    kind: 'track',
                    platform: 'x',
                    slug: sprintId,
                  })
                }
              >
                {t('challenges:sprint.signoff.shareX')}
              </a>
            </Button>
          </div>

          {hasGuestProgress && !isAuthenticated && (
            <button
              type="button"
              onClick={onResetGuestProgress}
              className="font-mono text-[11px] text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              {t('challenges:sprint.hub.resetGuestProgress')}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
