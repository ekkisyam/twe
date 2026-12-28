import {
  Check,
  ChevronDown,
  FileCode2,
  FileDiff,
  FolderCode,
  Lock,
  RotateCcw,
  Terminal,
  WrapText,
  X,
} from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { omitUndefined } from '@/lib/omit-undefined';
import { CodeEditor } from '../code-editor';
import type { EditorLanguage } from '../editor/types';
import type { Challenge, PlaygroundState } from '../playground/types';
import { SprintDiffViewer } from './sprint-diff-viewer';

export interface SprintIdePanelProps {
  challenge: Challenge;
  state: PlaygroundState;
  userId?: string;
  onRunCode: () => void;
  onReset: () => void;
  onFileChange: (path: string, newCode: string) => void;
  onSelectFile: (path: string) => void;
  onCloseFile: (path: string) => void;
  onReady: () => void;
}

function getFileIcon(path: string) {
  if (path.endsWith('.diff')) {
    return <FileDiff className="h-3.5 w-3.5 shrink-0 text-[#93c5fd]" aria-hidden="true" />;
  }
  if (path.endsWith('.log')) {
    return <Terminal className="h-3.5 w-3.5 shrink-0 text-[#fcd34d]" aria-hidden="true" />;
  }
  return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-brand-success" aria-hidden="true" />;
}

function getLanguage(path: string): EditorLanguage {
  if (path.endsWith('.html')) return 'html';
  if (path.endsWith('.css')) return 'css';
  if (path.endsWith('.ts')) return 'typescript';
  return 'javascript';
}

export function SprintIdePanel({
  challenge,
  state,
  userId,
  onRunCode,
  onReset,
  onFileChange,
  onSelectFile,
  onCloseFile,
  onReady,
}: SprintIdePanelProps) {
  const { t } = useTranslation(['challenges']);
  const tabsId = useId();
  const [wordWrap, setWordWrap] = useState<'on' | 'off'>('off');
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const { fileContents, selectedFile, openFiles, resetCount, extraLibs } = state;
  const editableFiles = challenge.editableFiles ?? [];
  const allPaths = Object.keys(challenge.files ?? {});
  const appSourceFiles = allPaths.filter(
    (path) => !editableFiles.includes(path) && path.endsWith('.html'),
  );
  const artifactFiles = allPaths.filter(
    (path) => path.endsWith('.diff') || path.endsWith('.log'),
  );
  const activePath = selectedFile || openFiles[0] || '';
  const activeTabIndex = openFiles.indexOf(activePath);
  const isEditable = editableFiles.includes(activePath);
  const isReadonlyArtifact =
    activePath.endsWith('.diff') || activePath.endsWith('.log');
  const isReadOnlyFile = Boolean(activePath) && !isEditable;
  const activeContent =
    Object.entries(fileContents).find(([path]) => path === activePath)?.[1] ?? '';

  const storageKeyPrefix = userId
    ? `challenge-${challenge.id}-${userId}`
    : `challenge-${challenge.id}`;
  const fallbackStorageKeyPrefix = userId
    ? `challenge-${challenge.id}`
    : undefined;

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (openFiles.length <= 1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % openFiles.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + openFiles.length) % openFiles.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = openFiles.length - 1;
    }

    if (nextIndex === null) return;

    const nextPath = openFiles[nextIndex];
    if (!nextPath) return;

    event.preventDefault();
    onSelectFile(nextPath);
    const nextButton = tabRefs.current.get(nextPath);
    nextButton?.focus();
    nextButton?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <div
      data-testid="sprint-ide-panel"
      className="flex h-full min-h-0 flex-col bg-[#171918] text-workspace-text"
    >
      {/* Compact IDE Tab Bar */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-workspace-border bg-workspace-panel">
        <div
          role="tablist"
          aria-label={t('challenges:sprint.workspace.editorTabs', 'Editor files')}
          className="flex h-full min-w-0 flex-1 items-center overflow-x-auto no-scrollbar"
        >
          {openFiles.map((path, index) => {
            const fileName = path.split('/').pop() || path;
            const isActive = path === activePath;
            const fileEditable = editableFiles.includes(path);
            const canClose = !fileEditable && openFiles.length > 1;
            const tabId = `${tabsId}-tab-${index}`;

            return (
              <div
                key={path}
                className={cn(
                  'group relative flex h-full shrink-0 items-center gap-1.5 border-r border-workspace-border border-t-2 px-3 font-mono text-[11px] transition-colors',
                  isActive
                    ? 'border-t-brand-orange bg-[#171918] text-workspace-text'
                    : 'border-t-transparent bg-workspace-panel text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text',
                )}
              >
                <button
                  ref={(node) => {
                    if (node) {
                      tabRefs.current.set(path, node);
                    } else {
                      tabRefs.current.delete(path);
                    }
                  }}
                  id={tabId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  data-testid={`ide-tab-${fileName}`}
                  onClick={() => onSelectFile(path)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                >
                  {getFileIcon(path)}
                  <span>{fileName}</span>
                  {!fileEditable && (
                    <Lock className="h-2.5 w-2.5 opacity-55" aria-hidden="true" />
                  )}
                </button>
                {canClose && (
                  <button
                    type="button"
                    aria-label={t('challenges:sprint.ide.closeTab', {
                      file: fileName,
                    })}
                    onClick={() => onCloseFile(path)}
                    className="ml-0.5 rounded-sm p-0.5 text-workspace-muted opacity-0 transition-opacity hover:bg-workspace-elevated hover:text-workspace-text group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Controls: Word Wrap Toggle (first aria-pressed) + Grouped Source Menu + Reset */}
        <div className="flex shrink-0 items-center gap-1 border-l border-workspace-border px-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-pressed={wordWrap === 'on'}
            aria-label={t('challenges:sprint.ide.toggleWrap', 'Toggle word wrap')}
            title={t('challenges:sprint.ide.toggleWrap', 'Toggle word wrap')}
            onClick={() => setWordWrap((prev) => (prev === 'on' ? 'off' : 'on'))}
            className={cn(
              'h-7 w-7 transition-colors',
              wordWrap === 'on'
                ? 'border border-workspace-border bg-workspace-elevated text-workspace-text'
                : 'text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text',
            )}
          >
            <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>

          {(appSourceFiles.length > 0 || artifactFiles.length > 0) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 font-mono text-[10px] uppercase tracking-[0.08em] text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text"
                >
                  <FolderCode className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('challenges:sprint.ide.sourceMenu', 'Source')}</span>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="technical-surface w-60 border-workspace-border bg-[#202321] font-mono text-xs text-workspace-text shadow-lg"
              >
                {artifactFiles.length > 0 && (
                  <>
                    <DropdownMenuLabel className="px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-workspace-muted">
                      {t('challenges:sprint.ide.artifactsGroup', 'Artifacts')}
                    </DropdownMenuLabel>
                    {artifactFiles.map((path) => {
                      const isOpen = openFiles.includes(path);
                      return (
                        <DropdownMenuItem
                          key={path}
                          onClick={() => onSelectFile(path)}
                          className="cursor-pointer gap-2 text-xs text-workspace-text focus:bg-workspace-elevated focus:text-workspace-text"
                        >
                          {getFileIcon(path)}
                          <span className="min-w-0 flex-1 truncate">
                            {path.replace(/^\//, '')}
                          </span>
                          {isOpen && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-brand-success"
                              aria-hidden="true"
                            />
                          )}
                        </DropdownMenuItem>
                      );
                    })}
                  </>
                )}

                {artifactFiles.length > 0 && appSourceFiles.length > 0 && (
                  <DropdownMenuSeparator className="bg-workspace-border" />
                )}

                {appSourceFiles.length > 0 && (
                  <>
                    <DropdownMenuLabel className="px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-workspace-muted">
                      {t('challenges:sprint.ide.appHtmlGroup', 'App HTML')}
                    </DropdownMenuLabel>
                    {appSourceFiles.map((path) => {
                      const isOpen = openFiles.includes(path);
                      return (
                        <DropdownMenuItem
                          key={path}
                          onClick={() => onSelectFile(path)}
                          className="cursor-pointer gap-2 text-xs text-workspace-text focus:bg-workspace-elevated focus:text-workspace-text"
                        >
                          <FileCode2
                            className="h-3.5 w-3.5 shrink-0 text-workspace-muted"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {path.replace(/^\//, '')}
                          </span>
                          {isOpen && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-brand-success"
                              aria-hidden="true"
                            />
                          )}
                        </DropdownMenuItem>
                      );
                    })}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onReset}
            aria-label={t('challenges:playground.resetCode')}
            title={t('challenges:playground.resetCode')}
            className="h-7 w-7 text-workspace-muted hover:bg-workspace-elevated hover:text-brand-error"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Editor Tabpanel Surface */}
      <div
        role="tabpanel"
        aria-labelledby={
          activeTabIndex >= 0 ? `${tabsId}-tab-${activeTabIndex}` : undefined
        }
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        {isReadOnlyFile && (
          <div
            data-testid="ide-readonly-banner"
            className="flex shrink-0 items-center gap-1.5 border-b border-workspace-border bg-workspace-panel/70 px-3 py-1 font-mono text-[11px] text-workspace-muted"
          >
            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t(
                'challenges:sprint.ide.readOnlyBanner',
                'Read-only app source — inspect DOM & attributes',
              )}
            </span>
          </div>
        )}

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {isReadonlyArtifact ? (
            <SprintDiffViewer path={activePath} content={activeContent} />
          ) : (
            <CodeEditor
              key={`${challenge.id}-${resetCount}-${activePath}`}
              initialCode={activeContent}
              language={getLanguage(activePath)}
              onChange={(nextCode) => isEditable && onFileChange(activePath, nextCode)}
              onRun={onRunCode}
              onReady={onReady}
              readOnly={!isEditable}
              showMinimap={false}
              fontSize={13}
              compactGutter={true}
              wordWrap={wordWrap}
              height="100%"
              className="h-full"
              {...omitUndefined({
                storageKey: isEditable
                  ? `${storageKeyPrefix}-${activePath}`
                  : undefined,
                fallbackStorageKey:
                  isEditable && fallbackStorageKeyPrefix
                    ? `${fallbackStorageKeyPrefix}-${activePath}`
                    : undefined,
                extraLibs,
              })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
