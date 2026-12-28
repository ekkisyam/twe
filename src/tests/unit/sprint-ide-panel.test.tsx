import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { editor, IDisposable } from 'monaco-editor';
import * as codeEditorModule from '@/components/challenges/code-editor';
import {
  buildMonacoEditorOptions,
  useMonacoSetup,
} from '@/components/challenges/editor/use-monaco-setup';
import type { CodeEditorProps } from '@/components/challenges/editor/types';
import { SprintIdePanel } from '@/components/challenges/sprint/sprint-ide-panel';
import {
  createChallenge,
  createPlaygroundState,
} from '@/tests/fixtures/playground';

function createSprintIdeChallenge() {
  return createChallenge({
    id: 'sprint1-tme-101',
    slug: 'sprint1-tme-101-cart-triage',
    title: 'Cart checkout smoke failure',
    type: 'PLAYWRIGHT',
    editableFiles: ['/tests/catalog.spec.ts'],
    files: {
      '/tests/catalog.spec.ts':
        "import { test, expect } from '@playwright/test';\ntest('cart', async ({ page }) => {\n  await page.goto('/app/products.html');\n});",
      '/PR-39.diff': '--- a/app/products.html\n+++ b/app/products.html\n@@ -1 +1 @@\n-old\n+new',
      '/ci-output.log': 'Error: locator resolved to 2 elements',
      '/app/products.html': '<h1>Products</h1>',
      '/app/cart.html': '<h1>Your Cart</h1>',
    },
  });
}

function createFakeMonacoRuntime() {
  class KeyMod {
    static readonly CtrlCmd = 2048;
  }

  return {
    editor: {
      setTheme: mock(() => {}),
      defineTheme: mock(() => {}),
    },
    typescript: {
      typescriptDefaults: {
        setCompilerOptions: mock(() => {}),
        setDiagnosticsOptions: mock(() => {}),
        addExtraLib: mock(() => ({ dispose: mock(() => {}) })),
      },
      javascriptDefaults: {
        setCompilerOptions: mock(() => {}),
        setDiagnosticsOptions: mock(() => {}),
        addExtraLib: mock(() => ({ dispose: mock(() => {}) })),
      },
      ScriptTarget: { ESNext: 99 },
      ModuleKind: { ESNext: 99 },
      ModuleResolutionKind: { NodeJs: 2 },
    },
    KeyMod,
    KeyCode: { Enter: 3, KeyS: 49 },
  };
}

interface RegisteredActionRecord {
  descriptor: editor.IActionDescriptor;
  dispose: ReturnType<typeof mock>;
}

function createFakeEditorInstance() {
  const registeredActions: RegisteredActionRecord[] = [];
  const updateOptions = mock((options: editor.IEditorOptions) => {
    void options;
  });
  const focus = mock(() => {});
  const getValue = mock(() => 'const code = 1;');
  const addAction = mock((descriptor: editor.IActionDescriptor): IDisposable => {
    const dispose = mock(() => {});
    registeredActions.push({ descriptor, dispose });
    return { dispose };
  });

  return {
    instance: {
      addAction,
      updateOptions,
      focus,
      getValue,
    } as unknown as editor.IStandaloneCodeEditor,
    registeredActions,
    addAction,
    updateOptions,
    focus,
  };
}

describe('buildMonacoEditorOptions', () => {
  it('preserves default non-sprint editor ergonomics', () => {
    const defaults = buildMonacoEditorOptions({});

    expect(defaults.fontSize).toBe(14);
    expect(defaults.wordWrap).toBe('on');
    expect(defaults.wrappingIndent).toBe('indent');
    expect(defaults.minimap?.enabled).toBe(true);
    expect(defaults.glyphMargin).toBe(true);
    expect(defaults.folding).toBe(true);
    expect(defaults.lineNumbersMinChars).toBe(5);
    expect(defaults.lineDecorationsWidth).toBe(10);
    expect(defaults.overviewRulerLanes).toBe(2);
    expect(defaults.hideCursorInOverviewRuler).toBe(false);
  });

  it('tightens gutter, disables minimap, and applies compact sprint ergonomics', () => {
    const sprintOptions = buildMonacoEditorOptions({
      fontSize: 13,
      compactGutter: true,
      wordWrap: 'off',
      showMinimap: false,
      readOnly: true,
    });

    expect(sprintOptions.readOnly).toBe(true);
    expect(sprintOptions.fontSize).toBe(13);
    expect(sprintOptions.wordWrap).toBe('off');
    expect(sprintOptions.wrappingIndent).toBe('none');
    expect(sprintOptions.minimap?.enabled).toBe(false);
    expect(sprintOptions.glyphMargin).toBe(false);
    expect(sprintOptions.folding).toBe(false);
    expect(sprintOptions.lineNumbersMinChars).toBe(3);
    expect(sprintOptions.lineDecorationsWidth).toBe(6);
    expect(sprintOptions.overviewRulerLanes).toBe(0);
    expect(sprintOptions.hideCursorInOverviewRuler).toBe(true);
    expect(sprintOptions.scrollbar?.verticalScrollbarSize).toBe(8);
  });
});

describe('useMonacoSetup', () => {
  afterEach(() => {
    cleanup();
  });

  it('disposes Monaco addAction handles on re-registration and unmount and syncs editor.updateOptions reactively', () => {
    const fakeMonaco = createFakeMonacoRuntime();
    const fakeEditor = createFakeEditorInstance();
    let mountHandler: ReturnType<typeof useMonacoSetup>['handleEditorMount'] | null =
      null;

    function HookHarness(props: CodeEditorProps) {
      const { handleEditorMount } = useMonacoSetup(props, 'customDark');
      mountHandler = handleEditorMount;
      return <div data-testid="monaco-harness" />;
    }

    const firstOnRun = mock(() => {});
    const secondOnRun = mock(() => {});

    const { rerender, unmount } = render(
      <HookHarness
        onRun={firstOnRun}
        storageKey="key-a"
        fontSize={13}
        compactGutter={true}
        wordWrap="off"
        showMinimap={false}
      />,
    );

    act(() => {
      mountHandler?.(fakeEditor.instance, fakeMonaco as never);
    });

    // Registers run-code and save-code exactly once on mount (no duplicate registration)
    expect(fakeEditor.registeredActions).toHaveLength(2);
    const initialRunAction = fakeEditor.registeredActions.find(
      (entry) => entry.descriptor.id === 'run-code',
    );
    const initialSaveAction = fakeEditor.registeredActions.find(
      (entry) => entry.descriptor.id === 'save-code',
    );
    expect(initialRunAction).toBeTruthy();
    expect(initialSaveAction).toBeTruthy();

    // Reactive updateOptions applied on mount with compact sprint options
    expect(fakeEditor.updateOptions).toHaveBeenCalledTimes(1);
    expect(fakeEditor.updateOptions.mock.calls[0]?.[0]).toMatchObject({
      fontSize: 13,
      wordWrap: 'off',
      glyphMargin: false,
      folding: false,
      lineNumbersMinChars: 3,
    });

    // Re-render with new onRun & toggled wordWrap='on'
    rerender(
      <HookHarness
        onRun={secondOnRun}
        storageKey="key-a"
        fontSize={13}
        compactGutter={true}
        wordWrap="on"
        showMinimap={false}
      />,
    );

    // Previous run-code action disposed before new one registered; save-code untouched
    expect(initialRunAction?.dispose).toHaveBeenCalledTimes(1);
    expect(initialSaveAction?.dispose).toHaveBeenCalledTimes(0);

    const updatedRunAction = fakeEditor.registeredActions
      .filter((entry) => entry.descriptor.id === 'run-code')
      .at(-1);
    expect(updatedRunAction).toBeTruthy();
    void updatedRunAction?.descriptor.run(fakeEditor.instance);
    expect(firstOnRun).toHaveBeenCalledTimes(0);
    expect(secondOnRun).toHaveBeenCalledWith('const code = 1;');

    // Reactive updateOptions applied with wordWrap='on'
    expect(fakeEditor.updateOptions).toHaveBeenCalledTimes(2);
    expect(fakeEditor.updateOptions.mock.calls[1]?.[0]).toMatchObject({
      fontSize: 13,
      wordWrap: 'on',
      wrappingIndent: 'indent',
    });

    // Unmount disposes remaining active run-code and save-code actions
    unmount();
    expect(updatedRunAction?.dispose).toHaveBeenCalledTimes(1);
    expect(initialSaveAction?.dispose).toHaveBeenCalledTimes(1);
  });
});

describe('SprintIdePanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('defaults wordWrap to off as the first button[aria-pressed], passes compact Monaco props, and toggles wrap cleanly', () => {
    const codeEditorCalls: CodeEditorProps[] = [];
    const codeEditorSpy = spyOn(codeEditorModule, 'CodeEditor').mockImplementation(
      (props: CodeEditorProps) => {
        codeEditorCalls.push(props);
        return (
          <div
            data-testid="mocked-code-editor"
            data-font-size={String(props.fontSize)}
            data-compact-gutter={String(props.compactGutter)}
            data-word-wrap={String(props.wordWrap)}
          />
        );
      },
    );

    try {
      const challenge = createSprintIdeChallenge();
      const state = createPlaygroundState({
        fileContents: challenge.files ?? {},
        selectedFile: '/tests/catalog.spec.ts',
        openFiles: ['/tests/catalog.spec.ts', '/PR-39.diff', '/ci-output.log'],
      });

      render(
        <SprintIdePanel
          challenge={challenge}
          state={state}
          onRunCode={mock()}
          onReset={mock()}
          onFileChange={mock()}
          onSelectFile={mock()}
          onCloseFile={mock()}
          onReady={mock()}
        />,
      );

      const panel = screen.getByTestId('sprint-ide-panel');
      const pressedButtons = panel.querySelectorAll('button[aria-pressed]');
      expect(pressedButtons.length).toBeGreaterThanOrEqual(1);
      const wrapButton = pressedButtons[0] as HTMLButtonElement;
      expect(wrapButton.getAttribute('aria-pressed')).toBe('false');
      expect(wrapButton.getAttribute('aria-label')).toBe(
        'challenges:sprint.ide.toggleWrap',
      );

      const editor = screen.getByTestId('mocked-code-editor');
      expect(editor.getAttribute('data-font-size')).toBe('13');
      expect(editor.getAttribute('data-compact-gutter')).toBe('true');
      expect(editor.getAttribute('data-word-wrap')).toBe('off');

      fireEvent.click(wrapButton);
      expect(wrapButton.getAttribute('aria-pressed')).toBe('true');
      expect(editor.getAttribute('data-word-wrap')).toBe('on');

      fireEvent.click(wrapButton);
      expect(wrapButton.getAttribute('aria-pressed')).toBe('false');
      expect(editor.getAttribute('data-word-wrap')).toBe('off');
      expect(codeEditorCalls.length).toBeGreaterThanOrEqual(3);
    } finally {
      codeEditorSpy.mockRestore();
    }
  });

  it('supports ARIA tablist/tabpanel semantics, forced-colors border active indicator, keyboard navigation, and localized close aria-label', () => {
    const challenge = createSprintIdeChallenge();
    const onSelectFile = mock();
    const onCloseFile = mock();
    const state = createPlaygroundState({
      fileContents: challenge.files ?? {},
      selectedFile: '/tests/catalog.spec.ts',
      openFiles: ['/tests/catalog.spec.ts', '/PR-39.diff', '/ci-output.log'],
    });

    render(
      <SprintIdePanel
        challenge={challenge}
        state={state}
        onRunCode={mock()}
        onReset={mock()}
        onFileChange={mock()}
        onSelectFile={onSelectFile}
        onCloseFile={onCloseFile}
        onReady={mock()}
      />,
    );

    const specTab = screen.getByTestId('ide-tab-catalog.spec.ts');
    const diffTab = screen.getByTestId('ide-tab-PR-39.diff');
    const logTab = screen.getByTestId('ide-tab-ci-output.log');

    expect(specTab.getAttribute('role')).toBe('tab');
    expect(specTab.getAttribute('aria-selected')).toBe('true');
    expect(specTab.getAttribute('tabindex')).toBe('0');
    expect(diffTab.getAttribute('aria-selected')).toBe('false');
    expect(diffTab.getAttribute('tabindex')).toBe('-1');

    // Border-based indicator instead of box-shadow
    expect(specTab.parentElement?.className).toContain('border-t-brand-orange');
    expect(specTab.parentElement?.className).not.toContain('shadow-[inset_0_2px_0_0');

    // Tabpanel links back to active tab id
    const tabpanel = screen.getByRole('tabpanel');
    expect(tabpanel.getAttribute('aria-labelledby')).toBe(specTab.id);

    // Keyboard navigation across tabs
    fireEvent.keyDown(specTab, { key: 'ArrowRight' });
    expect(onSelectFile).toHaveBeenCalledWith('/PR-39.diff');

    fireEvent.keyDown(specTab, { key: 'ArrowLeft' });
    expect(onSelectFile).toHaveBeenCalledWith('/ci-output.log');

    fireEvent.keyDown(diffTab, { key: 'Home' });
    expect(onSelectFile).toHaveBeenCalledWith('/tests/catalog.spec.ts');

    fireEvent.keyDown(specTab, { key: 'End' });
    expect(onSelectFile).toHaveBeenCalledWith('/ci-output.log');

    // Close button uses localized i18n key (not hardcoded English)
    const closeButtons = screen.getAllByRole('button', {
      name: 'challenges:sprint.ide.closeTab',
    });
    expect(closeButtons).toHaveLength(2);
    const firstClose = closeButtons[0];
    expect(firstClose).toBeTruthy();
    if (firstClose) {
      fireEvent.click(firstClose);
    }
    expect(onCloseFile).toHaveBeenCalledWith('/PR-39.diff');
    expect(logTab).toBeTruthy();
  });

  it('renders grouped Source menu with Artifacts and App HTML sections and open-tab checkmarks', () => {
    const challenge = createSprintIdeChallenge();
    const onSelectFile = mock();
    const state = createPlaygroundState({
      fileContents: challenge.files ?? {},
      selectedFile: '/tests/catalog.spec.ts',
      openFiles: ['/tests/catalog.spec.ts', '/PR-39.diff'],
    });

    render(
      <SprintIdePanel
        challenge={challenge}
        state={state}
        onRunCode={mock()}
        onReset={mock()}
        onFileChange={mock()}
        onSelectFile={onSelectFile}
        onCloseFile={mock()}
        onReady={mock()}
      />,
    );

    expect(screen.getByText('challenges:sprint.ide.sourceMenu')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.ide.artifactsGroup')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.ide.appHtmlGroup')).toBeTruthy();

    const menuItems = screen.getAllByTestId('dropdown-item');
    // 2 artifacts + 2 app HTML files
    expect(menuItems).toHaveLength(4);

    // Open artifact has checkmark icon (2 SVGs: file icon + Check); closed artifact has 1 SVG
    const prDiffItem = menuItems.find((item) =>
      item.textContent?.includes('PR-39.diff'),
    );
    const logItem = menuItems.find((item) =>
      item.textContent?.includes('ci-output.log'),
    );
    const productsItem = menuItems.find((item) =>
      item.textContent?.includes('app/products.html'),
    );

    expect(prDiffItem?.querySelectorAll('svg').length).toBe(2);
    expect(logItem?.querySelectorAll('svg').length).toBe(1);
    expect(productsItem?.querySelectorAll('svg').length).toBe(1);

    if (productsItem) {
      fireEvent.click(productsItem);
    }
    expect(onSelectFile).toHaveBeenCalledWith('/app/products.html');
  });

  it('shows compact read-only banner for read-only HTML and artifact files but hides it for editable specs', () => {
    const challenge = createSprintIdeChallenge();
    const editableState = createPlaygroundState({
      fileContents: challenge.files ?? {},
      selectedFile: '/tests/catalog.spec.ts',
      openFiles: ['/tests/catalog.spec.ts', '/PR-39.diff', '/app/products.html'],
    });

    const { rerender } = render(
      <SprintIdePanel
        challenge={challenge}
        state={editableState}
        onRunCode={mock()}
        onReset={mock()}
        onFileChange={mock()}
        onSelectFile={mock()}
        onCloseFile={mock()}
        onReady={mock()}
      />,
    );

    expect(screen.queryByTestId('ide-readonly-banner')).toBeNull();

    // Viewing read-only App HTML
    rerender(
      <SprintIdePanel
        challenge={challenge}
        state={{ ...editableState, selectedFile: '/app/products.html' }}
        onRunCode={mock()}
        onReset={mock()}
        onFileChange={mock()}
        onSelectFile={mock()}
        onCloseFile={mock()}
        onReady={mock()}
      />,
    );

    const htmlBanner = screen.getByTestId('ide-readonly-banner');
    expect(htmlBanner.textContent).toContain('challenges:sprint.ide.readOnlyBanner');

    // Viewing read-only .diff artifact
    rerender(
      <SprintIdePanel
        challenge={challenge}
        state={{ ...editableState, selectedFile: '/PR-39.diff' }}
        onRunCode={mock()}
        onReset={mock()}
        onFileChange={mock()}
        onSelectFile={mock()}
        onCloseFile={mock()}
        onReady={mock()}
      />,
    );

    expect(screen.getByTestId('ide-readonly-banner')).toBeTruthy();
    expect(screen.getByTestId('sprint-diff-viewer')).toBeTruthy();
  });
});
