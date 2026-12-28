/**
 * TestResults - Component to display test case execution results
 *
 * Features:
 * - Show pass/fail status for each test
 * - Expandable error details
 * - Summary stats (passed/total)
 * - Animation for results
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { stagger } from '@/lib/motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  AlertTriangle,
  Loader2,
  Send,
  Lightbulb,
  Eye,
  Copy,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ChallengeType } from './playground';
import type { JsonValue } from '@/lib/content.types';
import type { FormattedTraceStep } from '@/lib/execution-trace';
import type { VerificationGateSummary } from '@/core/executor/verification-gate';
import { VerificationGateResults } from './sprint/verification-gate-results';

export interface TestResult {
  id: string;
  name: string;
  description?: string;
  passed: boolean;
  output?: JsonValue;
  expected?: unknown;
  error?: string;
  executionTime?: number;
  isHidden?: boolean;
}

function getFailedIdsWithError(items: TestResult[]): Set<string> {
  return new Set(
    items.filter((r) => !r.passed && Boolean(r.error)).map((r) => r.id),
  );
}

// Copy configuration for different challenge types
const COPY_CONFIG: Record<
  ChallengeType | 'DEFAULT',
  { success: string; failure: string; testName: string }
> = {
  CSS_SELECTOR: {
    success: 'Target Acquired!',
    failure: 'Target Missed',
    testName: 'Element Selection',
  },
  XPATH_SELECTOR: {
    success: 'XPath Verified!',
    failure: 'XPath Missed',
    testName: 'Element Selection',
  },
  JAVASCRIPT: {
    success: 'Tests Passed!',
    failure: 'Logic Error',
    testName: 'Logical Verification',
  },
  TYPESCRIPT: {
    success: 'Tests Passed!',
    failure: 'Type Error',
    testName: 'Type-Safe Verification',
  },
  PLAYWRIGHT: {
    success: 'Scenario Passed!',
    failure: 'Scenario Failed',
    testName: 'Workflow Execution',
  },
  SELECTOR: {
    success: 'Target Hit!',
    failure: 'Target Missed',
    testName: 'Selector Verification',
  },
  DEFAULT: {
    success: 'Mission Accomplished!',
    failure: 'Refinement Needed',
    testName: 'Test Case',
  },
};

export interface TestResultsProps {
  results: TestResult[];
  isRunning?: boolean;
  totalHiddenTests?: number;
  hiddenTestsPassed?: number;
  challengeType?: ChallengeType;
  className?: string;
  onSubmit?: () => void;
  isAuthenticated?: boolean;
  isCompleted?: boolean;
  xpReward?: number;
  submitLabel?: string;
  traceSteps?: FormattedTraceStep[];
  verificationGateSummary?: VerificationGateSummary | null;
  failedAttempts?: number;
  hintsCount?: number;
  revealedHintsCount?: number;
  revealedHints?: string[];
  onRevealNextHint?: () => void;
  canRevealSolution?: boolean;
  hasRevealedSolution?: boolean;
  onRequestSolution?: () => void;
  revealedSolution?: string | null;
  onApplySolution?: (solution: string) => void;
  isLoadingSolution?: boolean;
}

export function TestResults({
  results,
  isRunning = false,
  totalHiddenTests = 0,
  hiddenTestsPassed = 0,
  challengeType,
  className,
  onSubmit,
  isAuthenticated = false,
  isCompleted = false,
  xpReward,
  submitLabel,
  traceSteps = [],
  verificationGateSummary = null,
  failedAttempts = 0,
  hintsCount = 0,
  revealedHintsCount = 0,
  revealedHints = [],
  onRevealNextHint,
  canRevealSolution = false,
  hasRevealedSolution = false,
  onRequestSolution,
  revealedSolution = null,
  onApplySolution,
  isLoadingSolution = false,
}: TestResultsProps) {
  const { t } = useTranslation(['challenges', 'common']);
  const [expandedTests, setExpandedTests] = useState<Set<string>>(() =>
    getFailedIdsWithError(results),
  );

  useEffect(() => {
    setExpandedTests(getFailedIdsWithError(results));
  }, [results]);

  // Get copy based on challenge type
  const copy = COPY_CONFIG[challengeType || 'DEFAULT'] || COPY_CONFIG.DEFAULT;
  const isSingleTest = results.length === 1 && totalHiddenTests === 0;

  // Calculate stats
  const visiblePassed = results.filter((r) => r.passed).length;
  const totalPassed = visiblePassed + hiddenTestsPassed;
  const totalTests = results.length + totalHiddenTests;
  const allPassed = totalPassed === totalTests && totalTests > 0;
  const hasCollapsedFailures = results.some(
    (r) => !r.passed && Boolean(r.error) && !expandedTests.has(r.id),
  );

  const resolvedSubmitLabel =
    submitLabel ??
    (isCompleted
      ? t('challenges:playground.completePractice')
      : isAuthenticated
        ? t('challenges:playground.submitWithXp', { xp: xpReward ?? 0 })
        : t('challenges:playground.signInToSaveXp', { xp: xpReward ?? 0 }));

  // Toggle test expansion
  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedTests);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedTests(newExpanded);
  };

  // Expand/collapse all
  const expandAll = () => {
    setExpandedTests(getFailedIdsWithError(results));
  };

  const collapseAll = () => {
    setExpandedTests(new Set());
  };

  if (isRunning) {
    return (
      <div
        className={cn(
          'p-4 rounded-md border border-workspace-border bg-workspace-panel',
          className,
        )}
      >
        <div className="flex items-center gap-3 text-workspace-muted">
          <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
          <span className="font-mono text-xs tracking-wide">RUNNING…</span>
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div
        className={cn(
          'p-8 rounded-md border border-workspace-border bg-workspace-panel border-dashed text-center flex flex-col items-center justify-center h-full min-h-[160px]',
          className,
        )}
      >
        <div className="bg-workspace-elevated p-3 rounded-md mb-3 border border-workspace-border">
          <Clock className="h-5 w-5 text-workspace-muted" />
        </div>
        <h3 className="text-base font-bold text-foreground mb-1">
          Ready to Run
        </h3>
        <p className="text-sm text-workspace-muted max-w-[240px]">
          Run your solution to see test results and validation details here.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-md border border-workspace-border bg-workspace-panel overflow-hidden',
        className,
      )}
    >
      {/* Header with Summary */}
      <div
        className={cn(
          'reveal-fade px-4 py-3 border-b border-workspace-border flex flex-wrap items-center justify-between gap-2',
          allPassed ? 'bg-brand-success/10' : 'bg-brand-error/10',
        )}
      >
        <div
          className={cn('flex items-center gap-3', !allPassed && 'motion-shake')}
        >
          {allPassed ? (
            <CheckCircle2
              className="reveal-pop h-5 w-5 text-brand-success"
              style={stagger(results.length + 2)}
            />
          ) : (
            <XCircle className="h-5 w-5 text-brand-error" />
          )}
          <div>
            <span
              className={cn(
                'font-mono text-sm font-medium tracking-wide',
                allPassed ? 'text-brand-success' : 'text-brand-error',
              )}
            >
              {allPassed ? '✓ PASSED' : '✕ FAILED'}
            </span>
            <span className="text-workspace-muted ml-2 font-mono text-xs">
              [{totalPassed}/{totalTests}]
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allPassed && onSubmit && (
            <Button
              type="button"
              size="sm"
              onClick={onSubmit}
              data-testid="results-submit-cta"
              className="h-8 gap-1.5 bg-brand-success px-3 text-xs font-semibold text-white hover:bg-brand-success/90"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {resolvedSubmitLabel}
            </Button>
          )}
          {hasCollapsedFailures && (
            <Button
              variant="ghost"
              size="sm"
              onClick={expandAll}
              className="h-8 text-xs font-medium border border-workspace-border text-workspace-muted hover:text-workspace-text hover:bg-workspace-elevated"
            >
              Expand Failed
            </Button>
          )}
          {expandedTests.size > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={collapseAll}
              className="h-8 text-xs font-medium border border-workspace-border text-workspace-muted hover:text-workspace-text hover:bg-workspace-elevated"
            >
              Collapse All
            </Button>
          )}
        </div>
      </div>

      {/* Verification Gate Pipeline OR Standard Test Results List */}
      {verificationGateSummary ? (
        <VerificationGateResults summary={verificationGateSummary} />
      ) : (
      <div className="divide-y divide-workspace-border">
        {results.map((result, index) => (
          <div
            key={result.id}
            className="reveal group"
            style={stagger(Math.min(index, 8) + 1)}
          >
            {/* Test Header Row */}
            <button
              onClick={() => result.error && toggleExpand(result.id)}
              className={cn(
                'w-full min-h-12 px-4 py-3 flex items-center gap-3 text-left transition-colors',
                result.error && 'hover:bg-workspace-elevated cursor-pointer',
                !result.error && 'cursor-default',
              )}
            >
              {/* Pass/Fail Icon */}
              {result.passed ? (
                <CheckCircle2 className="h-4 w-4 text-brand-success shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-brand-error shrink-0" />
              )}

              {/* Test Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">
                    {isSingleTest
                      ? result.name || copy.testName
                      : `Test ${index + 1}: ${result.name || result.description || 'Test Case'}`}
                  </span>
                  {result.isHidden && (
                    <Badge variant="secondary" className="text-xs">
                      Hidden
                    </Badge>
                  )}
                </div>
                {result.description && result.name !== result.description && (
                  <p className="text-xs text-muted-foreground truncate">
                    {result.description}
                  </p>
                )}
              </div>

              {/* Execution Time */}
              {result.executionTime !== undefined && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                  <Clock className="h-3 w-3" />
                  {result.executionTime}ms
                </div>
              )}

              {/* Expand Icon */}
              {result.error && (
                <div className="shrink-0">
                  {expandedTests.has(result.id) ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              )}
            </button>

            {/* Expanded Error Details */}
            {expandedTests.has(result.id) && result.error && (
              <div className="px-4 pb-4 pt-0 ml-7 space-y-4">
                {/* Error Message */}
                <div className="p-4 rounded-md bg-brand-error/10 border border-brand-error/30">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-brand-error shrink-0 mt-1" />
                    <pre className="text-sm text-brand-error font-mono whitespace-pre-wrap break-words leading-relaxed">
                      {result.error}
                    </pre>
                  </div>
                </div>

                {/* Expected vs Actual */}
                {(result.expected !== undefined ||
                  result.output !== undefined) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.expected !== undefined && (
                      <div className="p-3 rounded-md bg-brand-success/10 border border-brand-success/30">
                        <div className="text-xs font-medium text-brand-success mb-2 uppercase tracking-tight">
                          Expected
                        </div>
                        <pre className="text-sm font-mono text-brand-success whitespace-pre-wrap break-words">
                          {JSON.stringify(result.expected, null, 2)}
                        </pre>
                      </div>
                    )}
                    {result.output !== undefined && (
                      <div className="p-3 rounded-md bg-brand-error/10 border border-brand-error/30">
                        <div className="text-xs font-medium text-brand-error mb-2 uppercase tracking-tight">
                          Actual
                        </div>
                        <pre className="text-sm font-mono text-brand-error whitespace-pre-wrap break-words">
                          {JSON.stringify(result.output, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Hidden Tests Summary */}
        {totalHiddenTests > 0 && (
          <div className="px-4 py-3 flex items-center gap-3 bg-workspace-elevated">
            <div
              className={cn(
                'h-4 w-4 rounded-full flex items-center justify-center text-[10px] font-bold',
                hiddenTestsPassed === totalHiddenTests
                  ? 'bg-brand-success text-workspace-text'
                  : 'bg-workspace-muted text-workspace-background',
              )}
            >
              ?
            </div>
            <span className="text-sm text-workspace-muted">
              {hiddenTestsPassed}/{totalHiddenTests} hidden tests passed
            </span>
          </div>
        )}
      </div>
      )}

      {/* Step-by-Step Execution Trace */}
      {traceSteps.length > 0 && (
        <div
          data-testid="execution-trace-steps"
          className="border-t border-workspace-border bg-workspace-elevated/50 px-4 py-3 space-y-2"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-workspace-muted">
            {t('challenges:playground.executionTraceTitle', 'Executed Steps')}
          </p>
          <ul className="space-y-1.5">
            {traceSteps.map((step) => (
              <li
                key={step.id}
                className="flex items-start gap-2 text-xs font-mono leading-snug"
              >
                {step.passed ? (
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-brand-success shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle
                    className="h-3.5 w-3.5 text-brand-error shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'break-all',
                      step.passed ? 'text-workspace-text' : 'text-brand-error',
                    )}
                  >
                    {step.label}
                  </span>
                  {!step.passed && step.error && (
                    <p className="text-[11px] text-brand-error/90 mt-0.5 whitespace-pre-wrap break-words font-sans">
                      {step.error}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Contextual Coach Nudge, Inline Tips & Reference Solution Escape Hatch */}
      {!allPassed && failedAttempts >= 2 && (
        <div
          data-testid="coach-hint-nudge"
          className="border-t border-amber-500/30 bg-amber-500/5 px-4 py-3 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-200">
              <Lightbulb className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>
                {t(
                  'challenges:hints.coachStuckTitle',
                  'Stuck? Here are your next steps.',
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {revealedHintsCount < hintsCount && onRevealNextHint && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onRevealNextHint}
                  data-testid="coach-reveal-tip-btn"
                  className="h-7 text-xs border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-200"
                >
                  <Lightbulb className="h-3 w-3 mr-1" aria-hidden="true" />
                  {t('challenges:hints.coachRevealTip', {
                    current: revealedHintsCount + 1,
                    total: hintsCount,
                    defaultValue: 'Reveal Tip {{current}}/{{total}} (Free)',
                  })}
                </Button>
              )}
              {canRevealSolution &&
                !revealedSolution &&
                onRequestSolution &&
                (revealedHintsCount >= hintsCount ||
                  (hintsCount === 0 && failedAttempts >= 3)) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onRequestSolution}
                    disabled={isLoadingSolution}
                    data-testid="coach-view-solution-btn"
                    className="h-7 text-xs border-workspace-border text-workspace-text hover:bg-workspace-elevated"
                  >
                    {isLoadingSolution ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin motion-reduce:animate-none" />
                    ) : (
                      <Eye className="h-3 w-3 mr-1" aria-hidden="true" />
                    )}
                    {t('challenges:hints.coachViewSolution', {
                      defaultValue: 'View Reference Solution (0 XP)',
                    })}
                  </Button>
                )}
            </div>
          </div>

          {revealedHints.length > 0 && (
            <ul className="space-y-1.5">
              {revealedHints.map((hint, index) => (
                <li
                  key={index}
                  className="text-xs leading-relaxed text-workspace-text bg-workspace-panel border border-workspace-border rounded-md px-3 py-2"
                >
                  <span className="font-semibold text-amber-700 dark:text-amber-300 mr-1.5">
                    #{index + 1}
                  </span>
                  {hint}
                </li>
              ))}
            </ul>
          )}

          {hasRevealedSolution && !revealedSolution && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300">
              {t('challenges:hints.solutionZeroXpNote')}
            </p>
          )}
        </div>
      )}

      {/* Revealed Reference Solution */}
      {revealedSolution && (
        <div
          data-testid="revealed-solution-box"
          className="border-t border-workspace-border bg-workspace-elevated px-4 py-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[var(--brand-orange-text)]" aria-hidden="true" />
              <span className="text-xs font-semibold text-workspace-text">
                {t('challenges:hints.solutionBoxTitle', 'Reference Solution')}
              </span>
              <Badge
                variant="outline"
                className="text-[10px] border-amber-500/40 text-amber-700 dark:text-amber-300"
              >
                0 XP
              </Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  void navigator.clipboard?.writeText(revealedSolution);
                  toast.success(t('challenges:success.copied', 'Copied!'));
                }}
                className="h-7 text-xs px-2"
              >
                <Copy className="h-3 w-3 mr-1" aria-hidden="true" />
                {t('challenges:hints.copySolution', 'Copy')}
              </Button>
              {onApplySolution && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onApplySolution(revealedSolution)}
                  className="h-7 text-xs px-2.5 bg-brand-orange text-workspace-background hover:bg-brand-orange/90"
                >
                  <Download className="h-3 w-3 mr-1" aria-hidden="true" />
                  {t('challenges:hints.loadIntoEditor', 'Load into Editor')}
                </Button>
              )}
            </div>
          </div>
          <pre className="p-3 rounded-md bg-workspace-background border border-workspace-border text-xs font-mono text-workspace-text overflow-x-auto whitespace-pre-wrap break-words">
            {revealedSolution}
          </pre>
        </div>
      )}
    </div>
  );
}

export default TestResults;
