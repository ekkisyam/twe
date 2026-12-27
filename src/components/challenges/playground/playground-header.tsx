import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Play,
  Send,
  BookOpen,
  Lightbulb,
  Sparkles,
  Zap,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Info,
  Eye,
  ArrowLeft,
} from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  getGuestCompletedSprintSlugs,
  isSprintTicketCompleted,
} from '@/lib/sprint-progress';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import type { Challenge } from './types';

interface PlaygroundHeaderProps {
  challenge: Challenge;
  locale: string;
  userId?: string;
  isMobile: boolean;
  isCodeChallenge: boolean;
  isRunning: boolean;
  hasPassed: boolean;
  hintUsed: boolean;
  isHintPending: boolean;
  onRunCode: () => void;
  onOpenHintDialog: () => void;
  onSubmit: () => void;
  revealedHintsCount: number;
  setRevealedHintsCount: (count: number) => void;
}

export function PlaygroundHeader({
  challenge,
  locale,
  userId,
  isMobile,
  isCodeChallenge,
  isRunning,
  hasPassed,
  hintUsed,
  isHintPending,
  onRunCode,
  onOpenHintDialog,
  onSubmit,
  revealedHintsCount,
  setRevealedHintsCount,
}: PlaygroundHeaderProps) {
  const { t } = useTranslation(['challenges', 'common']);
  const [guestCompletedSlugs, setGuestCompletedSlugs] = useState<string[]>([]);

  useEffect(() => {
    setGuestCompletedSlugs(getGuestCompletedSprintSlugs());
  }, [challenge.slug, hasPassed]);

  const sprint = challenge.sprint;
  const backLabel = sprint
    ? t('challenges:sprint.workspace.backToSprint', 'Sprint 1')
    : t('common:actions.backToChallenges');

  return (
    <div className="workspace-panel border-b border-workspace-border px-3 md:px-4 py-2 md:py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 md:gap-3.5 min-w-0 flex-1">
        <Link
          to={LocaleRoutes.practice}
          params={localeParams(locale)}
          aria-label={backLabel}
          title={backLabel}
          className="inline-flex shrink-0 items-center gap-1 rounded-md p-1.5 text-workspace-muted transition-colors hover:bg-workspace-elevated hover:text-workspace-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden text-xs font-medium md:inline">
            {backLabel}
          </span>
        </Link>
        {sprint && (
          <div className="hidden h-4 w-px bg-workspace-border md:block" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {sprint && (
              <span className="shrink-0 font-mono text-xs font-semibold text-[var(--brand-orange-text)]">
                {sprint.ticketKey}
              </span>
            )}
            <h1 className="font-bold text-base md:text-lg tracking-tight text-workspace-text truncate">
              {challenge.title}
            </h1>
          </div>
          {sprint ? (
            <div className="flex items-center gap-2 text-[11px] font-mono text-workspace-muted mt-0.5 flex-wrap">
              <span>{t(`challenges:sprint.types.${sprint.ticketType}`)}</span>
              {sprint.prNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{sprint.prNumber}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="text-[var(--brand-orange-text)] font-medium tabular-nums">
                +{challenge.xp} XP
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 md:gap-2 text-[10px] md:text-xs text-workspace-muted mt-0.5 md:mt-1 flex-wrap">
              <Badge
                variant="secondary"
                className="font-bold border border-workspace-border bg-workspace-elevated text-workspace-text"
              >
                {t(`challenges:difficulty.${challenge.difficulty.toUpperCase()}`)}
              </Badge>
              <Badge
                variant="outline"
                className="font-bold border-workspace-border bg-workspace-background text-workspace-text"
              >
                {t(
                  `challenges:types.${challenge.type?.toLowerCase() || 'unknown'}`,
                )}
              </Badge>
              <span className="text-[var(--brand-orange-text)] flex items-center gap-1 font-bold">
                <Zap className="h-3 w-3 fill-current" />
                {challenge.xp} XP
              </span>
            </div>
          )}
          {!sprint &&
            (challenge.type === 'PLAYWRIGHT' ||
              challenge.type === 'TYPESCRIPT') && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={t('challenges:playground.shimNote')}
                    className="flex items-center gap-1 mt-0.5 cursor-help opacity-80 hover:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
                  >
                    <Info className="h-3 w-3 text-brand-warning" />
                    <span className="text-[11px] text-workspace-muted border-b border-dotted border-workspace-muted/50">
                      {t('challenges:playground.shimNote')}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  align="start"
                  className="max-w-[260px] text-xs"
                >
                  <p>
                    {challenge.type === 'TYPESCRIPT'
                      ? t('challenges:playground.shimDescriptionTS')
                      : t('challenges:playground.shimDescription')}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 md:gap-2.5 flex-shrink-0">
        {sprint && challenge.sprintTickets && challenge.sprintTickets.length > 0 && (
          <nav
            aria-label={t('challenges:sprint.workspace.ticketSwitcher', 'Sprint 1 tickets')}
            className="hidden xl:flex items-center border border-workspace-border rounded-md p-0.5 bg-workspace-elevated"
          >
            {challenge.sprintTickets.map((item) => {
              const isCurrent = item.slug === challenge.slug;
              const isTicketDone =
                isSprintTicketCompleted(
                  item.slug,
                  item.isCompleted,
                  guestCompletedSlugs,
                ) || (isCurrent && hasPassed);
              const shortNum = item.ticketKey.replace(/^TME-/, '');
              return (
                <Link
                  key={item.slug}
                  to={LocaleRoutes.practiceDetail}
                  params={localeSlugParams(locale, item.slug)}
                  aria-current={isCurrent ? 'page' : undefined}
                  title={`${item.ticketKey}: ${item.title}`}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-sm px-2 py-1 font-mono text-[11px] transition-colors',
                    isCurrent
                      ? 'bg-workspace-background font-semibold text-workspace-text border border-workspace-border'
                      : 'text-workspace-muted hover:text-workspace-text border border-transparent',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      isTicketDone
                        ? 'bg-brand-success'
                        : isCurrent
                          ? 'bg-brand-orange'
                          : 'bg-workspace-border',
                    )}
                  />
                  {shortNum}
                </Link>
              );
            })}
          </nav>
        )}
        <div className="flex items-center mr-1 md:mr-2 bg-workspace-elevated rounded-md p-0.5 border border-workspace-border">
          {challenge.prevChallenge ? (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-7 w-7 md:h-8 md:w-8 text-workspace-muted hover:text-workspace-text"
            >
              <Link
                to={LocaleRoutes.practiceDetail}
                params={localeSlugParams(locale, challenge.prevChallenge.slug)}
                aria-label={t('common:actions.previous')}
                title={t('common:actions.previous')}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              disabled
              aria-label={t('common:actions.previous')}
              className="h-7 w-7 md:h-8 md:w-8 text-workspace-muted hover:text-workspace-text"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
          <div className="w-px h-4 bg-workspace-border mx-0.5" />
          {challenge.nextChallenge ? (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-7 w-7 md:h-8 md:w-8 text-workspace-muted hover:text-workspace-text"
            >
              <Link
                to={LocaleRoutes.practiceDetail}
                params={localeSlugParams(locale, challenge.nextChallenge.slug)}
                aria-label={t('common:actions.next')}
                title={t('common:actions.next')}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              disabled
              aria-label={t('common:actions.next')}
              className="h-7 w-7 md:h-8 md:w-8 text-workspace-muted hover:text-workspace-text"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        {isMobile && isCodeChallenge && (
          <Button
            size="sm"
            variant="outline"
            onClick={onRunCode}
            disabled={isRunning}
            aria-busy={isRunning}
            aria-label={
              isRunning
                ? t('common:messages.loading')
                : t('common:actions.runCode')
            }
            className="font-bold border-brand-orange text-[var(--brand-orange-text)] hover:bg-brand-orange/10"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </Button>
        )}

        {challenge.tutorial && (
          <Link
            to={LocaleRoutes.learnDetail}
            params={localeSlugParams(locale, challenge.tutorial.slug)}
            title={t('challenges:page.reviewTutorial', {
              title: challenge.tutorial.title,
            })}
            aria-label={t('challenges:page.reviewTutorial', {
              title: challenge.tutorial.title,
            })}
          >
            <Button
              variant="ghost"
              size="sm"
              className="font-bold text-workspace-muted hover:text-workspace-text"
            >
              <BookOpen className="h-4 w-4 mr-2" aria-hidden="true" />
              <span className="hidden md:inline">
                {t('common:navigation.learn')}
              </span>
            </Button>
          </Link>
        )}

        {challenge.hints && challenge.hints.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                aria-label={t('challenges:hints.title', 'Hints')}
                className="font-bold border border-workspace-border text-workspace-muted hover:text-workspace-text h-8 md:h-9 px-2 md:px-3"
              >
                <Lightbulb className="h-4 w-4 md:mr-2 text-yellow-500" />
                <span className="hidden md:inline">
                  {t('challenges:hints.title', 'Hints')}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-[350px] md:w-[450px] max-h-[450px] overflow-y-auto bg-[var(--paper-surface)] text-[var(--graphite)] border-[var(--soft-border)]"
            >
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>
                  {t('challenges:hints.availableHints', 'Available Hints')}
                </span>
                <Badge
                  variant="secondary"
                  className="text-[10px] bg-yellow-500/10 text-yellow-700 border-yellow-500/20"
                >
                  {revealedHintsCount} / {challenge.hints.length}
                </Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              {/* Revealed Hints */}
              {challenge.hints.slice(0, revealedHintsCount).map((hint, i) => (
                <DropdownMenuItem
                  key={i}
                  className="text-xs break-words whitespace-normal p-3 items-start focus:bg-accent focus:text-accent-foreground border-b border-border/10 last:border-0"
                >
                  <div className="flex flex-col gap-1 w-full">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[10px] uppercase text-brand-warning">
                        {i === 0 ? 'Concept' : i === 1 ? 'Syntax' : 'Code'}
                      </span>
                    </div>
                    <span className="flex-1 leading-relaxed text-[var(--graphite)]">
                      {hint}
                    </span>
                  </div>
                </DropdownMenuItem>
              ))}

              {/* Reveal Button */}
              {revealedHintsCount < challenge.hints.length && (
                <div className="p-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs font-bold bg-brand-warning/10 hover:bg-brand-warning/20 border-brand-warning/30 text-brand-warning h-9"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setRevealedHintsCount(revealedHintsCount + 1);
                    }}
                  >
                    <Eye className="h-3 w-3 mr-2" />
                    {revealedHintsCount === 0
                      ? t('challenges:hints.revealFirst', 'Reveal First Tip')
                      : t('challenges:hints.revealNext', 'Reveal Next Tip')}
                  </Button>
                </div>
              )}

              {challenge.hints.length === 0 && (
                <div className="p-8 text-center text-muted-foreground text-xs italic">
                  {t(
                    'challenges:hints.noneAvailable',
                    'No specific tips available for this challenge.',
                  )}
                </div>
              )}

              {!challenge.isCompleted && (
                <>
                  <DropdownMenuSeparator />
                  <div className="p-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onOpenHintDialog();
                      }}
                      disabled={
                        isHintPending ||
                        !userId ||
                        revealedHintsCount < (challenge.hints?.length || 0)
                      }
                      className={cn(
                        'w-full justify-start font-bold h-9 px-3 transition-colors duration-150',
                        hintUsed
                          ? 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20'
                          : !userId
                            ? 'opacity-50 cursor-not-allowed'
                            : revealedHintsCount <
                                (challenge.hints?.length || 0)
                              ? 'opacity-40 cursor-not-allowed'
                              : 'text-amber-600 hover:bg-amber-500/10 hover:text-amber-700',
                      )}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center">
                          {isHintPending ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin motion-reduce:animate-none" />
                          ) : (
                            <Sparkles className="h-4 w-4 mr-2" />
                          )}
                          <span className="text-xs">
                            {hintUsed
                              ? t(
                                  'challenges:hints.showAgain',
                                  'Show AI Hint Again',
                                )
                              : t('challenges:hints.button')}
                          </span>
                        </div>
                        {revealedHintsCount < (challenge.hints?.length || 0) ? (
                          <Badge
                            variant="outline"
                            className="text-[9px] uppercase border-muted-foreground/30 text-muted-foreground"
                          >
                            Locked
                          </Badge>
                        ) : (
                          !hintUsed && (
                            <Badge
                              variant="secondary"
                              className="bg-amber-500/20 text-amber-700 text-[10px]"
                            >
                              {t('challenges:hints.penalty')}
                            </Badge>
                          )
                        )}
                      </div>
                    </Button>

                    {!userId ? (
                      <p className="text-[10px] text-muted-foreground px-3 mt-1 italic">
                        {t('challenges:hints.loginRequired')}
                      </p>
                    ) : (
                      revealedHintsCount < (challenge.hints?.length || 0) && (
                        <p className="text-[10px] text-muted-foreground px-3 mt-1 italic">
                          {t(
                            'challenges:hints.unlockPrereq',
                            'Reveal all tips first to unlock AI help.',
                          )}
                        </p>
                      )
                    )}
                  </div>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                onClick={onSubmit}
                disabled={!hasPassed}
                aria-label={t('common:actions.submit')}
                className={cn(
                  'font-bold border border-workspace-border transition-colors duration-150 h-8 md:h-9 px-2 md:px-3',
                  hasPassed
                    ? 'bg-brand-success hover:bg-brand-success/90 text-workspace-text'
                    : 'bg-workspace-elevated text-workspace-muted disabled:opacity-100 cursor-not-allowed',
                )}
                title={!hasPassed ? t('common:actions.submit') : undefined}
              >
                <Send className="h-4 w-4 md:mr-2" />
                <span className="hidden md:inline">
                  {t('common:actions.submit')}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Submit solution (⌘/Ctrl + Shift + Enter)</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
