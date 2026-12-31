import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { localeParams, localeSlugParams, LocaleRoutes } from '@/lib/navigation';
import { omitUndefined } from '@/lib/omit-undefined';
import { cn } from '@/lib/utils';
import { WebComponentPreview } from '../web-component-preview';
import { defaultSelectorStyles, e2eSelectorStyles } from '../playground/constants';
import type { Challenge, PlaygroundState } from '../playground/types';
import type { ChallengeExecution } from '../playground/use-challenge-execution';
import { getInitialVfsPath } from '../playground/use-playground-state';
import { SprintIdePanel } from './sprint-ide-panel';
import { resolvePreviewConfig } from './sprint-preview-helpers';
import { SprintTicketPanel } from './sprint-ticket-panel';
import { SprintTraceRunner } from './sprint-trace-runner';

export interface SprintWorkstationLayoutProps {
  challenge: Challenge;
  state: PlaygroundState;
  execution: ChallengeExecution;
  previewIframeRef: React.RefObject<HTMLIFrameElement | null>;
  briefOpen?: boolean;
  onToggleBrief?: () => void;
  userId?: string;
  isSubmitting?: boolean;
}

export function SprintWorkstationLayout({
  challenge,
  state,
  execution,
  previewIframeRef,
  briefOpen,
  onToggleBrief,
  userId,
  isSubmitting,
}: SprintWorkstationLayoutProps) {
  const { t } = useTranslation(['challenges']);
  const [uncontrolledBriefOpen, setUncontrolledBriefOpen] = useState(true);
  const [tipsTriggerVersion, setTipsTriggerVersion] = useState(0);

  const isBriefOpen = briefOpen ?? uncontrolledBriefOpen;
  const handleToggleBrief = () => {
    if (onToggleBrief) {
      onToggleBrief();
    } else {
      setUncontrolledBriefOpen((prev) => !prev);
    }
  };

  const {
    currentVfsPath,
    setCurrentVfsPath,
    activeStageId,
    setActiveStageId,
    pickedLocator,
    setPickedLocator,
  } = state;

  const sprint = challenge.sprint;
  const hintsCount = challenge.hints?.length ?? 0;
  const isVerified = state.hasPassed || Boolean(challenge.isCompleted);

  const previewConfig = resolvePreviewConfig(
    challenge,
    currentVfsPath,
    activeStageId,
    {
      active: Boolean(state.executionHtmlSnapshot),
      url: state.executionSnapshotUrl,
      stageId: state.executionSnapshotStageId,
    },
  );

  const clearExecutionSnapshot = () => {
    state.setExecutionHtmlSnapshot(null);
    state.setExecutionSnapshotUrl(null);
    state.setExecutionSnapshotStageId(null);
  };

  const handleOpenArtifact = (path: string) => {
    execution.handleSelectFile(path);
  };

  const handleBriefTipsClick = () => {
    if (state.revealedHintsCount < hintsCount) {
      execution.handleRevealNextHint();
    }
    setTipsTriggerVersion((prev) => prev + 1);
  };

  const handleCopyPickedLocator = () => {
    if (!pickedLocator) return;
    void navigator.clipboard?.writeText(pickedLocator);
    toast.success(
      t('challenges:playground.locatorCopied', {
        locator: pickedLocator,
        defaultValue: 'Copied: {{locator}}',
      }),
    );
  };

  const nextTicketKey = challenge.nextChallenge
    ? (challenge.sprintTickets?.find(
        (item) => item.slug === challenge.nextChallenge?.slug,
      )?.ticketKey ?? challenge.nextChallenge.title)
    : undefined;

  return (
    <div
      data-testid="sprint-workstation-layout"
      className="flex min-h-0 flex-1 overflow-hidden bg-[#171918] text-workspace-text"
    >
      {/* 3-Pane Resizable Studio Workstation */}
      <PanelGroup
        direction="horizontal"
        autoSaveId="sprint-workstation-v2"
        className="min-w-0 flex-1"
      >
        {/* Pane 1: Collapsible Incident Brief Rail with Sticky Post-Pass Footer */}
        {isBriefOpen && (
          <>
            <Panel
              id="sprint-brief-rail"
              order={1}
              defaultSize={24}
              minSize={18}
              maxSize={36}
              className="flex min-h-0 flex-col bg-workspace-panel"
            >
              <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-workspace-border px-3">
                <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-workspace-muted">
                  {t('challenges:sprint.workstation.incidentBrief', 'Incident Brief')}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {hintsCount > 0 && (
                    <button
                      type="button"
                      data-testid="brief-tips-btn"
                      onClick={handleBriefTipsClick}
                      title={t(
                        'challenges:sprint.workspace.engineeringTips',
                        'Engineering tips',
                      )}
                      className={cn(
                        'inline-flex h-6 items-center gap-1 rounded-sm border px-2 font-mono text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                        state.revealedHintsCount > 0
                          ? 'border-brand-warning/40 bg-brand-warning/10 text-[#fcd34d]'
                          : 'border-workspace-border bg-workspace-elevated text-workspace-muted hover:text-workspace-text',
                      )}
                    >
                      <Lightbulb
                        className="h-3 w-3 shrink-0 text-[#fcd34d]"
                        aria-hidden="true"
                      />
                      <span>
                        {t('challenges:sprint.workstation.tipsShort', 'Tips')}
                      </span>
                      <span className="tabular-nums opacity-80">
                        ({state.revealedHintsCount}/{hintsCount})
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleBrief}
                    aria-label={t(
                      'challenges:sprint.workstation.hideBrief',
                      'Hide brief',
                    )}
                    title={t(
                      'challenges:sprint.workstation.hideBrief',
                      'Hide brief',
                    )}
                    className="rounded-sm p-1 text-workspace-muted transition-colors hover:bg-workspace-elevated hover:text-workspace-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
                <SprintTicketPanel
                  challenge={challenge}
                  locale={state.locale}
                  hasPassed={state.hasPassed}
                  revealedHintsCount={state.revealedHintsCount}
                  onRevealNextHint={execution.handleRevealNextHint}
                  hideBrowserCta={true}
                  onOpenBrowser={() => undefined}
                  compactHeader={true}
                  activeFilePath={state.selectedFile}
                  onOpenArtifact={handleOpenArtifact}
                  hideStickyPassFooter={true}
                  tipsTriggerVersion={tipsTriggerVersion}
                />
              </div>

              {isVerified && sprint && (() => {
                const needsApprovalSave =
                  Boolean(userId) && !challenge.isCompleted && state.hasPassed;
                const xpAward = state.hasRevealedSolution ? 0 : challenge.xp;
                return (
                <div
                  data-testid="sprint-sticky-pass-footer"
                  className="shrink-0 border-t border-brand-success/35 bg-[#18221e] px-3.5 py-2.5"
                >
                  <div data-testid="sprint-pass-note" className="space-y-2">
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8ee6bf]">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        {t('challenges:sprint.workspace.postPassTitle')}
                      </p>
                      <p className="line-clamp-2 text-xs leading-4.5 text-workspace-text/90">
                        {needsApprovalSave
                          ? t('challenges:sprint.workspace.approveToSave', {
                              xp: xpAward,
                            })
                          : sprint.passNote}
                      </p>
                    </div>
                    {needsApprovalSave && (
                      <Button
                        type="button"
                        size="sm"
                        data-testid="sprint-sticky-approve-btn"
                        disabled={isSubmitting}
                        onClick={execution.handleSubmit}
                        className="h-7 w-full justify-between gap-1.5 rounded-sm bg-brand-success px-2.5 font-mono text-[11px] font-medium text-white hover:bg-brand-success/90"
                      >
                        <span className="truncate">
                          {t('challenges:sprint.workspace.approveToSaveCta', {
                            xp: xpAward,
                          })}
                        </span>
                        <ShieldCheck
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </Button>
                    )}
                    {challenge.nextChallenge && nextTicketKey ? (
                      <Button
                        asChild
                        size="sm"
                        variant={needsApprovalSave ? 'outline' : 'default'}
                        className={cn(
                          'h-7 w-full justify-between gap-1.5 rounded-sm px-2.5 font-mono text-[11px] font-medium',
                          needsApprovalSave
                            ? 'border-brand-success/40 bg-transparent text-[#8ee6bf] hover:bg-brand-success/10 hover:text-white'
                            : 'bg-brand-success text-white hover:bg-brand-success/90',
                        )}
                      >
                        <Link
                          to={LocaleRoutes.practiceDetail}
                          params={localeSlugParams(
                            state.locale,
                            challenge.nextChallenge.slug,
                          )}
                        >
                          <span className="truncate">
                            {t('challenges:sprint.workspace.nextTicket', {
                              key: nextTicketKey,
                            })}
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        asChild
                        size="sm"
                        variant={needsApprovalSave ? 'outline' : 'default'}
                        className={cn(
                          'h-7 w-full justify-between gap-1.5 rounded-sm px-2.5 font-mono text-[11px] font-medium',
                          needsApprovalSave
                            ? 'border-brand-success/40 bg-transparent text-[#8ee6bf] hover:bg-brand-success/10 hover:text-white'
                            : 'bg-brand-success text-white hover:bg-brand-success/90',
                        )}
                      >
                        <Link
                          to={LocaleRoutes.practice}
                          params={localeParams(state.locale)}
                          search={{ sprint: sprint.sprintId }}
                        >
                          <span className="truncate">
                            {t('challenges:sprint.workspace.returnToSignoff')}
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
                );
              })()}
            </Panel>
            <PanelResizeHandle className="w-px cursor-col-resize bg-workspace-border transition-colors hover:w-[3px] hover:bg-brand-orange/70" />
          </>
        )}

        {/* Pane 2: Center IDE + Playwright Trace/Network Dock */}
        <Panel
          id="sprint-center-ide"
          order={2}
          defaultSize={isBriefOpen ? 44 : 56}
          minSize={30}
          className="flex min-h-0 flex-col bg-[#171918]"
        >
          <PanelGroup
            direction="vertical"
            autoSaveId="sprint-ide-vertical-v2"
            className="flex-1"
          >
            <Panel defaultSize={66} minSize={32} className="min-h-0">
              <SprintIdePanel
                challenge={challenge}
                state={state}
                {...omitUndefined({ userId })}
                onRunCode={() => {
                  void execution.handleRunCode();
                }}
                onReset={execution.handleReset}
                onFileChange={execution.handleFileChange}
                onSelectFile={execution.handleSelectFile}
                onCloseFile={execution.handleCloseFile}
                onReady={() => state.setIsLayoutReady(true)}
              />
            </Panel>

            <PanelResizeHandle className="h-px cursor-row-resize bg-workspace-border transition-colors hover:h-[3px] hover:bg-brand-orange/70" />

            <Panel defaultSize={34} minSize={18} className="min-h-0">
              <SprintTraceRunner
                challenge={challenge}
                state={state}
                onRevealNextHint={execution.handleRevealNextHint}
                onRequestSolution={() => state.setIsSolutionConfirmOpen(true)}
                onApplySolution={execution.handleApplySolution}
                isLoadingSolution={execution.solutionMutation.isPending}
                onSubmit={execution.handleSubmit}
                onRunCode={() => {
                  void execution.handleRunCode();
                }}
                isAuthenticated={Boolean(userId)}
                {...omitUndefined({ isSubmitting })}
              />
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle className="w-px cursor-col-resize bg-workspace-border transition-colors hover:w-[3px] hover:bg-brand-orange/70" />

        {/* Pane 3: Flush Live Chromium Browser */}
        <Panel
          id="sprint-live-browser"
          order={3}
          defaultSize={isBriefOpen ? 32 : 44}
          minSize={24}
          className="flex min-h-0 flex-col bg-[#1b1e1c]"
        >
          <WebComponentPreview
            chromeVariant="workstation"
            htmlContent={previewConfig.htmlContent}
            cssContent={
              challenge.category?.startsWith('e2e')
                ? e2eSelectorStyles
                : defaultSelectorStyles
            }
            {...omitUndefined({
              files: previewConfig.files,
              displayUrl: previewConfig.displayUrl,
              resolvedVfsPath: previewConfig.resolvedVfsPath,
              environmentOptions: previewConfig.environmentOptions,
              activeEnvironmentId: previewConfig.activeEnvironmentId,
              onEnvironmentChange: previewConfig.environmentOptions
                ? (envId: string) => {
                    setActiveStageId(envId);
                    clearExecutionSnapshot();
                  }
                : undefined,
            })}
            selectorType="css"
            onValidationChange={execution.handlePreviewValidation}
            className="flex-1 rounded-none border-0 bg-[#1b1e1c] text-workspace-text shadow-none"
            showControls={true}
            interactivePickerToggle={true}
            onReloadPreview={() => {
              clearExecutionSnapshot();
              setCurrentVfsPath(getInitialVfsPath(challenge));
            }}
            height="100%"
            iframeRef={previewIframeRef}
            currentPath={currentVfsPath}
            onNavigate={(path) => {
              clearExecutionSnapshot();
              setCurrentVfsPath(path);
            }}
            executionSnapshotHtml={state.executionHtmlSnapshot}
            onResetSnapshot={clearExecutionSnapshot}
            inspectorMode="playwright"
            onElementInspectClick={execution.handleInspectElementClick}
            pickedLocator={pickedLocator}
            onCopyPickedLocator={handleCopyPickedLocator}
            onDismissPickedLocator={() => setPickedLocator(null)}
          />
        </Panel>
      </PanelGroup>
    </div>
  );
}
