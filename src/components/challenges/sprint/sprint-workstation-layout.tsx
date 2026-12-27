import {
  ClipboardList,
  Copy,
  FileDiff,
  Lightbulb,
  Terminal,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { omitUndefined } from '@/lib/omit-undefined';
import { WebComponentPreview } from '../web-component-preview';
import { defaultSelectorStyles, e2eSelectorStyles } from '../playground/constants';
import type { Challenge, PlaygroundState } from '../playground/types';
import type { ChallengeExecution } from '../playground/use-challenge-execution';
import { resolvePreviewConfig } from './sprint-preview-helpers';
import { SprintTicketPanel } from './sprint-ticket-panel';
import { SprintIdePanel } from './sprint-ide-panel';
import { SprintTraceRunner } from './sprint-trace-runner';

interface SprintWorkstationLayoutProps {
  challenge: Challenge;
  state: PlaygroundState;
  execution: ChallengeExecution;
  previewIframeRef: React.RefObject<HTMLIFrameElement | null>;
  userId?: string;
}

export function SprintWorkstationLayout({
  challenge,
  state,
  execution,
  previewIframeRef,
  userId,
}: SprintWorkstationLayoutProps) {
  const { t } = useTranslation(['challenges']);
  const [briefOpen, setBriefOpen] = useState(true);
  const {
    currentVfsPath,
    setCurrentVfsPath,
    activeStageId,
    setActiveStageId,
    pickedLocator,
    setPickedLocator,
  } = state;

  const previewConfig = resolvePreviewConfig(
    challenge,
    currentVfsPath,
    activeStageId,
  );
  const allFileKeys = Object.keys(challenge.files ?? {});
  const diffPath = allFileKeys.find((path) => path.endsWith('.diff'));
  const logPath = allFileKeys.find((path) => path.endsWith('.log'));

  const handleOpenArtifact = (path?: string) => {
    if (!path) return;
    execution.handleSelectFile(path);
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

  return (
    <div
      data-testid="sprint-workstation-layout"
      className="flex min-h-0 flex-1 bg-[#171918] text-workspace-text overflow-hidden"
    >
      {/* 44px IDE Activity Bar */}
      <aside
        aria-label={t('challenges:sprint.workstation.activityBar', 'Workstation tools')}
        className="flex w-11 shrink-0 flex-col items-center gap-1 border-r border-workspace-border bg-[#131514] py-2"
      >
        <button
          type="button"
          aria-pressed={briefOpen}
          title={t('challenges:sprint.workstation.toggleBrief', 'Toggle Incident Brief')}
          aria-label={t('challenges:sprint.workstation.toggleBrief', 'Toggle Incident Brief')}
          onClick={() => setBriefOpen((prev) => !prev)}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
            briefOpen
              ? 'bg-workspace-elevated text-brand-orange'
              : 'text-workspace-muted hover:bg-workspace-panel hover:text-workspace-text',
          )}
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
        </button>

        {diffPath && (
          <button
            type="button"
            title={diffPath.replace(/^\//, '')}
            aria-label={`Open ${diffPath.replace(/^\//, '')}`}
            onClick={() => handleOpenArtifact(diffPath)}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
              state.selectedFile === diffPath
                ? 'bg-workspace-elevated text-[#93c5fd]'
                : 'text-workspace-muted hover:bg-workspace-panel hover:text-workspace-text',
            )}
          >
            <FileDiff className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {logPath && (
          <button
            type="button"
            title={logPath.replace(/^\//, '')}
            aria-label={`Open ${logPath.replace(/^\//, '')}`}
            onClick={() => handleOpenArtifact(logPath)}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
              state.selectedFile === logPath
                ? 'bg-workspace-elevated text-[#fcd34d]'
                : 'text-workspace-muted hover:bg-workspace-panel hover:text-workspace-text',
            )}
          >
            <Terminal className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {(challenge.hints?.length ?? 0) > 0 && (
          <button
            type="button"
            title={t('challenges:sprint.workspace.engineeringTips', 'Engineering tips')}
            aria-label={t('challenges:sprint.workspace.engineeringTips', 'Engineering tips')}
            onClick={() => {
              setBriefOpen(true);
              execution.handleRevealNextHint();
            }}
            className="mt-auto flex h-8 w-8 items-center justify-center rounded-sm text-workspace-muted transition-colors hover:bg-workspace-panel hover:text-[#fcd34d] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
          >
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </aside>

      {/* 3-Pane Resizable Workstation */}
      <PanelGroup
        direction="horizontal"
        autoSaveId="sprint-workstation-v1"
        className="min-w-0 flex-1"
      >
        {/* Pane 1: Collapsible Incident Brief Rail */}
        {briefOpen && (
          <>
            <Panel
              id="sprint-brief-rail"
              order={1}
              defaultSize={22}
              minSize={16}
              maxSize={34}
              className="flex min-h-0 flex-col bg-workspace-panel"
            >
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-workspace-border px-3">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-workspace-muted">
                  {t('challenges:sprint.workstation.incidentBrief', 'Incident Brief')}
                </span>
                <button
                  type="button"
                  onClick={() => setBriefOpen(false)}
                  aria-label={t('challenges:sprint.workstation.hideBrief', 'Hide brief')}
                  className="rounded-sm p-1 text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-4">
                <SprintTicketPanel
                  challenge={challenge}
                  locale={state.locale}
                  hasPassed={state.hasPassed}
                  revealedHintsCount={state.revealedHintsCount}
                  onRevealNextHint={execution.handleRevealNextHint}
                  hideBrowserCta={true}
                  onOpenBrowser={() => undefined}
                />
              </div>
            </Panel>
            <PanelResizeHandle className="w-px bg-workspace-border transition-colors hover:w-[3px] hover:bg-brand-orange/70 cursor-col-resize" />
          </>
        )}

        {/* Pane 2: Center IDE + Playwright Trace/Network Dock */}
        <Panel
          id="sprint-center-ide"
          order={2}
          defaultSize={briefOpen ? 42 : 55}
          minSize={28}
          className="flex min-h-0 flex-col bg-[#171918]"
        >
          <PanelGroup
            direction="vertical"
            autoSaveId="sprint-ide-vertical-v1"
            className="flex-1"
          >
            <Panel defaultSize={62} minSize={30} className="min-h-0">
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

            <PanelResizeHandle className="h-px bg-workspace-border transition-colors hover:h-[3px] hover:bg-brand-orange/70 cursor-row-resize" />

            <Panel defaultSize={38} minSize={20} className="min-h-0">
              <SprintTraceRunner
                challenge={challenge}
                state={state}
                onRevealNextHint={execution.handleRevealNextHint}
                onRequestSolution={() => state.setIsSolutionConfirmOpen(true)}
                onApplySolution={execution.handleApplySolution}
                isLoadingSolution={execution.solutionMutation.isPending}
              />
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle className="w-px bg-workspace-border transition-colors hover:w-[3px] hover:bg-brand-orange/70 cursor-col-resize" />

        {/* Pane 3: Always-Visible Live Chromium Browser */}
        <Panel
          id="sprint-live-browser"
          order={3}
          defaultSize={briefOpen ? 36 : 45}
          minSize={24}
          className="flex min-h-0 flex-col bg-[#1d201e] p-2.5"
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-workspace-border bg-[#1b1e1c] text-workspace-text">
            <WebComponentPreview
              htmlContent={previewConfig.htmlContent}
              cssContent={
                challenge.category?.startsWith('e2e')
                  ? e2eSelectorStyles
                  : defaultSelectorStyles
              }
              {...omitUndefined({
                files: previewConfig.files,
                displayUrl: previewConfig.displayUrl,
                environmentOptions: previewConfig.environmentOptions,
                activeEnvironmentId: previewConfig.activeEnvironmentId,
                onEnvironmentChange: previewConfig.environmentOptions
                  ? (envId: string) => {
                      setActiveStageId(envId);
                      state.setExecutionHtmlSnapshot(null);
                    }
                  : undefined,
              })}
              selectorType="css"
              onValidationChange={execution.handlePreviewValidation}
              className="flex-1 rounded-none border-0 bg-[#1b1e1c] shadow-none text-workspace-text"
              showControls={true}
              interactivePickerToggle={true}
              onReloadPreview={() => state.setExecutionHtmlSnapshot(null)}
              height="100%"
              iframeRef={previewIframeRef}
              currentPath={currentVfsPath}
              onNavigate={(path) => setCurrentVfsPath(path)}
              executionSnapshotHtml={state.executionHtmlSnapshot}
              onResetSnapshot={() => state.setExecutionHtmlSnapshot(null)}
              inspectorMode="playwright"
              onElementInspectClick={execution.handleInspectElementClick}
            />
          </div>

          {/* Picked Locator Bar */}
          {pickedLocator && (
            <div
              data-testid="picked-locator-bar"
              className="mt-2 flex shrink-0 items-center justify-between gap-2 rounded-sm border border-brand-orange/40 bg-[#202321] px-2.5 py-1.5 font-mono text-[11px] text-workspace-text"
            >
              <code className="min-w-0 flex-1 truncate text-[#f6c4ae]">
                {pickedLocator}
              </code>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopyPickedLocator}
                  className="inline-flex items-center gap-1 rounded-sm border border-workspace-border bg-workspace-elevated px-2 py-0.5 text-[10px] text-workspace-text hover:border-brand-orange/50"
                >
                  <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  aria-label="Dismiss locator"
                  onClick={() => setPickedLocator(null)}
                  className="rounded-sm p-0.5 text-workspace-muted hover:text-workspace-text"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </Panel>
      </PanelGroup>
    </div>
  );
}
