import {
  ChevronDown,
  FileCode2,
  FileDiff,
  Lock,
  RotateCcw,
  Terminal,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { omitUndefined } from '@/lib/omit-undefined';
import { CodeEditor } from '../code-editor';
import type { EditorLanguage } from '../editor/types';
import type { Challenge, PlaygroundState } from '../playground/types';
import { SprintDiffViewer } from './sprint-diff-viewer';

interface SprintIdePanelProps {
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
  const isEditable = editableFiles.includes(activePath);
  const isReadonlyArtifact =
    activePath.endsWith('.diff') || activePath.endsWith('.log');
  const activeContent =
    Object.entries(fileContents).find(([path]) => path === activePath)?.[1] ?? '';

  const storageKeyPrefix = userId
    ? `challenge-${challenge.id}-${userId}`
    : `challenge-${challenge.id}`;
  const fallbackStorageKeyPrefix = userId
    ? `challenge-${challenge.id}`
    : undefined;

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
          {openFiles.map((path) => {
            const fileName = path.split('/').pop() || path;
            const isActive = path === activePath;
            const fileEditable = editableFiles.includes(path);
            const canClose = !fileEditable && openFiles.length > 1;

            return (
              <div
                key={path}
                className={cn(
                  'group flex h-full shrink-0 items-center gap-1.5 border-r border-workspace-border px-3 font-mono text-[11px] transition-colors',
                  isActive
                    ? 'bg-[#171918] text-workspace-text shadow-[inset_0_2px_0_0_var(--brand-orange)]'
                    : 'bg-workspace-panel text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text',
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`ide-tab-${fileName}`}
                  onClick={() => onSelectFile(path)}
                  className="flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange rounded-sm"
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
                    aria-label={`Close ${fileName}`}
                    onClick={() => onCloseFile(path)}
                    className="ml-0.5 rounded-sm p-0.5 text-workspace-muted opacity-0 transition-opacity hover:bg-workspace-elevated hover:text-workspace-text group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Controls: App Source Dropdown + Reset */}
        <div className="flex shrink-0 items-center gap-1 border-l border-workspace-border px-2">
          {(appSourceFiles.length > 0 || artifactFiles.length > 0) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 px-2 font-mono text-[10px] uppercase tracking-[0.08em] text-workspace-muted hover:bg-workspace-elevated hover:text-workspace-text"
                >
                  {t('challenges:sprint.workspace.appSource', 'Files')}
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 font-mono text-xs">
                {artifactFiles.map((path) => (
                  <DropdownMenuItem
                    key={path}
                    onClick={() => onSelectFile(path)}
                    className="gap-2 text-xs"
                  >
                    {getFileIcon(path)}
                    <span className="truncate">{path.replace(/^\//, '')}</span>
                  </DropdownMenuItem>
                ))}
                {appSourceFiles.map((path) => (
                  <DropdownMenuItem
                    key={path}
                    onClick={() => onSelectFile(path)}
                    className="gap-2 text-xs"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{path.replace(/^\//, '')}</span>
                  </DropdownMenuItem>
                ))}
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

      {/* Editor Surface */}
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
  );
}
