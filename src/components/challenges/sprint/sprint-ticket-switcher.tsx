import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import type {
  SprintTicketMetadata,
  SprintTicketNavItem,
} from '@/lib/content.types';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import { isSprintTicketCompleted } from '@/lib/sprint-progress';
import { cn } from '@/lib/utils';

export interface SprintTicketSwitcherProps {
  sprint: SprintTicketMetadata;
  currentSlug: string;
  tickets: SprintTicketNavItem[];
  prevChallenge?: { slug: string; title: string };
  nextChallenge?: { slug: string; title: string };
  locale: string;
  hasPassed: boolean;
  guestCompletedSlugs: readonly string[];
  compact?: boolean;
  isAuthenticated?: boolean;
}

export function SprintTicketSwitcher({
  sprint,
  currentSlug,
  tickets,
  prevChallenge,
  nextChallenge,
  locale,
  hasPassed,
  guestCompletedSlugs,
  compact = false,
  isAuthenticated = false,
}: SprintTicketSwitcherProps) {
  const { t } = useTranslation(['challenges']);

  const isTicketDone = (item: SprintTicketNavItem): boolean =>
    isAuthenticated
      ? Boolean(item.isCompleted)
      : isSprintTicketCompleted(
          item.slug,
          item.isCompleted,
          guestCompletedSlugs,
        ) || (item.slug === currentSlug && hasPassed);

  const totalTickets = tickets.length > 0 ? tickets.length : 5;
  const completedCount = tickets.filter(isTicketDone).length;
  const progressPercent =
    totalTickets > 0 ? Math.round((completedCount / totalTickets) * 100) : 0;

  const currentItem = tickets.find((item) => item.slug === currentSlug);
  const currentOrder = currentItem?.ticketOrder ?? sprint.ticketOrder;
  const isCurrentDone =
    (currentItem ? isTicketDone(currentItem) : false) || hasPassed;

  const prevLabel = t('challenges:sprint.workstation.prevTicket', 'Previous ticket');
  const nextLabel = t('challenges:sprint.workstation.nextTicket', 'Next ticket');
  const switcherHeading = t(
    'challenges:sprint.workstation.switcherHeading',
    'Sprint tickets',
  );

  const navBtnBase = cn(
    'inline-flex shrink-0 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-orange',
    compact ? 'h-7 w-7' : 'h-7 w-7',
  );

  return (
    <nav
      data-testid="sprint-ticket-switcher"
      aria-label={sprint.sprintTitle}
      className={cn(
        'inline-flex shrink-0 items-center rounded-sm border border-workspace-border text-workspace-text',
        compact ? 'bg-workspace-elevated' : 'bg-[#171918]',
      )}
    >
      {/* Previous ticket button/link */}
      {prevChallenge ? (
        <Link
          data-testid="sprint-ticket-prev"
          to={LocaleRoutes.practiceDetail}
          params={localeSlugParams(locale, prevChallenge.slug)}
          preload="intent"
          aria-label={prevLabel}
          title={`${prevLabel}: ${prevChallenge.title}`}
          className={cn(
            navBtnBase,
            'rounded-l-[3px] border-r border-workspace-border text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text',
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      ) : (
        <button
          type="button"
          data-testid="sprint-ticket-prev"
          disabled
          aria-label={prevLabel}
          title={prevLabel}
          className={cn(
            navBtnBase,
            'cursor-not-allowed rounded-l-[3px] border-r border-workspace-border text-workspace-muted/40',
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      {/* Center Dropdown Trigger + Dark Technical Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            data-testid="sprint-ticket-trigger"
            className={cn(
              'inline-flex h-7 items-center whitespace-nowrap font-mono transition-colors hover:bg-workspace-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-orange',
              compact ? 'gap-1.5 px-2 text-[11px]' : 'gap-2 px-2.5 text-xs',
            )}
          >
            {isCurrentDone ? (
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-brand-success"
                aria-hidden="true"
              />
            ) : (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-brand-orange"
                aria-hidden="true"
              />
            )}

            <span className="font-semibold text-workspace-text">
              {sprint.ticketKey}
            </span>

            <span
              className="text-workspace-muted/70"
              aria-hidden="true"
            >
              ·
            </span>

            <span className="tabular-nums text-[11px] text-workspace-muted">
              {currentOrder}/{totalTickets}
            </span>

            {!compact && tickets.length > 0 && (
              <span
                className="hidden items-center gap-0.5 2xl:inline-flex"
                aria-hidden="true"
              >
                {tickets.map((item) => {
                  const done = isTicketDone(item);
                  const current = item.slug === currentSlug;
                  return (
                    <span
                      key={item.slug}
                      className={cn(
                        'h-1 w-2.5 rounded-full transition-colors',
                        done
                          ? 'bg-brand-success'
                          : current
                            ? 'bg-brand-orange'
                            : 'bg-workspace-border',
                      )}
                    />
                  );
                })}
              </span>
            )}

            <ChevronDown
              className="h-3.5 w-3.5 shrink-0 text-workspace-muted"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          data-testid="sprint-ticket-menu"
          align={compact ? 'end' : 'start'}
          collisionPadding={8}
          className="technical-surface w-[min(92vw,380px)] border-workspace-border bg-workspace-panel p-1.5 text-workspace-text shadow-xl"
        >
          {/* Menu Progress Header */}
          <div className="space-y-2 px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-workspace-muted">
                  {switcherHeading}
                </p>
                <p className="truncate text-xs font-semibold text-workspace-text">
                  {sprint.sprintTitle}{' '}
                  <span className="font-mono font-normal text-workspace-muted">
                    {sprint.releaseVersion}
                  </span>
                </p>
              </div>
              <span className="shrink-0 rounded-sm border border-workspace-border bg-workspace-elevated px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#8ee6bf]">
                {t('challenges:sprint.workstation.switcherProgress', {
                  completed: completedCount,
                  total: totalTickets,
                  defaultValue: '{{completed}}/{{total}} green',
                })}
              </span>
            </div>
            <Progress
              value={progressPercent}
              aria-label={switcherHeading}
              className="h-1.5 bg-workspace-elevated [&_[data-slot=progress-indicator]]:bg-brand-success"
            />
          </div>

          <DropdownMenuSeparator className="my-1 bg-workspace-border" />

          {/* All Sprint Tickets */}
          <div className="space-y-0.5">
            {tickets.map((item) => {
              const isCurrent = item.slug === currentSlug;
              const isDone = isTicketDone(item);

              return (
                <DropdownMenuItem
                  key={item.slug}
                  asChild
                  className="cursor-pointer p-0 focus:bg-transparent"
                >
                  <Link
                    data-testid={`sprint-ticket-option-${item.ticketKey}`}
                    to={LocaleRoutes.practiceDetail}
                    params={localeSlugParams(locale, item.slug)}
                    preload="intent"
                    aria-current={isCurrent ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-start gap-2.5 rounded-sm px-2.5 py-2 transition-colors focus-visible:outline-none',
                      isCurrent
                        ? 'border border-brand-orange/35 bg-workspace-elevated text-workspace-text'
                        : 'border border-transparent text-workspace-text hover:bg-workspace-elevated focus:bg-workspace-elevated',
                    )}
                  >
                    <span className="mt-0.5 flex w-4 shrink-0 items-center justify-center">
                      {isDone ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-brand-success"
                          aria-hidden="true"
                        />
                      ) : isCurrent ? (
                        <span
                          className="h-2.5 w-2.5 rounded-full border-2 border-brand-orange bg-brand-orange/30"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="h-3.5 w-3.5 text-workspace-muted/60"
                          aria-hidden="true"
                        />
                      )}
                    </span>

                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-brand-orange">
                          {item.ticketKey}
                        </span>
                        {item.ticketType && (
                          <span className="rounded-sm border border-workspace-border bg-[#171918] px-1.5 py-0.5 font-mono text-[9.5px] leading-none text-workspace-muted">
                            {t(`challenges:sprint.types.${item.ticketType}`)}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="rounded-sm border border-brand-orange/40 bg-brand-orange/15 px-1.5 py-0.5 font-mono text-[9.5px] font-medium leading-none text-workspace-text">
                            {t(
                              'challenges:sprint.workstation.currentTicket',
                              'Current',
                            )}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs leading-snug text-workspace-text">
                        {item.title}
                      </span>
                    </span>

                    <span className="mt-1 shrink-0">
                      {isDone ? (
                        <Check
                          className="h-3.5 w-3.5 text-brand-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight
                          className="h-3 w-3 text-workspace-muted/70"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </div>

          <DropdownMenuSeparator className="my-1 bg-workspace-border" />

          {/* Release Hub & Sign-Off Footer Link */}
          <DropdownMenuItem
            asChild
            className="cursor-pointer p-0 focus:bg-transparent"
          >
            <Link
              data-testid="sprint-switcher-hub-link"
              to={LocaleRoutes.practice}
              params={localeParams(locale)}
              search={{ sprint: sprint.sprintId }}
              className="flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 font-mono text-[11px] font-medium text-workspace-text transition-colors hover:bg-workspace-elevated focus:bg-workspace-elevated focus-visible:outline-none"
            >
              <span className="truncate">
                {t('challenges:sprint.workstation.openReleaseHub', {
                  version: sprint.releaseVersion,
                  defaultValue: 'Release {{version}} Hub & Sign-Off',
                })}
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-brand-orange"
                aria-hidden="true"
              />
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Next ticket button/link */}
      {nextChallenge ? (
        <Link
          data-testid="sprint-ticket-next"
          to={LocaleRoutes.practiceDetail}
          params={localeSlugParams(locale, nextChallenge.slug)}
          preload="intent"
          aria-label={nextLabel}
          title={`${nextLabel}: ${nextChallenge.title}`}
          className={cn(
            navBtnBase,
            'rounded-r-[3px] border-l border-workspace-border text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text',
          )}
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      ) : (
        <button
          type="button"
          data-testid="sprint-ticket-next"
          disabled
          aria-label={nextLabel}
          title={nextLabel}
          className={cn(
            navBtnBase,
            'cursor-not-allowed rounded-r-[3px] border-l border-workspace-border text-workspace-muted/40',
          )}
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </nav>
  );
}
