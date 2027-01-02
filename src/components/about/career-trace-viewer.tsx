import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CareerTraceAssertion {
  metric: string;
  text: string;
}

export interface CareerTraceChapter {
  id: string;
  step: string;
  period: string;
  mobilePeriod: string;
  tabLabel: string;
  role: string;
  org: string;
  location: string;
  mode: string;
  summary: string;
  assertions: CareerTraceAssertion[];
  artifactFile: string;
  artifactCode: string;
  stack: string[];
  takeaway: string;
}

export interface CareerTraceCopy {
  chromeUri: string;
  shortChromeUri: string;
  verifiedBadge: string;
  playLabel: string;
  pauseLabel: string;
  replayLabel: string;
  tablistLabel: string;
  actionLogLabel: string;
  artifactLabel: string;
  takeawayLabel: string;
  prevLabel: string;
  nextLabel: string;
  chapterLabel: string;
  keyboardHint: string;
  chapters: CareerTraceChapter[];
}

interface CareerTraceViewerProps {
  copy: CareerTraceCopy;
  className?: string;
}

const AUTO_PLAY_INTERVAL_MS = 4200;

export function CareerTraceViewer({ copy, className }: CareerTraceViewerProps) {
  const { chapters } = copy;
  const lastIndex = Math.max(chapters.length - 1, 0);
  const [activeIndex, setActiveIndex] = useState(lastIndex);
  const [isPlaying, setIsPlaying] = useState(false);

  const instanceId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Sync `hidden="until-found"` for find-in-page discoverability on inactive tabs
  // without relying on non-standard JSX prop casts.
  useEffect(() => {
    const cleanups: Array<() => void> = [];

    panelRefs.current.forEach((panel, index) => {
      if (!panel) return;

      if (index === activeIndex) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }

      const handleBeforeMatch = () => {
        setIsPlaying(false);
        setActiveIndex(index);
      };

      panel.addEventListener('beforematch', handleBeforeMatch);
      cleanups.push(() => {
        panel.removeEventListener('beforematch', handleBeforeMatch);
      });
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [activeIndex, chapters.length]);

  // Step through chapters chronologically when Play is active.
  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => {
        if (current >= lastIndex) {
          setIsPlaying(false);
          return lastIndex;
        }
        return current + 1;
      });
    }, AUTO_PLAY_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, lastIndex]);

  const selectChapter = (index: number, focusTab = false) => {
    const clamped = Math.max(0, Math.min(index, lastIndex));
    setIsPlaying(false);
    setActiveIndex(clamped);
    if (focusTab) {
      tabRefs.current[clamped]?.focus();
    }
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let targetIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      targetIndex = (index + 1) % chapters.length;
    } else if (event.key === 'ArrowLeft') {
      targetIndex = (index - 1 + chapters.length) % chapters.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = lastIndex;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      selectChapter(targetIndex, true);
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (activeIndex >= lastIndex) {
      setActiveIndex(0);
    }
    setIsPlaying(true);
  };

  const isAtEnd = activeIndex >= lastIndex;
  const currentStepFormatted = String(activeIndex + 1).padStart(2, '0');
  const totalStepFormatted = String(chapters.length).padStart(2, '0');

  return (
    <div
      data-testid="career-trace-viewer"
      className={cn(
        'relative rounded-2xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-2 shadow-[0_20px_50px_rgba(29,29,27,0.06)] sm:p-4',
        className,
      )}
    >
      <div className="surface-dark overflow-hidden rounded-xl border border-[#393c38] bg-[#171918] text-[#f2f1ec]">
        {/* Trace window chrome — single clean row on every viewport */}
        <div className="flex items-center justify-between gap-2 border-b border-[#393c38] bg-[#131514] px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#c74b42]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#b78327]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#23856d]" />
            </span>
            <Terminal
              className="hidden h-3.5 w-3.5 shrink-0 text-[var(--brand-orange)] sm:block"
              aria-hidden="true"
            />
            <span className="truncate font-mono text-[10px] text-[#c9c7bf] sm:hidden">
              {copy.shortChromeUri}
            </span>
            <span className="hidden truncate font-mono text-[11px] text-[#c9c7bf] sm:inline">
              {copy.chromeUri}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#5cc4a8]/35 bg-[#5cc4a8]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#5cc4a8] md:inline-flex">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {copy.verifiedBadge}
            </span>
            <button
              type="button"
              data-testid="career-trace-play"
              aria-pressed={isPlaying}
              onClick={handleTogglePlay}
              className="inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#4a4e49] bg-[#202321] px-2.5 py-1 font-mono text-[10px] font-medium text-[#f2f1ec] transition-colors hover:border-[var(--brand-orange)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] sm:px-3 sm:text-[11px]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.pauseLabel}</span>
                </>
              ) : isAtEnd ? (
                <>
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.replayLabel}</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{copy.playLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4-column no-scroll timeline tablist on mobile & desktop */}
        <div
          role="tablist"
          aria-label={copy.tablistLabel}
          className="grid grid-cols-4 border-b border-[#393c38] bg-[#1a1d1b]"
        >
          {chapters.map((chapter, index) => {
            const isSelected = index === activeIndex;
            const tabId = `${instanceId}-tab-${chapter.id}`;

            return (
              <button
                key={chapter.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={tabId}
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => selectChapter(index)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  'about-trace-tab flex min-w-0 flex-col items-start gap-0.5 border-r border-[#2b2e2b] px-2.5 py-2.5 text-left transition-colors last:border-r-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-orange)] md:gap-1 md:px-4 md:py-3',
                  isSelected
                    ? 'bg-[#202321] text-[#f2f1ec]'
                    : 'bg-transparent text-[#a5a69f] hover:bg-[#202321]/55 hover:text-[#f2f1ec]',
                )}
              >
                <span className="flex w-full items-center justify-between gap-1 font-mono text-[10px] uppercase tracking-[0.08em] md:tracking-[0.12em]">
                  <span
                    className={cn(
                      'truncate',
                      isSelected
                        ? 'text-[var(--brand-orange)]'
                        : 'text-[#a5a69f]',
                    )}
                  >
                    <span className="md:hidden">{chapter.step}</span>
                    <span className="hidden md:inline">
                      {chapter.step} / {chapter.period}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-1.5 w-1.5 shrink-0 rounded-full md:h-2 md:w-2',
                      isSelected ? 'bg-[#5cc4a8]' : 'bg-[#3e423d]',
                    )}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className="w-full truncate font-mono text-xs font-medium tabular-nums md:hidden"
                >
                  {chapter.mobilePeriod}
                </span>
                <span className="sr-only md:not-sr-only md:block md:w-full md:truncate md:text-sm md:font-medium">
                  {chapter.tabLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tabpanel stack — zero padding/border/bg directly on [role="tabpanel"] */}
        <div className="grid min-w-0 grid-cols-1">
          {chapters.map((chapter, index) => {
            const isSelected = index === activeIndex;
            const tabId = `${instanceId}-tab-${chapter.id}`;
            const panelId = `${instanceId}-panel-${chapter.id}`;

            return (
              <div
                key={chapter.id}
                ref={(el) => {
                  panelRefs.current[index] = el;
                }}
                role="tabpanel"
                id={panelId}
                aria-labelledby={tabId}
                hidden={!isSelected}
                tabIndex={isSelected ? 0 : undefined}
                className="col-start-1 row-start-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-orange)]"
              >
                <div className="grid min-w-0 grid-cols-1 gap-5 p-4 sm:gap-6 sm:p-7 lg:grid-cols-[1.18fr_0.82fr] lg:gap-8">
                  {/* Left: Action Log / Impact Assertions */}
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--brand-orange)]">
                      {copy.actionLogLabel} · {chapter.step}
                    </p>
                    <h3 className="mt-2.5 text-xl font-semibold leading-tight tracking-[-0.03em] text-[#f2f1ec] sm:text-[1.7rem]">
                      {chapter.role}
                    </h3>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#b8b9b2]">
                      <span className="flex flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
                        <span className="text-[#f2f1ec]">{chapter.org}</span>
                        <span
                          aria-hidden="true"
                          className="hidden text-[#5d615d] sm:inline"
                        >
                          ·
                        </span>
                        <span>{chapter.location}</span>
                      </span>
                      <span className="rounded bg-[#292c29] px-2 py-0.5 text-[10px] text-[#e7ba73]">
                        {chapter.mode}
                      </span>
                    </div>

                    <p className="mt-4 text-sm leading-6 text-[#d4d3cc] sm:text-[15px]">
                      {chapter.summary}
                    </p>

                    <ul className="mt-5 space-y-2.5 sm:space-y-3">
                      {chapter.assertions.map((assertion) => (
                        <li
                          key={assertion.metric}
                          className="flex items-start gap-2.5 rounded-lg border border-[#2f332e] bg-[#202321] px-3 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#5cc4a8]"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="font-mono text-xs font-medium tabular-nums text-[#5cc4a8]">
                              {assertion.metric}
                            </span>
                            <p className="mt-0.5 text-sm leading-5 text-[#e4e3dc]">
                              {assertion.text}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Right: Engineering Artifact Snapshot & Mentor Takeaway */}
                  <div className="flex min-w-0 flex-col gap-4">
                    <div className="min-w-0 overflow-hidden rounded-lg border border-[#323531] bg-[#141615]">
                      <div className="flex items-center justify-between gap-2 border-b border-[#292c29] px-3.5 py-2 font-mono text-[10px] text-[#a5a69f]">
                        <span className="truncate text-[#e4e3dc]">
                          {chapter.artifactFile}
                        </span>
                        <span className="shrink-0 uppercase tracking-[0.12em]">
                          {copy.artifactLabel}
                        </span>
                      </div>
                      <pre className="scrollbar-thin max-w-full overflow-x-auto p-3.5 font-mono text-[11px] leading-5 text-[#e9e8e1] sm:p-4">
                        <code>{chapter.artifactCode}</code>
                      </pre>
                      <div className="flex flex-wrap gap-1.5 border-t border-[#292c29] px-3.5 py-3">
                        {chapter.stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded border border-[#393c38] bg-[#202321] px-2 py-0.5 font-mono text-[10px] text-[#c9c7bf]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-auto rounded-r-lg border-l-2 border-[var(--brand-orange)] bg-[#202321] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--brand-orange)]">
                        {copy.takeawayLabel}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[#d8d7d0]">
                        {chapter.takeaway}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom scrubber footer */}
        <div className="flex items-center justify-between gap-2 border-t border-[#393c38] bg-[#131514] px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => selectChapter(activeIndex - 1)}
              className="inline-flex min-h-9 items-center gap-1 rounded-md border border-[#393c38] bg-[#202321] px-2.5 py-1 font-mono text-[11px] text-[#e4e3dc] transition-colors hover:border-[#60635d] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.prevLabel}</span>
            </button>
            <button
              type="button"
              disabled={activeIndex >= lastIndex}
              onClick={() => selectChapter(activeIndex + 1)}
              className="inline-flex min-h-9 items-center gap-1 rounded-md border border-[#393c38] bg-[#202321] px-2.5 py-1 font-mono text-[11px] text-[#e4e3dc] transition-colors hover:border-[#60635d] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
            >
              <span>{copy.nextLabel}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#a5a69f]">
            <span className="hidden sm:inline">{copy.keyboardHint}</span>
            <span className="whitespace-nowrap tabular-nums text-[#f2f1ec]">
              {copy.chapterLabel} {currentStepFormatted} / {totalStepFormatted}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
