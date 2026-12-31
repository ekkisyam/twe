import { Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { localeParams, LocaleRoutes } from '@/lib/navigation';
import { omitUndefined } from '@/lib/omit-undefined';
import { getGuestCompletedSprintSlugs } from '@/lib/sprint-progress';
import { cn } from '@/lib/utils';
import type { Challenge } from '../playground/types';
import { SprintTicketSwitcher } from './sprint-ticket-switcher';

export interface SprintWorkstationHeaderProps {
  challenge: Challenge;
  locale: string;
  isRunning: boolean;
  hasPassed: boolean;
  hasFailedRun: boolean;
  briefOpen: boolean;
  onToggleBrief: () => void;
  onRunCode: () => void;
  onSubmit: () => void;
  isAuthenticated?: boolean;
}

export function SprintWorkstationHeader({
  challenge,
  locale,
  isRunning,
  hasPassed,
  hasFailedRun,
  briefOpen,
  onToggleBrief,
  onRunCode,
  onSubmit,
  isAuthenticated = false,
}: SprintWorkstationHeaderProps) {
  const { t } = useTranslation(['challenges']);
  const [guestSlugs, setGuestSlugs] = useState<string[]>([]);
  const sprint = challenge.sprint;

  useEffect(() => {
    setGuestSlugs(isAuthenticated ? [] : getGuestCompletedSprintSlugs());
  }, [challenge.slug, hasPassed, isAuthenticated]);

  if (!sprint) return null;

  const isVerified = hasPassed || Boolean(challenge.isCompleted);
  const runLabel = hasPassed
    ? t('challenges:sprint.workstation.rerunPlaywright', 'Re-run')
    : challenge.verificationGate
      ? t('challenges:sprint.workstation.runCiGate', 'Run CI Gate')
      : t('challenges:sprint.workstation.runPlaywright', 'Run Playwright');

  const toggleBriefLabel = t(
    'challenges:sprint.workstation.toggleBrief',
    'Toggle Incident Brief',
  );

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
      className="flex h-12 shrink-0 items-center justify-between gap-2.5 border-b border-workspace-border bg-workspace-panel px-3 text-workspace-text"
    >
      {/* Left: Release Hub link, Brief toggle, Always-visible 5-Ticket Switcher, Ticket Title */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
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

        <button
          type="button"
          data-testid="toggle-brief-btn"
          aria-pressed={briefOpen}
          aria-label={toggleBriefLabel}
          title={`${toggleBriefLabel} (Ctrl/⌘+B)`}
          onClick={onToggleBrief}
          className={cn(
            'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm border px-2 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
            briefOpen
              ? 'border-brand-orange/40 bg-workspace-elevated text-workspace-text'
              : 'border-workspace-border bg-transparent text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text',
          )}
        >
          {briefOpen ? (
            <PanelLeftClose className="h-3.5 w-3.5 text-brand-orange" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="hidden whitespace-nowrap xl:inline">
            {t('challenges:sprint.workstation.briefShort', 'Brief')}
          </span>
        </button>

        <span className="h-4 w-px shrink-0 bg-workspace-border" aria-hidden="true" />

        <SprintTicketSwitcher
          sprint={sprint}
          currentSlug={challenge.slug}
          tickets={challenge.sprintTickets ?? []}
          {...omitUndefined({
            prevChallenge: challenge.prevChallenge,
            nextChallenge: challenge.nextChallenge,
          })}
          locale={locale}
          hasPassed={hasPassed}
          guestCompletedSlugs={isAuthenticated ? [] : guestSlugs}
          isAuthenticated={isAuthenticated}
        />

        <h1 className="min-w-0 truncate text-[13px] font-semibold tracking-tight text-workspace-text">
          {challenge.title}
        </h1>
      </div>

      {/* Right: CI Status Pill + State-Driven Run & Approve QA Gate CTAs */}
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            'hidden shrink-0 items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] xl:inline-flex',
            statusPill.className,
          )}
        >
          {statusPill.label}
        </span>

        <Button
          type="button"
          size="sm"
          onClick={onRunCode}
          disabled={isRunning}
          aria-busy={isRunning}
          className={cn(
            'h-8 gap-1.5 rounded-sm px-3 font-mono text-xs font-medium transition-colors',
            hasPassed
              ? 'border border-workspace-border bg-workspace-elevated text-workspace-text hover:bg-workspace-border/60'
              : 'bg-brand-orange text-white hover:bg-brand-orange/90',
          )}
        >
          {isRunning ? (
            <Loader2
              className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : hasPassed ? (
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">{runLabel}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          disabled={!hasPassed}
          onClick={onSubmit}
          className={cn(
            'h-8 gap-1.5 rounded-sm px-3 font-mono text-xs font-medium transition-colors',
            hasPassed
              ? 'bg-brand-success text-white shadow-xs hover:bg-brand-success/90'
              : 'border border-workspace-border bg-workspace-elevated text-workspace-muted',
          )}
        >
          {hasPassed ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            {t('challenges:sprint.workstation.approveGate', 'Approve QA Gate')}
          </span>
        </Button>
      </div>
    </header>
  );
}
