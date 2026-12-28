import { Link } from '@tanstack/react-router';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Globe,
  Lightbulb,
  Loader2,
  Play,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { ConsoleOutput } from '../console-output';
import type { Challenge, PlaygroundState } from '../playground/types';
import { VerificationGateResults } from './verification-gate-results';

export interface SprintTraceRunnerProps {
  challenge: Challenge;
  state: PlaygroundState;
  onRevealNextHint?: () => void;
  onRequestSolution?: () => void;
  onApplySolution?: (solution: string) => void;
  isLoadingSolution?: boolean;
  onSubmit?: () => void;
  onRunCode?: () => void;
  isAuthenticated?: boolean;
  isSubmitting?: boolean;
}

type DockTab = 'checks' | 'trace' | 'network' | 'console';

const DOCK_TAB_ORDER: readonly DockTab[] = [
  'checks',
  'trace',
  'network',
  'console',
];

function renderFormattedError(errorText: string) {
  const lines = errorText.split(/\r?\n/);
  return lines.map((line, index) => {
    const trimmed = line.trimStart();
    const isExpected = trimmed.startsWith('Expected:') || trimmed.startsWith('Expected ');
    const isReceived = trimmed.startsWith('Received:') || trimmed.startsWith('Received ');

    return (
      <span
        key={index}
        className={cn(
          'block',
          isExpected && 'text-[#8ee6bf]',
          isReceived && 'text-[#fca5a5]',
        )}
      >
        {line || ' '}
      </span>
    );
  });
}

export function SprintTraceRunner({
  challenge,
  state,
  onRevealNextHint,
  onRequestSolution,
  onApplySolution,
  isLoadingSolution = false,
  onSubmit,
  onRunCode,
  isAuthenticated = false,
  isSubmitting = false,
}: SprintTraceRunnerProps) {
  const { t } = useTranslation(['challenges']);
  const tabsId = useId();
  const [activeTab, setActiveTab] = useState<DockTab>('checks');
  const tabRefs = useRef<Map<DockTab, HTMLButtonElement>>(new Map());

  const {
    isRunning,
    testResults,
    traceSteps,
    networkLogs,
    consoleLogs,
    setConsoleLogs,
    verificationGateSummary,
    failedAttempts,
    revealedHintsCount,
    lastTestNames,
    hasRevealedSolution,
    locale,
  } = state;

  const hints = challenge.hints ?? [];
  const hintsCount = hints.length;
  const revealedHints = hints.slice(0, revealedHintsCount);
  const primaryResult = testResults[0];
  const hasRun = testResults.length > 0 || Boolean(verificationGateSummary);
  const overallPassed = verificationGateSummary
    ? verificationGateSummary.passed
    : Boolean(primaryResult?.passed);
  const isPassed = hasRun && overallPassed;

  const primarySpecPath =
    challenge.editableFiles?.[0] ??
    Object.keys(challenge.files ?? {}).find(
      (path) => path.endsWith('.spec.ts') || path.endsWith('.spec.js'),
    );
  const specFileName = primarySpecPath
    ? primarySpecPath.replace(/^\//, '')
    : challenge.slug;

  const executionTimeMs = verificationGateSummary
    ? verificationGateSummary.totalExecutionTime
    : primaryResult?.executionTime;

  const assertionSteps = traceSteps.filter((step) => step.kind === 'assertion');
  const passedAssertionsCount = assertionSteps.filter((step) => step.passed).length;
  const passedStepsCount = traceSteps.filter((step) => step.passed).length;
  const verifiedSteps =
    assertionSteps.length > 0 ? assertionSteps : traceSteps;
  const failingStep = traceSteps.find((step) => !step.passed);

  const testTitleDisplay =
    lastTestNames.length > 0 ? lastTestNames.join(' · ') : specFileName;

  const nextTicketKey = challenge.nextChallenge
    ? (challenge.sprintTickets?.find(
        (item) => item.slug === challenge.nextChallenge?.slug,
      )?.ticketKey ?? challenge.nextChallenge.title)
    : undefined;
  const sprintId = challenge.sprint?.sprintId;
  const xpAward = hasRevealedSolution ? 0 : challenge.xp;
  const runButtonLabel = challenge.verificationGate
    ? t('challenges:sprint.workstation.runCiGate', 'Run CI Gate')
    : t('challenges:sprint.workstation.runPlaywright', 'Run Playwright');

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    tabId: DockTab,
  ) => {
    const currentIndex = DOCK_TAB_ORDER.indexOf(tabId);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % DOCK_TAB_ORDER.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex =
        (currentIndex - 1 + DOCK_TAB_ORDER.length) % DOCK_TAB_ORDER.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = DOCK_TAB_ORDER.length - 1;
    }

    if (nextIndex === null) return;
    const nextTab = DOCK_TAB_ORDER[nextIndex];
    if (!nextTab) return;

    event.preventDefault();
    setActiveTab(nextTab);
    tabRefs.current.get(nextTab)?.focus();
  };

  const setTabRef = (tabId: DockTab) => (node: HTMLButtonElement | null) => {
    if (node) {
      tabRefs.current.set(tabId, node);
    } else {
      tabRefs.current.delete(tabId);
    }
  };

  return (
    <div
      data-testid="sprint-trace-runner"
      className="flex h-full min-h-0 flex-col border-t border-workspace-border bg-[#141615] text-workspace-text"
    >
      {/* Dock Tabs */}
      <div
        role="tablist"
        aria-label={t('challenges:playground.results', 'Results')}
        className="flex h-9 shrink-0 items-center gap-1 overflow-x-auto border-b border-workspace-border bg-workspace-panel px-2 no-scrollbar"
      >
        <button
          ref={setTabRef('checks')}
          id={`${tabsId}-tab-checks`}
          type="button"
          role="tab"
          aria-selected={activeTab === 'checks'}
          tabIndex={activeTab === 'checks' ? 0 : -1}
          data-testid="sprint-trace-tab-checks"
          onClick={() => setActiveTab('checks')}
          onKeyDown={(event) => handleTabKeyDown(event, 'checks')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-orange',
            activeTab === 'checks'
              ? 'border-brand-orange text-workspace-text'
              : 'border-transparent text-workspace-muted hover:text-workspace-text',
          )}
        >
          {hasRun ? (
            overallPassed ? (
              <CheckCircle2
                className="h-3.5 w-3.5 text-brand-success"
                aria-hidden="true"
              />
            ) : (
              <XCircle
                className="h-3.5 w-3.5 text-brand-error"
                aria-hidden="true"
              />
            )
          ) : (
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{t('challenges:sprint.workstation.tabs.checks', 'CI Checks')}</span>
        </button>

        <button
          ref={setTabRef('trace')}
          id={`${tabsId}-tab-trace`}
          type="button"
          role="tab"
          aria-selected={activeTab === 'trace'}
          tabIndex={activeTab === 'trace' ? 0 : -1}
          data-testid="sprint-trace-tab-trace"
          onClick={() => setActiveTab('trace')}
          onKeyDown={(event) => handleTabKeyDown(event, 'trace')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-orange',
            activeTab === 'trace'
              ? 'border-brand-orange text-workspace-text'
              : 'border-transparent text-workspace-muted hover:text-workspace-text',
          )}
        >
          <span>{t('challenges:sprint.workstation.tabs.trace', 'Step Trace')}</span>
          {traceSteps.length > 0 && (
            <span className="rounded-sm bg-workspace-elevated px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-workspace-muted">
              {traceSteps.length}
            </span>
          )}
        </button>

        <button
          ref={setTabRef('network')}
          id={`${tabsId}-tab-network`}
          type="button"
          role="tab"
          aria-selected={activeTab === 'network'}
          tabIndex={activeTab === 'network' ? 0 : -1}
          data-testid="sprint-trace-tab-network"
          onClick={() => setActiveTab('network')}
          onKeyDown={(event) => handleTabKeyDown(event, 'network')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-orange',
            activeTab === 'network'
              ? 'border-brand-orange text-workspace-text'
              : 'border-transparent text-workspace-muted hover:text-workspace-text',
          )}
        >
          <Globe className="h-3 w-3" aria-hidden="true" />
          <span>{t('challenges:sprint.workstation.tabs.network', 'Network')}</span>
          {networkLogs.length > 0 && (
            <span className="rounded-sm bg-workspace-elevated px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-workspace-muted">
              {networkLogs.length}
            </span>
          )}
        </button>

        <button
          ref={setTabRef('console')}
          id={`${tabsId}-tab-console`}
          type="button"
          role="tab"
          aria-selected={activeTab === 'console'}
          tabIndex={activeTab === 'console' ? 0 : -1}
          data-testid="sprint-trace-tab-console"
          onClick={() => setActiveTab('console')}
          onKeyDown={(event) => handleTabKeyDown(event, 'console')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-orange',
            activeTab === 'console'
              ? 'border-brand-orange text-workspace-text'
              : 'border-transparent text-workspace-muted hover:text-workspace-text',
          )}
        >
          <Terminal className="h-3 w-3" aria-hidden="true" />
          <span>{t('challenges:sprint.workstation.tabs.console', 'Console')}</span>
          {consoleLogs.length > 0 && (
            <span className="rounded-sm bg-workspace-elevated px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-workspace-muted">
              {consoleLogs.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Body */}
      <div
        role="tabpanel"
        aria-labelledby={`${tabsId}-tab-${activeTab}`}
        className="min-h-0 flex-1 overflow-auto"
      >
        {isRunning ? (
          <div
            role="status"
            aria-live="polite"
            className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center font-mono text-xs text-workspace-muted"
          >
            <div className="flex items-center gap-2">
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none text-brand-orange"
                aria-hidden="true"
              />
              <span className="text-workspace-text">
                {t(
                  'challenges:sprint.workstation.runningSpec',
                  'Executing Playwright spec in sandbox...',
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-workspace-muted">
              <span className="rounded-sm border border-workspace-border bg-workspace-panel px-1.5 py-0.5">
                {specFileName}
              </span>
              {challenge.verificationGate && (
                <span className="rounded-sm border border-workspace-border bg-workspace-panel px-1.5 py-0.5">
                  {challenge.verificationGate.mode === 'red_green'
                    ? t('challenges:sprint.gate.redGreen')
                    : t('challenges:sprint.gate.resilienceAb')}
                </span>
              )}
            </div>
          </div>
        ) : activeTab === 'checks' ? (
          !hasRun ? (
            /* State 1: Idle — Compact Spec & Gate Overview */
            <div className="divide-y divide-workspace-border">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-workspace-panel/30">
                <div className="flex min-w-0 items-center gap-2">
                  <Activity
                    className="h-3.5 w-3.5 shrink-0 text-workspace-muted"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[11px] font-medium text-workspace-text">
                    {t('challenges:sprint.dock.pendingChecks', 'Pending checks')}
                  </span>
                  <code className="truncate rounded-sm border border-workspace-border bg-workspace-elevated px-1.5 py-0.5 font-mono text-[10px] text-workspace-muted">
                    {specFileName}
                  </code>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-sm border border-workspace-border bg-[#171918] px-1.5 py-0.5 font-mono text-[10px] text-workspace-muted">
                    {t('challenges:sprint.dock.runShortcutHint', 'Ctrl/⌘ + Enter to run')}
                  </span>
                  {onRunCode && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={onRunCode}
                      className="h-6 gap-1 rounded-sm border-workspace-border bg-workspace-elevated px-2 font-mono text-[10px] text-workspace-text hover:border-brand-orange/60 hover:bg-workspace-border/40"
                    >
                      <Play className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>{runButtonLabel}</span>
                    </Button>
                  )}
                </div>
              </div>

              {challenge.verificationGate ? (
                <div className="px-3.5 py-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
                      {t('challenges:sprint.gate.title')}
                    </span>
                    <span className="font-mono text-[10px] text-workspace-muted">
                      {challenge.verificationGate.mode === 'red_green'
                        ? t('challenges:sprint.gate.redGreen')
                        : t('challenges:sprint.gate.resilienceAb')}
                    </span>
                  </div>
                  <ol className="space-y-1.5">
                    {challenge.verificationGate.stages.map((stage, index) => (
                      <li
                        key={stage.id}
                        className="flex items-center justify-between gap-2 rounded-sm border border-workspace-border/70 bg-workspace-panel/40 px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="text-[10px] tabular-nums text-[#6e716a]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <Circle
                            className="h-3 w-3 shrink-0 text-workspace-muted"
                            aria-hidden="true"
                          />
                          <span className="truncate text-workspace-text">
                            {stage.label}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-sm border border-workspace-border bg-[#171918] px-1.5 py-0.5 text-[10px] text-workspace-muted">
                          {stage.expectedOutcome === 'fail'
                            ? t('challenges:sprint.gate.expectedFail')
                            : t('challenges:sprint.gate.expectedPass')}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="px-3.5 py-3">
                  <p className="font-mono text-[11px] leading-relaxed text-workspace-muted">
                    {t(
                      'challenges:sprint.workstation.idlePrompt',
                      'Run Playwright (Ctrl/Cmd + Enter) to execute this spec against the live sandbox and inspect trace + network telemetry.',
                    )}
                  </p>
                </div>
              )}
            </div>
          ) : overallPassed ? (
            /* State 3: Pass — Rich Studio Pass Summary & Inline Progression */
            <div
              data-testid="sprint-ci-pass-summary"
              className="flex min-h-full flex-col justify-between divide-y divide-workspace-border"
            >
              <div className="divide-y divide-workspace-border">
                {/* Pass Header & Telemetry Pills */}
                <div
                  role="status"
                  aria-live="polite"
                  className="space-y-2 bg-brand-success/10 px-3.5 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-brand-success"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold text-[#8ee6bf]">
                        {t(
                          'challenges:sprint.workstation.specPassed',
                          'PASS — Ready for QA Gate approval',
                        )}
                      </span>
                    </div>
                    {executionTimeMs !== undefined && (
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] tabular-nums text-workspace-muted">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {executionTimeMs}ms
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="min-w-0 truncate font-mono text-[11px] text-workspace-text">
                      {testTitleDisplay}
                    </code>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {assertionSteps.length > 0 && (
                        <span className="rounded-sm border border-brand-success/30 bg-brand-success/15 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#8ee6bf]">
                          {t('challenges:sprint.dock.assertionsSummary', {
                            passed: passedAssertionsCount,
                            total: assertionSteps.length,
                          })}
                        </span>
                      )}
                      {traceSteps.length > 0 && (
                        <span className="rounded-sm border border-workspace-border bg-workspace-panel/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-workspace-muted">
                          {t('challenges:sprint.dock.stepsSummary', {
                            passed: passedStepsCount,
                            total: traceSteps.length,
                          })}
                        </span>
                      )}
                      {networkLogs.length > 0 && (
                        <span className="rounded-sm border border-workspace-border bg-workspace-panel/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-workspace-muted">
                          {t('challenges:sprint.dock.requestsSummary', {
                            count: networkLogs.length,
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Verification Gate Stages (Red->Green / Build A/B) */}
                {verificationGateSummary && (
                  <VerificationGateResults summary={verificationGateSummary} />
                )}

                {/* Verified Assertions Checklist derived from traceSteps */}
                {verifiedSteps.length > 0 && (
                  <div className="space-y-1.5 px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-workspace-muted">
                        {t(
                          'challenges:sprint.dock.verifiedAssertions',
                          'Verified assertions',
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('trace')}
                        className="inline-flex items-center gap-1 rounded-sm font-mono text-[10px] text-workspace-muted transition-colors hover:text-workspace-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                      >
                        <span>
                          {t('challenges:sprint.dock.inspectAllSteps', {
                            count: traceSteps.length,
                          })}
                        </span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    <ul className="space-y-1">
                      {verifiedSteps.map((step) => (
                        <li
                          key={step.id}
                          className="flex items-start gap-2 font-mono text-[11px] leading-5"
                        >
                          <CheckCircle2
                            className="mt-1 h-3 w-3 shrink-0 text-brand-success"
                            aria-hidden="true"
                          />
                          <code className="min-w-0 flex-1 break-all text-[#e4e3dc]">
                            {step.label}
                          </code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Pass Note Summary */}
                {challenge.sprint?.passNote && (
                  <div className="px-3.5 py-2.5">
                    <p className="border-l-2 border-brand-success/60 bg-brand-success/[0.04] py-1.5 pl-3 pr-2 text-xs leading-5 text-workspace-muted">
                      {challenge.sprint.passNote}
                    </p>
                  </div>
                )}
              </div>

              {/* Inline Progression Bar: Approve QA Gate + Guest-Friendly Next Ticket / Sign-Off */}
              <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-t border-workspace-border bg-workspace-panel/95 px-3.5 py-2.5 backdrop-blur-xs">
                <Button
                  type="button"
                  size="sm"
                  data-testid="sprint-ci-approve-btn"
                  disabled={!isPassed || isSubmitting}
                  onClick={() => onSubmit?.()}
                  className="h-7 gap-1.5 rounded-sm bg-brand-success px-3 font-mono text-[11px] font-medium text-white hover:bg-brand-success/90 disabled:opacity-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t('challenges:sprint.workstation.approveGate', 'Approve QA Gate')}
                  </span>
                  {isAuthenticated && !challenge.isCompleted && xpAward > 0 && (
                    <span className="ml-0.5 rounded-xs bg-black/20 px-1 py-0.2 text-[10px] tabular-nums">
                      +{xpAward} XP
                    </span>
                  )}
                </Button>

                {challenge.nextChallenge ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1.5 rounded-sm border-workspace-border bg-workspace-elevated px-2.5 font-mono text-[11px] font-medium text-workspace-text hover:border-brand-success/50 hover:bg-workspace-border/50"
                  >
                    <Link
                      data-testid="sprint-ci-next-ticket-link"
                      to={LocaleRoutes.practiceDetail}
                      params={localeSlugParams(locale, challenge.nextChallenge.slug)}
                    >
                      <span>
                        {t('challenges:sprint.workstation.nextTicketShort', {
                          key: nextTicketKey ?? challenge.nextChallenge.title,
                        })}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : sprintId ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1.5 rounded-sm border-brand-success/40 bg-brand-success/10 px-2.5 font-mono text-[11px] font-medium text-[#8ee6bf] hover:bg-brand-success/20"
                  >
                    <Link
                      data-testid="sprint-ci-next-ticket-link"
                      to={LocaleRoutes.practice}
                      params={localeParams(locale)}
                      search={{ sprint: sprintId }}
                    >
                      <span>
                        {t(
                          'challenges:sprint.workstation.signoffShort',
                          'Release Sign-Off',
                        )}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            /* State 4: Fail — Failing Step Callout, Diff Output, Gate Breakdown & Inline Coaching */
            <div className="divide-y divide-workspace-border">
              {/* Fail Header Strip */}
              <div
                role="status"
                aria-live="polite"
                className="flex flex-wrap items-center justify-between gap-2 bg-brand-error/10 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <XCircle
                    className="h-4 w-4 shrink-0 text-brand-error"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block font-mono text-xs font-semibold text-[#fca5a5]">
                      {t(
                        'challenges:sprint.workstation.specFailed',
                        'FAIL — Assertion or policy check failed',
                      )}
                    </span>
                    {lastTestNames.length > 0 && (
                      <code className="block truncate font-mono text-[10px] text-workspace-muted">
                        {testTitleDisplay}
                      </code>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {traceSteps.length > 0 && (
                    <span className="rounded-sm border border-workspace-border bg-workspace-panel/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-workspace-muted">
                      {t('challenges:sprint.dock.stepsSummary', {
                        passed: passedStepsCount,
                        total: traceSteps.length,
                      })}
                    </span>
                  )}
                  {executionTimeMs !== undefined && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-workspace-muted">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {executionTimeMs}ms
                    </span>
                  )}
                  {traceSteps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('trace')}
                      className="inline-flex items-center gap-1 rounded-sm border border-workspace-border bg-workspace-elevated px-2 py-0.5 font-mono text-[10px] text-workspace-text hover:border-brand-orange/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                    >
                      <span>
                        {t('challenges:sprint.dock.jumpToTrace', 'Jump to Step Trace')}
                      </span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {verificationGateSummary && (
                <VerificationGateResults summary={verificationGateSummary} />
              )}

              {/* Failing Step Callout & Formatted Error Output */}
              {(failingStep || (!verificationGateSummary && primaryResult?.error)) && (
                <div className="space-y-2.5 p-3.5">
                  {failingStep && (
                    <div className="space-y-1 rounded-sm border border-brand-error/30 bg-brand-error/10 px-3 py-2">
                      <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#fca5a5]">
                        {t('challenges:sprint.dock.failingStep', 'Failing step')}
                      </span>
                      <code className="block break-all font-mono text-[11px] text-[#e4e3dc]">
                        {failingStep.label}
                      </code>
                      {failingStep.error &&
                        failingStep.error !== primaryResult?.error && (
                          <p className="font-mono text-[11px] leading-5 text-[#fca5a5] break-words">
                            {failingStep.error}
                          </p>
                        )}
                    </div>
                  )}

                  {!verificationGateSummary && primaryResult?.error && (
                    <pre className="overflow-x-auto rounded-sm border border-brand-error/30 bg-[#171918] p-3 font-mono text-[11px] leading-5 text-[#fca5a5] whitespace-pre-wrap break-words">
                      {renderFormattedError(primaryResult.error)}
                    </pre>
                  )}
                </div>
              )}

              {/* Inline Revealed Tips */}
              {revealedHints.length > 0 && (
                <div className="space-y-1.5 bg-workspace-panel/30 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#fcd34d]">
                    <Lightbulb className="h-3 w-3" aria-hidden="true" />
                    {t('challenges:sprint.workspace.engineeringTips', 'Engineering tips')} (
                    {revealedHints.length}/{hintsCount})
                  </span>
                  <ul className="space-y-1.5">
                    {revealedHints.map((hint, index) => (
                      <li
                        key={index}
                        className="border-l border-workspace-border pl-2.5 text-xs leading-5 text-workspace-muted"
                      >
                        <span className="mr-1.5 font-mono text-[10px] font-semibold text-workspace-text">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {hint}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Contextual help after failed attempts */}
              {failedAttempts >= 1 &&
                ((onRevealNextHint && revealedHintsCount < hintsCount) ||
                  (onRequestSolution &&
                    failedAttempts >= 2 &&
                    !state.revealedSolution)) && (
                  <div className="flex flex-wrap items-center gap-2 bg-workspace-panel/50 px-3.5 py-2.5">
                    {onRevealNextHint && revealedHintsCount < hintsCount && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onRevealNextHint}
                        className="h-7 gap-1.5 border-workspace-border bg-workspace-elevated font-mono text-[11px] text-workspace-text hover:bg-workspace-border/50"
                      >
                        <Lightbulb
                          className="h-3 w-3 text-[#fcd34d]"
                          aria-hidden="true"
                        />
                        {t('challenges:sprint.workspace.revealTip', {
                          current: revealedHintsCount + 1,
                          total: hintsCount,
                        })}
                      </Button>
                    )}
                    {onRequestSolution &&
                      failedAttempts >= 2 &&
                      !state.revealedSolution && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isLoadingSolution}
                          onClick={onRequestSolution}
                          className="h-7 font-mono text-[11px] text-workspace-muted hover:text-workspace-text"
                        >
                          {t('challenges:hints.showSolution', 'View reference patch')}
                        </Button>
                      )}
                  </div>
                )}

              {state.revealedSolution && (
                <div
                  data-testid="sprint-revealed-solution"
                  className="space-y-2 border-t border-workspace-border bg-[#111312] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-workspace-muted">
                      {t('challenges:hints.solutionTitle', 'Reference patch')}
                    </span>
                    {onApplySolution && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onApplySolution(state.revealedSolution ?? '')}
                        className="h-6 border-workspace-border bg-workspace-elevated px-2 font-mono text-[10px] text-workspace-text hover:border-brand-orange/60"
                      >
                        {t('challenges:hints.applySolution', 'Apply')}
                      </Button>
                    )}
                  </div>
                  <pre className="max-h-44 overflow-auto rounded-sm border border-workspace-border bg-[#171918] p-3 font-mono text-[11px] leading-5 text-[#e4e3dc]">
                    {state.revealedSolution}
                  </pre>
                </div>
              )}
            </div>
          )
        ) : activeTab === 'trace' ? (
          traceSteps.length === 0 ? (
            <p className="p-4 font-mono text-xs text-workspace-muted">
              {t(
                'challenges:sprint.workstation.emptyTrace',
                'No runtime steps recorded yet. Run the spec to capture Playwright actions and assertions.',
              )}
            </p>
          ) : (
            <ol className="divide-y divide-workspace-border/70 font-mono text-[11px]">
              {traceSteps.map((step, index) => (
                <li
                  key={step.id}
                  className={cn(
                    'flex flex-col gap-1 px-3 py-2',
                    !step.passed && 'bg-brand-error/10',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 shrink-0 text-right tabular-nums text-[#6e716a]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {step.passed ? (
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-error"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={cn(
                        'shrink-0 rounded-sm border px-1 py-0 text-[9px] font-semibold uppercase tracking-[0.08em]',
                        step.kind === 'assertion'
                          ? 'border-[#60a5fa]/30 bg-[#1e2631] text-[#93c5fd]'
                          : 'border-workspace-border bg-workspace-elevated text-workspace-muted',
                      )}
                    >
                      {step.kind === 'assertion' ? 'EXP' : 'ACT'}
                    </span>
                    <code className="min-w-0 flex-1 break-all text-[#e4e3dc]">
                      {step.label}
                    </code>
                  </div>
                  {step.error && (
                    <p className="pl-12 text-[11px] leading-relaxed text-[#fca5a5] break-words">
                      {step.error}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )
        ) : activeTab === 'network' ? (
          networkLogs.length === 0 ? (
            <p className="p-4 font-mono text-xs text-workspace-muted">
              {t(
                'challenges:sprint.workstation.emptyNetwork',
                'No HTTP requests intercepted during the last run.',
              )}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="border-b border-workspace-border bg-workspace-panel/70 text-[10px] uppercase tracking-[0.12em] text-workspace-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      {t('challenges:sprint.dock.networkMethod', 'Method')}
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      {t('challenges:sprint.dock.networkStatus', 'Status')}
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      {t('challenges:sprint.dock.networkPath', 'Path')}
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      {t('challenges:sprint.dock.networkSource', 'Source')}
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      {t('challenges:sprint.dock.networkPayload', 'Payload')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-workspace-border/70">
                  {networkLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-white/[0.02]">
                      <td className="px-3 py-2 text-[#e4e3dc]">{entry.method}</td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            'inline-flex rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                            entry.status >= 400
                              ? 'border-brand-error/40 bg-brand-error/15 text-[#fca5a5]'
                              : 'border-brand-success/40 bg-brand-success/15 text-[#8ee6bf]',
                          )}
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-[#e4e3dc]">
                        {entry.url}
                      </td>
                      <td className="px-3 py-2">
                        <span className="rounded-sm border border-workspace-border bg-workspace-elevated px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] text-workspace-muted">
                          {entry.mocked ? 'page.route' : 'network'}
                        </span>
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-2 text-workspace-muted">
                        {entry.responsePreview || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <ConsoleOutput
            logs={consoleLogs}
            onClear={() => setConsoleLogs([])}
            compact
            className="h-full"
          />
        )}
      </div>
    </div>
  );
}
