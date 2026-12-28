import { ArrowRight, Check, ClipboardCheck, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { ManualTestCase } from '@/lib/content.types';

interface ManualTestCaseViewProps {
  challengeSlug: string;
  manualTestCase: ManualTestCase;
  onOpenBrowser: () => void;
  hideBrowserCta?: boolean;
}

function getPriorityBadgeClass(priority: ManualTestCase['priority']): string {
  switch (priority) {
    case 'P0':
      return 'border-brand-error/40 bg-brand-error/15 text-[#fca5a5]';
    case 'P1':
      return 'border-brand-warning/40 bg-brand-warning/15 text-[#fcd34d]';
    default:
      return 'border-workspace-border bg-workspace-elevated text-workspace-muted';
  }
}

export function ManualTestCaseView({
  challengeSlug,
  manualTestCase,
  onOpenBrowser,
  hideBrowserCta = false,
}: ManualTestCaseViewProps) {
  const { t } = useTranslation(['challenges']);
  const [checkedSteps, setCheckedSteps] = useState<Set<number>>(() => new Set());
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    setCheckedSteps(new Set());
    setCopiedIndex(null);
  }, [challengeSlug]);

  const toggleStep = (index: number) => {
    setCheckedSteps((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleCopyData = async (value: string, index: number) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIndex(index);
      window.setTimeout(() => {
        setCopiedIndex((current) => (current === index ? null : current));
      }, 1500);
    } catch {
      setCopiedIndex(null);
    }
  };

  const completedSteps = checkedSteps.size;
  const totalSteps = manualTestCase.steps.length;

  const allStepsDone = totalSteps > 0 && completedSteps === totalSteps;

  return (
    <div data-testid="manual-test-case-view" className="py-3.5 space-y-3">
      {/* TestRail / Qase Spec Header (2-row compact hierarchy) */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ClipboardCheck
              className="h-3.5 w-3.5 shrink-0 text-[var(--brand-orange-text)]"
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-semibold text-workspace-text">
              {manualTestCase.caseId}
            </span>
            <span
              className={cn(
                'inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none tracking-[0.06em]',
                getPriorityBadgeClass(manualTestCase.priority),
              )}
            >
              {manualTestCase.priority}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              data-testid="manual-tc-progress"
              className={cn(
                'inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] tabular-nums leading-none',
                allStepsDone
                  ? 'border-brand-success/40 bg-brand-success/15 text-[#8ee6bf]'
                  : 'border-workspace-border bg-workspace-elevated text-workspace-muted',
              )}
            >
              {t('challenges:sprint.manualCase.progress', {
                done: completedSteps,
                total: totalSteps,
              })}
            </span>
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
        </div>

        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[10px] text-workspace-muted">
          <span className="uppercase tracking-[0.12em]">
            {t('challenges:sprint.manualCase.heading')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{manualTestCase.suite}</span>
        </p>
      </div>

      {/* Preconditions */}
      {manualTestCase.preconditions.length > 0 && (
        <div className="space-y-1.5 rounded-md border border-workspace-border bg-workspace-elevated/40 px-3 py-2.5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
            {t('challenges:sprint.manualCase.preconditions')}
          </p>
          <ul className="space-y-1 text-xs leading-5 text-workspace-text">
            {manualTestCase.preconditions.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-workspace-muted" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Click-to-copy Test Data chips */}
      {manualTestCase.testData.length > 0 && (
        <div className="space-y-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
            {t('challenges:sprint.manualCase.testData')}
          </p>
          <div className="flex flex-wrap gap-2">
            {manualTestCase.testData.map((item, index) => {
              const isCopied = copiedIndex === index;
              return (
                <button
                  key={`${item.label}-${index}`}
                  type="button"
                  data-testid={`test-data-chip-${index}`}
                  onClick={() => void handleCopyData(item.value, index)}
                  title={t('challenges:sprint.manualCase.copyData', {
                    value: item.value,
                  })}
                  className={cn(
                    'inline-flex max-w-full items-center gap-1.5 rounded-sm border px-2.5 py-1 text-left font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
                    isCopied
                      ? 'border-brand-success/50 bg-brand-success/15 text-[#8ee6bf]'
                      : 'border-workspace-border bg-workspace-elevated text-workspace-text hover:border-brand-orange/50',
                  )}
                >
                  <span className="shrink-0 text-[10px] text-workspace-muted">
                    {item.label}:
                  </span>
                  <span className="truncate">{item.value}</span>
                  {isCopied ? (
                    <Check className="h-3 w-3 shrink-0 text-brand-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3 shrink-0 text-workspace-muted" aria-hidden="true" />
                  )}
                  <span className="sr-only">
                    {isCopied
                      ? t('challenges:sprint.manualCase.copied')
                      : t('challenges:sprint.manualCase.copyData', {
                          value: item.value,
                        })}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Structured Step Table */}
      <div className="overflow-hidden rounded-md border border-workspace-border">
        <div
          aria-hidden="true"
          className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-2 border-b border-workspace-border bg-workspace-elevated px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-workspace-muted"
        >
          <span>#</span>
          <span>
            {t('challenges:sprint.manualCase.action')} / {t('challenges:sprint.manualCase.expected')}
          </span>
        </div>

        <ol className="divide-y divide-workspace-border bg-[#171918]">
          {manualTestCase.steps.map((step, index) => {
            const isChecked = checkedSteps.has(index);
            return (
              <li
                key={index}
                className={cn(
                  'grid grid-cols-[2rem_minmax(0,1fr)] gap-2 px-3 py-2.5 transition-colors',
                  isChecked && 'bg-brand-success/5',
                )}
              >
                <div className="flex flex-col items-start gap-1.5 pt-0.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    aria-label={t('challenges:sprint.manualCase.markStepDone', {
                      number: index + 1,
                    })}
                    data-testid={`manual-step-checkbox-${index}`}
                    onClick={() => toggleStep(index)}
                    className={cn(
                      'flex h-4 w-4 items-center justify-center rounded-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
                      isChecked
                        ? 'border-brand-success bg-brand-success text-white'
                        : 'border-workspace-border bg-workspace-elevated text-transparent hover:border-brand-orange/60',
                    )}
                  >
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-[10px] tabular-nums text-workspace-muted">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="min-w-0 space-y-1.5">
                  <p
                    className={cn(
                      'text-[12.5px] leading-5',
                      isChecked
                        ? 'text-workspace-muted line-through decoration-workspace-border'
                        : 'text-workspace-text',
                    )}
                  >
                    {step.action}
                  </p>
                  <p className="border-l-2 border-workspace-border pl-2.5 text-[11.5px] leading-4 text-workspace-muted">
                    <span className="mr-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-workspace-muted/80">
                      {t('challenges:sprint.manualCase.expected')}:
                    </span>
                    <span className="text-[#c5d4cb]">{step.expected}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
