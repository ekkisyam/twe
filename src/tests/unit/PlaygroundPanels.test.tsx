import { describe, it, expect, mock, beforeEach, afterEach, spyOn } from 'bun:test';
import { render, screen, cleanup } from '@testing-library/react';
import { EditorPanel } from '@/components/challenges/playground/editor-panel';
import { SelectorPanel } from '@/components/challenges/playground/selector-panel';
import { ResultsPanel } from '@/components/challenges/playground/results-panel';
import * as codeEditorModule from '@/components/challenges/code-editor';
import * as fileExplorerModule from '@/components/challenges/file-explorer';
import * as multiTabEditorModule from '@/components/challenges/multi-tab-editor';
import * as selectorInputModule from '@/components/challenges/selector-input';
import * as consoleOutputModule from '@/components/challenges/console-output';
import type { CodeEditorProps } from '@/components/challenges/editor/types';
import type { SelectorInputProps } from '@/components/challenges/selector-input';
import {
    createChallenge,
    createPlaygroundState,
} from '@/tests/fixtures/playground';

describe('Playground Panels', () => {
    beforeEach(() => {
        spyOn(codeEditorModule, 'CodeEditor').mockImplementation(
            ({ initialCode = '', onChange }: CodeEditorProps) => (
                <textarea
                    data-testid="code-editor"
                    defaultValue={initialCode}
                    onChange={(event) => onChange?.(event.target.value)}
                />
            ),
        );

        spyOn(fileExplorerModule, 'FileExplorer').mockImplementation(() => (
            <div data-testid="file-explorer">File Explorer</div>
        ));

        spyOn(multiTabEditorModule, 'MultiTabEditor').mockImplementation(() => (
            <div data-testid="multi-tab-editor">Multi Tab Editor</div>
        ));

        spyOn(selectorInputModule, 'SelectorInput').mockImplementation(
            ({ value = '', onChange, onValidate, defaultType = 'css' }: SelectorInputProps) => (
                <div data-testid="selector-input">
                    <input
                        data-testid="input-field"
                        value={value}
                        onChange={(event) => onChange?.(event.target.value, defaultType)}
                    />
                    <button
                        data-testid="validate-btn"
                        onClick={() => onValidate?.(value, defaultType)}
                    >
                        Validate
                    </button>
                </div>
            ),
        );

        spyOn(consoleOutputModule, 'ConsoleOutput').mockImplementation(() => (
            <div data-testid="console-output">Console Output</div>
        ));
    });

    afterEach(() => {
        cleanup();
        mock.restore();
    });

    const mockChallenge = createChallenge({
        slug: 'test',
        title: 'Test',
        starterCode: 'console.log("hello")',
        files: { '/index.js': 'console.log("hello")' },
        editableFiles: ['/index.js'],
    });

    const mockState = createPlaygroundState({
        code: 'console.log("hello")',
        setCode: mock(),
        selector: '',
        selectorType: 'css',
        fileContents: { '/index.js': 'console.log("hello")' },
        selectedFile: '/index.js',
        openFiles: ['/index.js'],
        resetCount: 0,
        isLayoutReady: true,
        testResults: [],
        consoleLogs: [],
        resultsTab: 'results',
        setResultsTab: mock(),
        setConsoleLogs: mock(),
        isRunning: false,
        hasPassed: false,
    });

    const mockHandlers = {
        onRunCode: mock(),
        onReset: mock(),
        onFileChange: mock(),
        onSelectFile: mock(),
        onCloseFile: mock(),
        onCodeChange: mock(),
        onReady: mock(),
        onSelectorChange: mock(),
        onValidate: mock(),
    };

    describe('EditorPanel', () => {
        it('should render single file editor', () => {
            // Modify challenge to be single file logic (no files prop or single file without MultiTab?)
            // The logic in EditorPanel checks: isMultiFile = challenge.files && Object.keys(challenge.files).length > 1;
            // Let's force single file mode
            const singleFileChallenge = { ...mockChallenge, files: { '/index.js': 'content' } }; // length 1

            render(
                <EditorPanel
                    challenge={singleFileChallenge}
                    state={mockState}
                    isMobile={false}
                    {...mockHandlers}
                />
            );

            expect(screen.getByTestId('code-editor')).toBeTruthy();
        });

        it('should render multi tab editor for multiple files', () => {
            const multiFileChallenge = {
                ...mockChallenge,
                files: { '/a.js': 'a', '/b.js': 'b' }
            };

            render(
                <EditorPanel
                    challenge={multiFileChallenge}
                    state={mockState}
                    isMobile={false}
                    {...mockHandlers}
                />
            );

            expect(screen.getByTestId('multi-tab-editor')).toBeTruthy();
        });
    });

    describe('SelectorPanel', () => {
        it('should render selector input', () => {
            const selectorState = createPlaygroundState({ ...mockState, selector: '.test' });

            render(
                <SelectorPanel
                    challenge={mockChallenge}
                    state={selectorState}
                    onSelectorChange={mockHandlers.onSelectorChange}
                    onValidate={mockHandlers.onValidate}
                />
            );

            expect(screen.getByTestId('selector-input')).toBeTruthy();
            expect(screen.getByDisplayValue('.test')).toBeTruthy();
        });

        it('should show success indication when passed', () => {
            const passedState = createPlaygroundState({
                ...mockState,
                hasPassed: true,
                testResults: [{ id: 'selector', name: 'Selector', passed: true }],
            });

            render(
                <SelectorPanel
                    challenge={mockChallenge}
                    state={passedState}
                    onSelectorChange={mockHandlers.onSelectorChange}
                    onValidate={mockHandlers.onValidate}
                />
            );

            expect(screen.getByText('challenges:playground.correct')).toBeTruthy();
        });

        it('should expose a busy state while validating', () => {
            const runningState = createPlaygroundState({
                ...mockState,
                selector: '.test',
                isRunning: true,
            });

            render(
                <SelectorPanel
                    challenge={mockChallenge}
                    state={runningState}
                    onSelectorChange={mockHandlers.onSelectorChange}
                    onValidate={mockHandlers.onValidate}
                />
            );

            const validateButton = screen
                .getByText('challenges:playground.testSelector')
                .closest('button');

            expect(validateButton?.getAttribute('aria-busy')).toBe('true');
        });
    });

    describe('ResultsPanel', () => {
        it('should show test results by default', () => {
            const resultState = createPlaygroundState({
                ...mockState,
                testResults: [{ id: '1', name: 'Test 1', passed: true }]
            });

            render(
                <ResultsPanel
                    challenge={mockChallenge}
                    state={resultState}
                    onRunCode={mockHandlers.onRunCode}
                />
            );

            expect(screen.getByText('Test 1')).toBeTruthy();
            expect(screen.getByText('✓ PASSED')).toBeTruthy();
        });

        it('should show console output in console tab', () => {
            const consoleState = createPlaygroundState({ ...mockState, resultsTab: 'console' });

            render(
                <ResultsPanel
                    challenge={mockChallenge}
                    state={consoleState}
                    onRunCode={mockHandlers.onRunCode}
                />
            );

            expect(screen.getByTestId('console-output')).toBeTruthy();
        });

        it('should expose a busy state while running code', () => {
            const runningState = createPlaygroundState({
                ...mockState,
                isRunning: true,
            });

            render(
                <ResultsPanel
                    challenge={mockChallenge}
                    state={runningState}
                    onRunCode={mockHandlers.onRunCode}
                />
            );

            const runButton = screen
                .getByText('common:actions.run')
                .closest('button');

            expect(runButton?.getAttribute('aria-busy')).toBe('true');
        });
    });
});
