import { useMemo } from 'react';
import Editor from '@monaco-editor/react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import {
  buildMonacoEditorOptions,
  type CodeEditorProps,
  useEditorPersistence,
  useMonacoSetup,
} from './editor';

/**
 * CodeEditor - Monaco Editor wrapper for challenge code input
 *
 * Refactored in 2026 for improved maintainability.
 * This component orchestrates the Monaco lifecycle, theme management,
 * and asynchronous persistence to IndexedDB.
 */
export function CodeEditor(props: CodeEditorProps) {
  const {
    initialCode = '',
    language = 'javascript',
    onChange,
    storageKey,
    fallbackStorageKey,
    readOnly = false,
    height = '400px',
    showMinimap = true,
    fontSize = 14,
    compactGutter = false,
    wordWrap = 'on',
    className,
  } = props;

  // Monaco remains a focused dark technical surface inside the warm challenge
  // page shell.
  const monacoTheme = useMemo(() => 'customDark', []);
  const editorOptions = useMemo(
    () => ({
      ...buildMonacoEditorOptions({
        readOnly,
        showMinimap,
        fontSize,
        compactGutter,
        wordWrap,
      }),
      tabSize: 2,
    }),
    [readOnly, showMinimap, fontSize, compactGutter, wordWrap],
  );

  // Hook: Handle storage loading and debounced persistence
  const { code, setCode, isStorageLoaded } = useEditorPersistence(
    storageKey,
    initialCode,
    onChange,
    fallbackStorageKey,
  );

  // Hook: Handle Monaco lifecycle, themes, shortcuts, and typings
  const { handleEditorMount } = useMonacoSetup(props, monacoTheme);

  // Loading state for initial IndexedDB fetch
  if (!isStorageLoaded && storageKey) {
    return (
      <div
        className={cn(
          'rounded-lg border border-workspace-border bg-workspace-background flex items-center justify-center text-workspace-muted',
          className,
        )}
        style={{ height }}
      >
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin motion-reduce:animate-none text-primary" />
          <span className="text-xs">Loading saved code...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('h-full w-full', className)}>
      <Editor
        height={height}
        language={language}
        value={code}
        onChange={(val) => {
          const newCode = val || '';
          setCode(newCode);
          onChange?.(newCode);
        }}
        onMount={handleEditorMount}
        theme={monacoTheme}
        options={editorOptions}
        loading={
          <div className="flex items-center justify-center h-full bg-workspace-background text-workspace-muted">
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none mr-2" />
            Loading editor...
          </div>
        }
      />
    </div>
  );
}

export default CodeEditor;
