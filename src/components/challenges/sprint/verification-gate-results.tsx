import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type {
  VerificationGateSummary,
  VerificationStageBadge,
} from '@/core/executor/verification-gate';

interface VerificationGateResultsProps {
  summary: VerificationGateSummary;
}

const BADGE_CLASSES: Record<VerificationStageBadge, string> = {
  bug_caught: 'border-brand-success/35 bg-brand-success/10 text-brand-success',
  verified: 'border-brand-success/35 bg-brand-success/10 text-brand-success',
  build_passed: 'border-brand-success/35 bg-brand-success/10 text-brand-success',
  false_positive: 'border-brand-warning/40 bg-brand-warning/10 text-brand-warning',
  build_broken: 'border-brand-error/35 bg-brand-error/10 text-brand-error',
  syntax_error: 'border-brand-error/35 bg-brand-error/10 text-brand-error',
};

export function VerificationGateResults({
  summary,
}: VerificationGateResultsProps) {
  const { t } = useTranslation(['challenges']);
  const modeLabel =
    summary.mode === 'red_green'
      ? t('challenges:sprint.gate.redGreen')
      : t('challenges:sprint.gate.resilienceAb');

  return (
    <div
      data-testid="verification-gate-results"
      className="border-b border-workspace-border"
    >
      <div className="flex items-center justify-between gap-2 bg-workspace-elevated/40 px-4 py-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-workspace-muted">
          {t('challenges:sprint.gate.title')}
        </span>
        <span className="font-mono text-[10px] text-workspace-muted">
          {modeLabel}
        </span>
      </div>

      <ol className="divide-y divide-workspace-border">
        {summary.stages.map((stage, index) => {
          const badgeClass =
            BADGE_CLASSES[stage.statusBadge] ??
            'border-workspace-border text-workspace-muted';
          const detailText = stage.passed ? undefined : stage.error || stage.message;

          return (
            <li
              key={stage.stageId}
              data-testid={`verification-stage-${stage.stageId}`}
              className="px-4 py-3 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="font-mono text-[10px] tabular-nums text-workspace-muted">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {stage.passed ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-brand-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="h-3.5 w-3.5 shrink-0 text-brand-error"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate text-xs font-medium text-workspace-text">
                    {stage.label}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden font-mono text-[10px] text-workspace-muted sm:inline">
                    {stage.expectedOutcome === 'fail'
                      ? t('challenges:sprint.gate.expectedFail')
                      : t('challenges:sprint.gate.expectedPass')}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em]',
                      badgeClass,
                    )}
                  >
                    {t(`challenges:sprint.gate.badges.${stage.statusBadge}`)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-workspace-muted">
                    <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                    {stage.executionTime}ms
                  </span>
                </div>
              </div>

              {detailText && (
                <p className="pl-6 text-[11px] leading-relaxed text-workspace-muted break-words">
                  {detailText}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
