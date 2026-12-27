import { Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Loader2,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import {
  getGuestCompletedSprintSlugs,
  isSprintTicketCompleted,
} from '@/lib/sprint-progress';
import { cn } from '@/lib/utils';
import type { Challenge } from '../playground/types';

interface SprintWorkstationHeaderProps {
  challenge: Challenge;
  locale: string;
  isRunning: boolean;
  hasPassed: boolean;
  hasFailedRun: boolean;
  onRunCode: () => void;
  onSubmit: () => void;
}

export function SprintWorkstationHeader({
  challenge,
  locale,
  isRunning,
  hasPassed,
  hasFailedRun,
  onRunCode,
  onSubmit,
}: SprintWorkstationHeaderProps) {
  const { t } = useTranslation(['challenges']);
  const [guestSlugs, setGuestSlugs] = useState<string[]>([]);
  const sprint = challenge.sprint;

  useEffect(() => {
    setGuestSlugs(getGuestCompletedSprintSlugs());
  }, [challenge.slug, hasPassed]);

  if (!sprint) return null;

  const isVerified = hasPassed || Boolean(challenge.isCompleted);
  const runLabel = challenge.verificationGate
    ? t('challenges:sprint.workstation.runCiGate', 'Run CI Gate')
    : t('challenges:sprint.workstation.runPlaywright', 'Run Playwright');

  const statusPill = isRunning
    ? {
        label: t('challenges:sprint.workstation.statusRunning', 'RUNNING'),
        className: 'border-brand-warning/40 bg-brand-warning/15 text-[#fcd34d]',
      }
    : isVerified
      ? {
          label: t('challenges:sprint.workstation.statusGreen', 'CHECKS GREEN'),
          className: 'border-brand-success/40 bg-brand-success/15 text-[#8ee6bf]',
        }
      : hasFailedRun
        ? {
            label: t('challenges:sprint.workstation.statusFailing', 'CI FAILING'),
            className: 'border-brand-error/40 bg-brand-error/15 text-[#fca5a5]',
          }
        : {
            label: t('challenges:sprint.workstation.statusOpen', 'OPEN TRIAGE'),
            className: 'border-workspace-border bg-workspace-elevated text-workspace-muted',
          };

  return (
    <header
      data-testid="sprint-workstation-header"
      className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-workspace-border bg-workspace-panel px-3 text-workspace-text"
    >
      {/* Left: Back link, Ticket Key, Title, CI Status Pill */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Link
          to={LocaleRoutes.practice}
          params={localeParams(locale)}
          search={{ sprint: sprint.sprintId }}
          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm border border-workspace-border bg-workspace-elevated px-2 font-mono text-[11px] font-medium text-workspace-muted transition-colors hover:text-workspace-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {t('challenges:sprint.workstation.backToRelease', 'Release {{version}}', {
              version: sprint.releaseVersion,
            })}
          </span>
        </Link>

        <span className="h-4 w-px shrink-0 bg-workspace-border" aria-hidden="true" />

        <span className="shrink-0 font-mono text-xs font-semibold text-brand-orange">
          {sprint.ticketKey}
        </span>

        <h1 className="min-w-0 truncate text-sm font-semibold tracking-tight text-workspace-text">
          {challenge.title}
        </h1>

        <span
          className={cn(
            'hidden shrink-0 items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] lg:inline-flex',
            statusPill.className,
          )}
        >
          {statusPill.label}
        </span>
      </div>

      {/* Right: Ticket Stepper + Run + Approve QA Gate */}
      <div className="flex shrink-0 items-center gap-2">
        {challenge.sprintTickets && challenge.sprintTickets.length > 0 && (
          <nav
            aria-label={sprint.sprintTitle}
            className="hidden items-center rounded-sm border border-workspace-border bg-[#171918] p-0.5 xl:flex"
          >
            {challenge.sprintTickets.map((item) => {
              const isCurrent = item.slug === challenge.slug;
              const isDone =
                isSprintTicketCompleted(item.slug, item.isCompleted, guestSlugs) ||
                (isCurrent && hasPassed);
              const shortNum = item.ticketKey.replace(/^[A-Z]+-/, '');

              return (
                <Link
                  key={item.slug}
                  to={LocaleRoutes.practiceDetail}
                  params={localeSlugParams(locale, item.slug)}
                  aria-current={isCurrent ? 'page' : undefined}
                  title={`${item.ticketKey}: ${item.title}`}
                  className={cn(
                    'inline-flex h-6 items-center gap-1 rounded-[3px] px-2 font-mono text-[10px] tabular-nums transition-colors',
                    isCurrent
                      ? 'bg-workspace-elevated font-semibold text-workspace-text'
                      : 'text-workspace-muted hover:text-workspace-text',
                  )}
                >
                  {isDone && (
                    <Check className="h-2.5 w-2.5 text-brand-success" aria-hidden="true" />
                  )}
                  <span>{shortNum}</span>
                </Link>
              );
            })}
          </nav>
        )}

        <Button
          type="button"
          size="sm"
          onClick={onRunCode}
          disabled={isRunning}
          aria-busy={isRunning}
          className="h-8 gap-1.5 rounded-sm bg-brand-orange px-3 font-mono text-xs font-medium text-white hover:bg-brand-orange/90"
        >
          {isRunning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{runLabel}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          disabled={!hasPassed}
          onClick={onSubmit}
          className={cn(
            'h-8 gap-1.5 rounded-sm px-3 font-mono text-xs font-medium',
            hasPassed
              ? 'bg-brand-success text-white hover:bg-brand-success/90'
              : 'border border-workspace-border bg-workspace-elevated text-workspace-muted',
          )}
        >
          {hasPassed ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{t('challenges:sprint.workstation.approveGate', 'Approve QA Gate')}</span>
        </Button>
      </div>
    </header>
  );
}
