import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Copy,
  FileDiff,
  GitBranch,
  Lightbulb,
  Terminal,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import type { Challenge } from '../playground/types';
import { ManualTestCaseView } from './manual-test-case-view';

export interface SprintTicketPanelProps {
  challenge: Challenge;
  locale: string;
  hasPassed: boolean;
  revealedHintsCount: number;
  onRevealNextHint: () => void;
  onOpenBrowser: () => void;
  hideBrowserCta?: boolean;
  compactHeader?: boolean;
  activeFilePath?: string;
  onOpenArtifact?: (path: string) => void;
  hideStickyPassFooter?: boolean;
  tipsTriggerVersion?: number;
}

const SEVERITY_DOT_CLASSES: Record<string, string> = {
  critical: 'bg-brand-error',
  high: 'bg-brand-warning',
  medium: 'bg-muted-foreground',
};

function getFileName(path: string): string {
  return path.split('/').pop() || path;
}

export function SprintTicketPanel({
  challenge,
  locale,
  hasPassed,
  revealedHintsCount,
  onRevealNextHint,
  onOpenBrowser,
  hideBrowserCta = false,
  compactHeader = false,
  activeFilePath,
  onOpenArtifact,
  hideStickyPassFooter = false,
  tipsTriggerVersion = 0,
}: SprintTicketPanelProps) {
  const { t } = useTranslation(['challenges']);
  const [tipsOpen, setTipsOpen] = useState(revealedHintsCount > 0);
  const [branchCopied, setBranchCopied] = useState(false);
  const tipsSectionRef = useRef<HTMLDivElement>(null);
  const sprint = challenge.sprint;

  useEffect(() => {
    if (revealedHintsCount > 0) {
      setTipsOpen(true);
    }
  }, [revealedHintsCount]);

  useEffect(() => {
    if (tipsTriggerVersion > 0) {
      setTipsOpen(true);
      tipsSectionRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [tipsTriggerVersion]);

  useEffect(() => {
    setBranchCopied(false);
  }, [challenge.slug]);

  if (!sprint) return null;

  const isVerified = hasPassed || Boolean(challenge.isCompleted);
  const hints = challenge.hints ?? [];
  const visibleHints = hints.slice(0, revealedHintsCount);
  const severityDot =
    SEVERITY_DOT_CLASSES[sprint.severity] ?? 'bg-muted-foreground';

  const allFilePaths = Object.keys(challenge.files ?? {});
  const artifactFiles = allFilePaths.filter(
    (path) => path.endsWith('.diff') || path.endsWith('.log'),
  );
  const primaryLogPath = artifactFiles.find((path) => path.endsWith('.log'));
  const primaryLogFileName = primaryLogPath
    ? getFileName(primaryLogPath)
    : undefined;

  const failureSummaryLines = sprint.failureLog
    ? sprint.failureLog
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join('\n')
    : '';

  const totalCriteria = sprint.acceptanceCriteria.length;
  const doneCriteria = isVerified ? totalCriteria : 0;

  const handleCopyBranch = async () => {
    try {
      await navigator.clipboard?.writeText(sprint.branchName);
      setBranchCopied(true);
      window.setTimeout(() => {
        setBranchCopied(false);
      }, 1500);
    } catch {
      setBranchCopied(false);
    }
  };

  return (
    <div
      data-testid="sprint-ticket-panel"
      className="@container flex flex-col divide-y divide-workspace-border text-workspace-text"
    >
      {/* Compact metadata strip (Linear-inspired, hairline only) */}
      <div className="space-y-3 pb-3.5">
        {compactHeader ? (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-workspace-muted">
            <span className="rounded-sm border border-workspace-border bg-workspace-elevated px-1.5 py-0.5 text-[10px] font-medium text-workspace-text">
              {t(`challenges:sprint.types.${sprint.ticketType}`)}
            </span>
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
            <span aria-hidden="true">·</span>
            <span className="font-medium tabular-nums text-[var(--brand-orange-text)]">
              +{challenge.xp} XP
            </span>
          </div>
        ) : (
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
        )}

        <p className="text-[14px] leading-6 text-workspace-text">
          {challenge.description}
        </p>

        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 pt-0.5 text-xs @[420px]:grid-cols-2">
          <div className="flex items-start gap-2 min-w-0">
            <dt className="mt-0.5 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-workspace-muted">
              {t('challenges:sprint.workspace.branch')}
            </dt>
            <dd className="flex min-w-0 flex-1 items-start gap-1.5 font-mono text-[11px] text-workspace-text">
              <GitBranch
                className="mt-0.5 h-3 w-3 shrink-0 text-workspace-muted"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words leading-4">
                {sprint.branchName}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyBranch()}
                aria-label={
                  branchCopied
                    ? t('challenges:sprint.workstation.branchCopied', 'Branch copied')
                    : t('challenges:sprint.workstation.copyBranch', 'Copy branch name')
                }
                title={
                  branchCopied
                    ? t('challenges:sprint.workstation.branchCopied', 'Branch copied')
                    : t('challenges:sprint.workstation.copyBranch', 'Copy branch name')
                }
                className="mt-0.5 shrink-0 rounded-sm p-0.5 text-workspace-muted transition-colors hover:bg-workspace-elevated hover:text-workspace-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
              >
                {branchCopied ? (
                  <Check className="h-3 w-3 text-brand-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            </dd>
          </div>
          <div className="flex items-start gap-2 min-w-0">
            <dt className="mt-0.5 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-workspace-muted">
              {t('challenges:sprint.workspace.source', 'Source')}
            </dt>
            <dd className="min-w-0 break-words leading-4 text-workspace-text">
              {sprint.reporter.name}{' '}
              <span className="text-workspace-muted">
                · {sprint.reporter.role}
              </span>
            </dd>
          </div>
        </dl>

        <blockquote className="border-l-2 border-brand-orange/50 pl-3 text-[13px] leading-5.5 text-workspace-muted">
          {sprint.contextNote}
        </blockquote>
      </div>

      {/* Clickable Artifacts Bar (.diff / .log) */}
      {artifactFiles.length > 0 && onOpenArtifact && (
        <div className="py-3 space-y-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
            {t('challenges:sprint.workstation.artifacts', 'Artifacts')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {artifactFiles.map((path) => {
              const fileName = getFileName(path);
              const isDiff = path.endsWith('.diff');
              const isActive = activeFilePath === path;
              const openLabel = t('challenges:sprint.workstation.openFile', {
                file: fileName,
                defaultValue: 'Open {{file}}',
              });

              return (
                <button
                  key={path}
                  type="button"
                  data-testid={`sprint-artifact-chip-${fileName}`}
                  onClick={() => onOpenArtifact(path)}
                  aria-label={openLabel}
                  title={openLabel}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
                    isActive
                      ? 'border-brand-orange/60 bg-workspace-elevated text-workspace-text'
                      : 'border-workspace-border bg-workspace-background text-workspace-muted hover:border-brand-orange/40 hover:text-workspace-text',
                  )}
                >
                  {isDiff ? (
                    <FileDiff
                      className={cn(
                        'h-3 w-3 shrink-0',
                        compactHeader ? 'text-[#93c5fd]' : 'text-sky-700',
                      )}
                      aria-hidden="true"
                    />
                  ) : (
                    <Terminal
                      className={cn(
                        'h-3 w-3 shrink-0',
                        compactHeader ? 'text-[#fcd34d]' : 'text-amber-700',
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <span>{fileName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional CI Failure Log — de-duplicated when a .log artifact exists, preserved unwrapped otherwise (e.g. TME-103) */}
      {sprint.failureLog && (
        <div className="py-3.5 space-y-2">
          {primaryLogPath && primaryLogFileName ? (
            <button
              type="button"
              data-testid="sprint-failure-summary-card"
              onClick={() => onOpenArtifact?.(primaryLogPath)}
              className="group block w-full rounded-md border border-brand-error/30 bg-brand-error/10 px-3 py-2.5 text-left transition-colors hover:border-brand-error/50 hover:bg-brand-error/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
            >
              <span
                className={cn(
                  'flex items-center justify-between gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]',
                  compactHeader ? 'text-[#fca5a5]' : 'text-brand-error',
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {t('challenges:sprint.workspace.failureLog')}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium normal-case tracking-normal text-workspace-text group-hover:text-brand-orange">
                  {t('challenges:sprint.workstation.openFile', {
                    file: primaryLogFileName,
                    defaultValue: 'Open {{file}}',
                  })}
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </span>
              </span>
              <span className="mt-1.5 line-clamp-2 block font-mono text-[11px] leading-4.5 text-workspace-text/90 whitespace-pre-wrap break-words">
                {failureSummaryLines}
              </span>
            </button>
          ) : (
            <>
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
                <Terminal className="h-3 w-3" aria-hidden="true" />
                {t('challenges:sprint.workspace.failureLog')}
              </p>
              <pre className="technical-surface rounded-md border border-brand-warning/30 bg-brand-warning/10 px-3 py-2.5 font-mono text-[11px] leading-5 text-workspace-text whitespace-pre-wrap break-words">
                {sprint.failureLog}
              </pre>
            </>
          )}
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
        <div className="py-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
              {t('challenges:sprint.workspace.reproSteps')}
            </p>
            {!hideBrowserCta && (
              <button
                type="button"
                onClick={onOpenBrowser}
                className="inline-flex items-center gap-1 rounded-sm font-mono text-[11px] font-medium text-[var(--brand-orange-text)] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
              >
                {t('challenges:sprint.workspace.openBrowser')}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
          <ol className="space-y-2">
            {sprint.reproSteps.map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 text-[13px] leading-5 text-workspace-text"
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
      <div className="py-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
            {t('challenges:sprint.workspace.acceptanceCriteria')}
          </p>
          <span
            className={cn(
              'rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums leading-none',
              isVerified
                ? 'border-brand-success/40 bg-brand-success/15 text-[#8ee6bf]'
                : 'border-workspace-border bg-workspace-elevated text-workspace-muted',
            )}
          >
            {t('challenges:sprint.workstation.acceptanceProgress', {
              done: doneCriteria,
              total: totalCriteria,
              defaultValue: '{{done}}/{{total}}',
            })}
          </span>
        </div>
        <ul className="space-y-1.5">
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

      {/* Inline post-pass engineering sign-off note (when sticky footer is not rendered by workstation shell) */}
      {isVerified && !hideStickyPassFooter && (
        <div data-testid="sprint-pass-note" className="py-3.5">
          <div className="space-y-3 border-l-2 border-brand-success bg-brand-success/5 px-4 py-3">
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
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 text-xs font-medium"
                >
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
                <Button
                  asChild
                  size="sm"
                  className="h-8 gap-1.5 bg-brand-success text-xs font-medium text-white hover:bg-brand-success/90"
                >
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
        <div ref={tipsSectionRef} className="pt-3.5 pb-2">
          <button
            type="button"
            aria-expanded={tipsOpen}
            onClick={() => setTipsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 rounded-sm py-1 text-left font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted hover:text-workspace-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-[#fcd34d]" aria-hidden="true" />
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
            <div className="mt-2.5 space-y-2">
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
