import { useRef, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { omitUndefined } from '@/lib/omit-undefined';
import {
  usePlaygroundState,
  useChallengeExecution,
  PlaygroundHeader,
  PlaygroundGoalBar,
  PlaygroundMobileLayout,
  PlaygroundDesktopLayout,
  ResetConfirmDialog,
  HintConfirmDialog,
  SolutionConfirmDialog,
  HintDisplayPanel,
  LoadingOverlay,
  PracticeModeBanner,
} from './playground';
import { SprintWorkstationHeader } from './sprint/sprint-workstation-header';
import { SprintWorkstationLayout } from './sprint/sprint-workstation-layout';
import type { ChallengePlaygroundProps } from './playground';

const COMPACT_DESKTOP_QUERY = '(min-width: 1024px) and (max-width: 1279px)';

/**
 * ChallengePlayground - Main challenge solving interface
 *
 * Refactored in 2026 for improved maintainability.
 * This component acts as an orchestrator that composes smaller components
 * and delegates logic to custom hooks.
 */
export function ChallengePlayground(props: ChallengePlaygroundProps) {
  const { challenge, className } = props;

  // Initialize state and execution logic
  const state = usePlaygroundState(props);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);
  const execution = useChallengeExecution(state, props, previewIframeRef);
  const isSprintWorkstation = Boolean(challenge.sprint) && !state.isMobile;

  // Keep Incident Brief open by default on SSR and initial hydration; useEffect below auto-collapses on 1024-1279px desktops
  const [briefOpen, setBriefOpen] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia(COMPACT_DESKTOP_QUERY);
    setBriefOpen(!mediaQuery.matches);
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setBriefOpen(!event.matches);
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  const {
    handleRunCode,
    handleValidateSelector,
    handleSubmit,
    confirmReset,
    hintMutation,
    solutionMutation,
  } = execution;

  // Fallback: If layout isn't ready after 5 seconds, force it.
  // This prevents infinite loading if the editor fails to report ready.
  useEffect(() => {
    if (!state.isLayoutReady && state.isCodeChallenge) {
      const timer = setTimeout(() => {
        console.warn(
          '[ChallengePlayground] Layout load timeout - forcing ready state',
        );
        state.setIsLayoutReady(true);
      }, 5000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [state.isLayoutReady, state.isCodeChallenge]);

  // Keyboard Shortcuts (Cmd/Ctrl + Enter to run, + Shift + Enter to submit, + B to toggle Brief)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Run: Cmd/Ctrl + Enter
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        if (state.isCodeChallenge && !state.isRunning) {
          void handleRunCode();
        } else if (state.isSelectorChallenge && state.selector) {
          handleValidateSelector();
        }
      }

      // Submit: Cmd/Ctrl + Shift + Enter
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        if (state.hasPassed) {
          handleSubmit();
        }
      }

      // Toggle Incident Brief: Cmd/Ctrl + B (Sprint Workstation only)
      if (
        isSprintWorkstation &&
        (e.metaKey || e.ctrlKey) &&
        !e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === 'b'
      ) {
        e.preventDefault();
        setBriefOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleRunCode,
    handleValidateSelector,
    handleSubmit,
    isSprintWorkstation,
    state.isCodeChallenge,
    state.isSelectorChallenge,
    state.isRunning,
    state.selector,
    state.hasPassed,
  ]);

  const hasFailedRun =
    !state.hasPassed &&
    !state.isRunning &&
    (state.failedAttempts > 0 ||
      state.testResults.some((result) => !result.passed));

  const toggleBrief = () => setBriefOpen((prev) => !prev);

  return (
    <div
      className={cn(
        'workspace-shell relative flex h-full min-w-0 flex-col overflow-hidden bg-workspace-background',
        isSprintWorkstation && 'technical-surface',
        className,
      )}
    >
      {/* Practice Mode Banner (Skill Drills only; Sprint Workstation shows CI pill) */}
      {challenge.isCompleted && !isSprintWorkstation && <PracticeModeBanner />}

      {/* Header with Nav and Buttons */}
      {isSprintWorkstation ? (
        <SprintWorkstationHeader
          challenge={challenge}
          locale={state.locale}
          isRunning={state.isRunning}
          hasPassed={state.hasPassed}
          hasFailedRun={hasFailedRun}
          briefOpen={briefOpen}
          onToggleBrief={toggleBrief}
          onRunCode={() => void handleRunCode()}
          onSubmit={handleSubmit}
          isAuthenticated={Boolean(props.userId)}
        />
      ) : (
        <PlaygroundHeader
          challenge={challenge}
          locale={state.locale}
          {...omitUndefined({ userId: props.userId })}
          isMobile={state.isMobile}
          isCodeChallenge={state.isCodeChallenge}
          isRunning={state.isRunning}
          hasPassed={state.hasPassed}
          hintUsed={state.hintUsed}
          isHintPending={hintMutation.isPending}
          onRunCode={() => void handleRunCode()}
          onOpenHintDialog={() => {
            if (state.storedHint) {
              state.setHintContent(state.storedHint);
            } else {
              state.setIsHintDialogOpen(true);
            }
          }}
          onSubmit={handleSubmit}
          revealedHintsCount={state.revealedHintsCount}
          setRevealedHintsCount={state.setRevealedHintsCount}
        />
      )}

      {/* Persistent Goal Bar — hidden while Instructions tab is active or on Sprint tickets */}
      {state.activeTab !== 'instructions' && !challenge.sprint && (
        <PlaygroundGoalBar description={challenge.description} />
      )}

      {/* Main content - uses Skeleton until ready */}
      <div className="flex-1 overflow-hidden relative flex flex-col">
        <div
          className={cn(
            'flex-1 flex flex-col min-h-0 transition-opacity duration-200 ease-(--ease-ui-out)',
            state.isLayoutReady ? 'opacity-100' : 'opacity-0 invisible',
          )}
        >
          {state.isMobile ? (
            <PlaygroundMobileLayout
              challenge={challenge}
              state={state}
              execution={execution}
              previewIframeRef={previewIframeRef}
              {...omitUndefined({ userId: props.userId })}
            />
          ) : isSprintWorkstation ? (
            <SprintWorkstationLayout
              challenge={challenge}
              state={state}
              execution={execution}
              previewIframeRef={previewIframeRef}
              briefOpen={briefOpen}
              onToggleBrief={toggleBrief}
              {...omitUndefined({ userId: props.userId })}
            />
          ) : (
            <PlaygroundDesktopLayout
              challenge={challenge}
              state={state}
              execution={execution}
              previewIframeRef={previewIframeRef}
              {...omitUndefined({ userId: props.userId })}
            />
          )}
        </div>

        {/* Loading Overlay (Fade out when ready) */}
        {!state.isLayoutReady && <LoadingOverlay />}
      </div>

      {/* Dialogs & Popups */}
      <ResetConfirmDialog
        open={state.isResetConfirmOpen}
        onOpenChange={state.setIsResetConfirmOpen}
        onConfirm={() => void confirmReset()}
      />

      <HintConfirmDialog
        open={state.isHintDialogOpen}
        onOpenChange={state.setIsHintDialogOpen}
        onConfirm={() => hintMutation.mutate()}
        isPending={hintMutation.isPending}
      />

      <SolutionConfirmDialog
        open={state.isSolutionConfirmOpen}
        onOpenChange={state.setIsSolutionConfirmOpen}
        onConfirm={() => solutionMutation.mutate()}
        isPending={solutionMutation.isPending}
      />

      {state.hintContent && (
        <HintDisplayPanel
          content={state.hintContent}
          onClose={() => state.setHintContent(null)}
        />
      )}
    </div>
  );
}

export default ChallengePlayground;
