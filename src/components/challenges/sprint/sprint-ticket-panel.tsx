import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  GitBranch,
  Lightbulb,
  Terminal,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import type { Challenge } from '../playground/types';
import { ManualTestCaseView } from './manual-test-case-view';

interface SprintTicketPanelProps {
  challenge: Challenge;
  locale: string;
  hasPassed: boolean;
  revealedHintsCount: number;
  onRevealNextHint: () => void;
  onOpenBrowser: () => void;
  hideBrowserCta?: boolean;
}

const SEVERITY_DOT_CLASSES: Record<string, string> = {
  critical: 'bg-brand-error',
  high: 'bg-brand-warning',
  medium: 'bg-muted-foreground',
};

export function SprintTicketPanel({
  challenge,
  locale,
  hasPassed,
  revealedHintsCount,
  onRevealNextHint,
  onOpenBrowser,
  hideBrowserCta = false,
}: SprintTicketPanelProps) {
  const { t } = useTranslation(['challenges']);
  const [tipsOpen, setTipsOpen] = useState(revealedHintsCount > 0);
  const sprint = challenge.sprint;
  if (!sprint) return null;

  const isVerified = hasPassed || Boolean(challenge.isCompleted);
  const hints = challenge.hints ?? [];
  const visibleHints = hints.slice(0, revealedHintsCount);
  const severityDot =
    SEVERITY_DOT_CLASSES[sprint.severity] ?? 'bg-muted-foreground';

  return (
    <div
      data-testid="sprint-ticket-panel"
      className="flex flex-col divide-y divide-workspace-border text-workspace-text"
    >
      {/* Compact metadata strip (Linear-inspired, hairline only) */}
      <div className="space-y-3 pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] text-workspace-muted">
          <span className="font-semibold text-[var(--brand-orange-text)]">
            {sprint.ticketKey}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 font-medium',
              isVerified ? 'text-brand-success' : 'text-workspace-text',
            )}
          >
            {isVerified ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Circle className="h-3 w-3" aria-hidden="true" />
            )}
            {isVerified
              ? t('challenges:sprint.workspace.statusVerified')
              : t('challenges:sprint.workspace.statusOpen')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={cn('h-1.5 w-1.5 rounded-full', severityDot)}
              aria-hidden="true"
            />
            {t(`challenges:sprint.severity.${sprint.severity}`)}
          </span>
          {sprint.prNumber && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-workspace-text">{sprint.prNumber}</span>
            </>
          )}
        </div>

        <p className="text-[15px] leading-6 text-workspace-text">
          {challenge.description}
        </p>

        <dl className="grid gap-x-4 gap-y-2 pt-1 text-xs sm:grid-cols-2">
          <div className="flex items-center gap-2 min-w-0">
            <dt className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-workspace-muted">
              {t('challenges:sprint.workspace.branch')}
            </dt>
            <dd className="inline-flex min-w-0 items-center gap-1 font-mono text-[11px] text-workspace-text truncate">
              <GitBranch className="h-3 w-3 shrink-0 text-workspace-muted" aria-hidden="true" />
              <span className="truncate">{sprint.branchName}</span>
            </dd>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <dt className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-workspace-muted">
              {t('challenges:sprint.workspace.source', 'Source')}
            </dt>
            <dd className="truncate text-workspace-text">
              {sprint.reporter.name}{' '}
              <span className="text-workspace-muted">· {sprint.reporter.role}</span>
            </dd>
          </div>
        </dl>

        <blockquote className="border-l-2 border-brand-orange/50 pl-3.5 text-[13px] leading-6 text-workspace-muted">
          {sprint.contextNote}
        </blockquote>
      </div>

      {/* Optional CI Failure Log */}
      {sprint.failureLog && (
        <div className="py-5 space-y-2">
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
            <Terminal className="h-3 w-3" aria-hidden="true" />
            {t('challenges:sprint.workspace.failureLog')}
          </p>
          <pre className="technical-surface max-h-36 overflow-auto rounded-md border border-workspace-border px-3.5 py-3 font-mono text-[11px] leading-5 text-workspace-text whitespace-pre-wrap break-words">
            {sprint.failureLog}
          </pre>
        </div>
      )}

      {/* Manual Test Case Spec (TestRail-style) or generic repro steps */}
      {sprint.manualTestCase ? (
        <ManualTestCaseView
          challengeSlug={challenge.slug}
          manualTestCase={sprint.manualTestCase}
          onOpenBrowser={onOpenBrowser}
          hideBrowserCta={hideBrowserCta}
        />
      ) : (
        <div className="py-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
              {t('challenges:sprint.workspace.reproSteps')}
            </p>
            {!hideBrowserCta && (
              <button
                type="button"
                onClick={onOpenBrowser}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--brand-orange-text)] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange rounded-sm"
              >
                {t('challenges:sprint.workspace.openBrowser')}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
          <ol className="space-y-2.5">
            {sprint.reproSteps.map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-3 text-[13px] leading-5 text-workspace-text"
              >
                <span className="mt-0.5 shrink-0 font-mono text-[10px] font-medium tabular-nums text-workspace-muted">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Acceptance Criteria checklist */}
      <div className="py-5 space-y-3">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
          {t('challenges:sprint.workspace.acceptanceCriteria')}
        </p>
        <ul className="space-y-2">
          {sprint.acceptanceCriteria.map((criterion, index) => (
            <li
              key={index}
              className="flex items-start gap-2.5 text-[13px] leading-5"
            >
              <span
                className={cn(
                  'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border',
                  isVerified
                    ? 'border-brand-success/40 bg-brand-success/10 text-brand-success'
                    : 'border-workspace-border text-transparent',
                )}
                aria-hidden="true"
              >
                <Check className="h-2.5 w-2.5" />
              </span>
              <span
                className={cn(
                  isVerified ? 'text-workspace-text' : 'text-workspace-muted',
                )}
              >
                {criterion}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Post-pass engineering sign-off note */}
      {isVerified && (
        <div
          data-testid="sprint-pass-note"
          className="py-5"
        >
          <div className="space-y-3 border-l-2 border-brand-success bg-brand-success/5 px-4 py-3.5">
            <div className="space-y-1">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-success">
                {t('challenges:sprint.workspace.postPassTitle')}
              </p>
              <p className="text-[13px] leading-5 text-workspace-text">
                {sprint.passNote}
              </p>
            </div>
            <div>
              {challenge.nextChallenge ? (
                <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-medium">
                  <Link
                    to={LocaleRoutes.practiceDetail}
                    params={localeSlugParams(locale, challenge.nextChallenge.slug)}
                  >
                    {t('challenges:sprint.workspace.nextTicket', {
                      key:
                        challenge.sprintTickets?.find(
                          (item) => item.slug === challenge.nextChallenge?.slug,
                        )?.ticketKey ?? challenge.nextChallenge.title,
                    })}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="sm" className="h-8 gap-1.5 bg-brand-success text-xs font-medium text-white hover:bg-brand-success/90">
                  <Link
                    to={LocaleRoutes.practice}
                    params={localeParams(locale)}
                    search={{ sprint: sprint.sprintId }}
                  >
                    {t('challenges:sprint.workspace.returnToSignoff')}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Collapsible free engineering tips */}
      {hints.length > 0 && (
        <div className="pt-4 pb-2">
          <button
            type="button"
            aria-expanded={tipsOpen}
            onClick={() => setTipsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 py-1 text-left font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted hover:text-workspace-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange rounded-sm"
          >
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              {t('challenges:sprint.workspace.engineeringTips')} ({revealedHintsCount}/{hints.length})
            </span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform',
                tipsOpen && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          {tipsOpen && (
            <div className="mt-3 space-y-2">
              {visibleHints.map((hint, index) => (
                <p
                  key={index}
                  className="border-l border-workspace-border pl-3 text-xs leading-5 text-workspace-muted"
                >
                  <span className="mr-1.5 font-mono text-[10px] font-semibold text-workspace-text">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {hint}
                </p>
              ))}
              {revealedHintsCount < hints.length && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onRevealNextHint}
                  className="h-7 px-2 font-mono text-[11px] text-[var(--brand-orange-text)] hover:bg-brand-orange/10"
                >
                  {t('challenges:sprint.workspace.revealTip', {
                    current: revealedHintsCount + 1,
                    total: hints.length,
                  })}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
