import {
  Activity,
  CheckCircle2,
  Clock,
  Globe,
  Lightbulb,
  Loader2,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ConsoleOutput } from '../console-output';
import type { Challenge, PlaygroundState } from '../playground/types';
import { VerificationGateResults } from './verification-gate-results';

interface SprintTraceRunnerProps {
  challenge: Challenge;
  state: PlaygroundState;
  onRevealNextHint?: () => void;
  onRequestSolution?: () => void;
  onApplySolution?: (solution: string) => void;
  isLoadingSolution?: boolean;
}

type DockTab = 'checks' | 'trace' | 'network' | 'console';

export function SprintTraceRunner({
  challenge,
  state,
  onRevealNextHint,
  onRequestSolution,
  onApplySolution,
  isLoadingSolution = false,
}: SprintTraceRunnerProps) {
  const { t } = useTranslation(['challenges']);
  const [activeTab, setActiveTab] = useState<DockTab>('checks');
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
  } = state;

  const hintsCount = challenge.hints?.length ?? 0;
  const primaryResult = testResults[0];
  const hasRun = testResults.length > 0 || Boolean(verificationGateSummary);
  const overallPassed = verificationGateSummary
    ? verificationGateSummary.passed
    : Boolean(primaryResult?.passed);

  return (
    <div
      data-testid="sprint-trace-runner"
      className="flex h-full min-h-0 flex-col border-t border-workspace-border bg-[#141615] text-workspace-text"
    >
      {/* Dock Tabs */}
      <div className="flex h-9 shrink-0 items-center gap-1 overflow-x-auto border-b border-workspace-border bg-workspace-panel px-2 no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('checks')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors',
            activeTab === 'checks'
              ? 'border-brand-orange text-workspace-text'
              : 'border-transparent text-workspace-muted hover:text-workspace-text',
          )}
        >
          {hasRun ? (
            overallPassed ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-brand-success" aria-hidden="true" />
            ) : (
              <XCircle className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
            )
          ) : (
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{t('challenges:sprint.workstation.tabs.checks', 'CI Checks')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('trace')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors',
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
          type="button"
          onClick={() => setActiveTab('network')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors',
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
          type="button"
          onClick={() => setActiveTab('console')}
          className={cn(
            'inline-flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors',
            activeTab === 'console'
              ? 'border-brand-orange text-workspace-text'
              : 'border-transparent text-workspace-muted hover:text-workspace-text',
          )}
        >
          <Terminal className="h-3 w-3" aria-hidden="true" />
          <span>{t('challenges:playground.console')}</span>
          {consoleLogs.length > 0 && (
            <span className="rounded-sm bg-workspace-elevated px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-workspace-muted">
              {consoleLogs.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Body */}
      <div className="min-h-0 flex-1 overflow-auto">
        {isRunning ? (
          <div className="flex h-full items-center justify-center gap-2 font-mono text-xs text-workspace-muted">
            <Loader2 className="h-4 w-4 animate-spin text-brand-orange" aria-hidden="true" />
            <span>
              {t('challenges:sprint.workstation.runningSpec', 'Executing Playwright spec in sandbox...')}
            </span>
          </div>
        ) : activeTab === 'checks' ? (
          <div className="divide-y divide-workspace-border">
            {verificationGateSummary && (
              <VerificationGateResults summary={verificationGateSummary} />
            )}

            {!hasRun ? (
              <div className="flex flex-col items-start gap-2 p-4 font-mono text-xs text-workspace-muted">
                <p>
                  {t(
                    'challenges:sprint.workstation.idlePrompt',
                    'Run Playwright (Ctrl/Cmd + Enter) to execute this spec against the live sandbox and inspect trace + network telemetry.',
                  )}
                </p>
              </div>
            ) : !verificationGateSummary && primaryResult ? (
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {primaryResult.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-success" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-brand-error" aria-hidden="true" />
                    )}
                    <span
                      className={cn(
                        'font-mono text-xs font-semibold',
                        primaryResult.passed ? 'text-brand-success' : 'text-brand-error',
                      )}
                    >
                      {primaryResult.passed
                        ? t('challenges:sprint.workstation.specPassed', 'PASS — Ready for QA Gate approval')
                        : t('challenges:sprint.workstation.specFailed', 'FAIL — Assertion or policy check failed')}
                    </span>
                  </div>
                  {primaryResult.executionTime !== undefined && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-workspace-muted">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {primaryResult.executionTime}ms
                    </span>
                  )}
                </div>

                {!primaryResult.passed && primaryResult.error && (
                  <pre className="overflow-x-auto rounded-md border border-brand-error/30 bg-brand-error/10 p-3 font-mono text-[11px] leading-5 text-[#fca5a5] whitespace-pre-wrap break-words">
                    {primaryResult.error}
                  </pre>
                )}
              </div>
            ) : null}

            {/* Contextual help after failed attempts */}
            {!overallPassed && hasRun && failedAttempts >= 1 && (
              <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-workspace-panel/50">
                {onRevealNextHint && revealedHintsCount < hintsCount && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRevealNextHint}
                    className="h-7 gap-1.5 border-workspace-border bg-workspace-elevated font-mono text-[11px] text-workspace-text hover:bg-workspace-border/50"
                  >
                    <Lightbulb className="h-3 w-3 text-[#fcd34d]" aria-hidden="true" />
                    {t('challenges:sprint.workspace.revealTip', {
                      current: revealedHintsCount + 1,
                      total: hintsCount,
                    })}
                  </Button>
                )}
                {onRequestSolution && failedAttempts >= 2 && !state.revealedSolution && (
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
                className="space-y-2 border-t border-workspace-border bg-[#111312] p-4"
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
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-success" aria-hidden="true" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-error" aria-hidden="true" />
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
                    <th className="px-3 py-2 font-medium">Method</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Path</th>
                    <th className="px-3 py-2 font-medium">Source</th>
                    <th className="px-3 py-2 font-medium">Payload</th>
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
                      <td className="px-3 py-2 text-[#e4e3dc] whitespace-nowrap">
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
            className="h-full"
          />
        )}
      </div>
    </div>
  );
}
