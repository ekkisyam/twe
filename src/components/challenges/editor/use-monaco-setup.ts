import { useEffect, useRef, useCallback, useState } from 'react';
import { loader, type OnMount } from '@monaco-editor/react';
import type { editor, IDisposable } from 'monaco-editor';
import { storage } from '@/lib/storage-adapter';
import { CUSTOM_DARK_THEME, CUSTOM_LIGHT_THEME } from './themes';
import type { CodeEditorProps } from './types';

let monacoConfigured = false;

interface TypeScriptDefaults {
    setCompilerOptions(options: {
        target: unknown;
        module: unknown;
        allowNonTsExtensions: boolean;
        moduleResolution: unknown;
    }): void;
    setDiagnosticsOptions(options: {
        noSemanticValidation: boolean;
        noSyntaxValidation: boolean;
    }): void;
    addExtraLib(content: string, filePath?: string): IDisposable;
}

interface MonacoInstance {
    editor: {
        setTheme(theme: string): void;
        defineTheme(name: string, theme: editor.IStandaloneThemeData): void;
    };
    KeyMod: { CtrlCmd: number };
    KeyCode: { Enter: number; KeyS: number };
    typescript: {
        typescriptDefaults: TypeScriptDefaults;
        javascriptDefaults: TypeScriptDefaults;
        ScriptTarget: { ESNext: unknown };
        ModuleKind: { ESNext: unknown };
        ModuleResolutionKind: { NodeJs: unknown };
    };
}

function isObject(value: unknown): value is object {
    return typeof value === 'object' && value !== null;
}

function requireObject(value: unknown, name: string): object {
    if (!isObject(value)) {
        throw new TypeError(`Monaco ${name} API is unavailable`);
    }
    return value;
}

function requirePropertyContainer(value: unknown, name: string): object {
    if ((typeof value !== 'object' || value === null) && typeof value !== 'function') {
        throw new TypeError(`Monaco ${name} API is unavailable`);
    }
    return value;
}

function requireNumber(value: unknown, name: string): number {
    if (typeof value !== 'number') {
        throw new TypeError(`Monaco ${name} value is unavailable`);
    }
    return value;
}

function callMethod(target: object, name: string, args: unknown[]): unknown {
    const method: unknown = Reflect.get(target, name);
    if (typeof method !== 'function') {
        throw new TypeError(`Monaco ${name} method is unavailable`);
    }
    return Reflect.apply(method, target, args);
}

function createDefaultsAdapter(value: unknown, name: string): TypeScriptDefaults {
    const defaults = requireObject(value, name);
    return {
        setCompilerOptions: (options) => {
            callMethod(defaults, 'setCompilerOptions', [options]);
        },
        setDiagnosticsOptions: (options) => {
            callMethod(defaults, 'setDiagnosticsOptions', [options]);
        },
        addExtraLib: (content, filePath) => {
            const disposable = requireObject(
                callMethod(defaults, 'addExtraLib', [content, filePath]),
                `${name}.addExtraLib result`,
            );
            return {
                dispose: () => {
                    callMethod(disposable, 'dispose', []);
                },
            };
        },
    };
}

export function createMonacoAdapter(monaco: unknown): MonacoInstance {
    // @monaco-editor/react types its callback against editor.api, while
    // loader.config receives the full Monaco module with language contributions.
    const root = requireObject(monaco, 'root');
    const editorApi = requireObject(Reflect.get(root, 'editor'), 'editor');
    const typescriptApi = requireObject(
        Reflect.get(root, 'typescript'),
        'TypeScript contribution',
    );
    // Monaco exposes KeyMod as a class/function with static numeric modifiers.
    const keyMod = requirePropertyContainer(Reflect.get(root, 'KeyMod'), 'KeyMod');
    const keyCode = requireObject(Reflect.get(root, 'KeyCode'), 'KeyCode');
    const scriptTarget = requireObject(
        Reflect.get(typescriptApi, 'ScriptTarget'),
        'ScriptTarget',
    );
    const moduleKind = requireObject(
        Reflect.get(typescriptApi, 'ModuleKind'),
        'ModuleKind',
    );
    const moduleResolutionKind = requireObject(
        Reflect.get(typescriptApi, 'ModuleResolutionKind'),
        'ModuleResolutionKind',
    );

    return {
        editor: {
            setTheme: (theme) => {
                callMethod(editorApi, 'setTheme', [theme]);
            },
            defineTheme: (name, theme) => {
                callMethod(editorApi, 'defineTheme', [name, theme]);
            },
        },
        KeyMod: {
            CtrlCmd: requireNumber(Reflect.get(keyMod, 'CtrlCmd'), 'KeyMod.CtrlCmd'),
        },
        KeyCode: {
            Enter: requireNumber(Reflect.get(keyCode, 'Enter'), 'KeyCode.Enter'),
            KeyS: requireNumber(Reflect.get(keyCode, 'KeyS'), 'KeyCode.KeyS'),
        },
        typescript: {
            typescriptDefaults: createDefaultsAdapter(
                Reflect.get(typescriptApi, 'typescriptDefaults'),
                'typescriptDefaults',
            ),
            javascriptDefaults: createDefaultsAdapter(
                Reflect.get(typescriptApi, 'javascriptDefaults'),
                'javascriptDefaults',
            ),
            ScriptTarget: { ESNext: Reflect.get(scriptTarget, 'ESNext') },
            ModuleKind: { ESNext: Reflect.get(moduleKind, 'ESNext') },
            ModuleResolutionKind: {
                NodeJs: Reflect.get(moduleResolutionKind, 'NodeJs'),
            },
        },
    };
}

export function buildMonacoEditorOptions({
    readOnly = false,
    showMinimap = true,
    fontSize = 14,
    compactGutter = false,
    wordWrap = 'on',
}: Pick<
    CodeEditorProps,
    'readOnly' | 'showMinimap' | 'fontSize' | 'compactGutter' | 'wordWrap'
>): editor.IEditorOptions {
    return {
        readOnly,
        fontSize,
        fontFamily: "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace",
        minimap: { enabled: showMinimap },
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        automaticLayout: true,
        wordWrap,
        wrappingIndent: wordWrap === 'on' ? 'indent' : 'none',
        padding: compactGutter ? { top: 10, bottom: 10 } : { top: 12, bottom: 12 },
        glyphMargin: !compactGutter,
        folding: !compactGutter,
        lineNumbersMinChars: compactGutter ? 3 : 5,
        lineDecorationsWidth: compactGutter ? 6 : 10,
        overviewRulerLanes: compactGutter ? 0 : 2,
        hideCursorInOverviewRuler: compactGutter,
        scrollbar: compactGutter
            ? { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 }
            : { verticalScrollbarSize: 14, horizontalScrollbarSize: 10 },
        renderLineHighlight: 'all',
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        smoothScrolling: true,
        formatOnPaste: true,
        formatOnType: true,
        bracketPairColorization: { enabled: true },
        autoClosingBrackets: 'always',
        autoClosingQuotes: 'always',

        // Helpful autocomplete for Playwright/JS/TS APIs
        suggestOnTriggerCharacters: true,
        quickSuggestions: { other: true, comments: false, strings: false },
        snippetSuggestions: 'none',
        parameterHints: { enabled: true },
        hover: { enabled: true },
        contextmenu: true,
    };
}

export function useMonacoSetup(
    props: CodeEditorProps,
    monacoTheme: string
) {
    const {
        onRun,
        storageKey,
        onReady,
        extraLibs,
        readOnly = false,
        showMinimap = true,
        fontSize = 14,
        compactGutter = false,
        wordWrap = 'on',
    } = props;
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<MonacoInstance | null>(null);
    const runActionDisposableRef = useRef<IDisposable | null>(null);
    const saveActionDisposableRef = useRef<IDisposable | null>(null);
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const [mountVersion, setMountVersion] = useState(0);

    // Configure Monaco loader on client side
    useEffect(() => {
        if (!monacoConfigured && typeof window !== 'undefined') {
            void import('monaco-editor').then((monaco) => {
                loader.config({ monaco });
                monacoConfigured = true;
            });
        }
    }, []);


    // Update theme dynamically
    useEffect(() => {
        if (monacoRef.current) {
            monacoRef.current.editor.setTheme(monacoTheme);
        }
    }, [monacoTheme]);

    // Handle editor mount and configuration
    const handleEditorMount: OnMount = useCallback(
        (editorInstance, monaco) => {
            const monacoApi = createMonacoAdapter(monaco);
            editorRef.current = editorInstance;
            monacoRef.current = monacoApi;

            // Compiler Options
            monacoApi.typescript.typescriptDefaults.setCompilerOptions({
                target: monacoApi.typescript.ScriptTarget.ESNext,
                module: monacoApi.typescript.ModuleKind.ESNext,
                allowNonTsExtensions: true,
                moduleResolution: monacoApi.typescript.ModuleResolutionKind.NodeJs,
            });

            // Diagnostics
            const diagOptions = {
                noSemanticValidation: true,
                noSyntaxValidation: false,
            };
            monacoApi.typescript.typescriptDefaults.setDiagnosticsOptions(diagOptions);
            monacoApi.typescript.javascriptDefaults.setDiagnosticsOptions(diagOptions);

            // Register Themes
            monacoApi.editor.defineTheme('customDark', CUSTOM_DARK_THEME);
            monacoApi.editor.defineTheme('customLight', CUSTOM_LIGHT_THEME);
            monacoApi.editor.setTheme(monacoTheme);

            setMountVersion((prev) => prev + 1);
            editorInstance.focus();
            onReadyRef.current?.();
        },
        [monacoTheme]
    );

    // Sync reactive editor ergonomics options when props change
    useEffect(() => {
        if (mountVersion === 0 || !editorRef.current) return;

        editorRef.current.updateOptions(
            buildMonacoEditorOptions({
                readOnly,
                showMinimap,
                fontSize,
                compactGutter,
                wordWrap,
            }),
        );
    }, [mountVersion, readOnly, showMinimap, fontSize, compactGutter, wordWrap]);

    // Register 'Run Code' shortcut and dispose cleanly on re-registration or unmount
    useEffect(() => {
        if (mountVersion === 0 || !editorRef.current || !monacoRef.current) {
            return;
        }

        runActionDisposableRef.current?.dispose();
        const monacoApi = monacoRef.current;
        const disposable = editorRef.current.addAction({
            id: 'run-code',
            label: 'Run Code',
            keybindings: [monacoApi.KeyMod.CtrlCmd | monacoApi.KeyCode.Enter],
            run: (activeEditor) => onRun?.(activeEditor.getValue()),
        });
        runActionDisposableRef.current = disposable;

        return () => {
            disposable.dispose();
            if (runActionDisposableRef.current === disposable) {
                runActionDisposableRef.current = null;
            }
        };
    }, [mountVersion, onRun]);

    // Register 'Save Code' shortcut and dispose cleanly on storageKey change or unmount
    useEffect(() => {
        if (mountVersion === 0 || !editorRef.current || !monacoRef.current) {
            return;
        }

        saveActionDisposableRef.current?.dispose();
        const monacoApi = monacoRef.current;
        const disposable = editorRef.current.addAction({
            id: 'save-code',
            label: 'Save Code',
            keybindings: [monacoApi.KeyMod.CtrlCmd | monacoApi.KeyCode.KeyS],
            run: (activeEditor) => {
                if (storageKey) {
                    void storage.setItem(storageKey, activeEditor.getValue());
                }
            },
        });
        saveActionDisposableRef.current = disposable;

        return () => {
            disposable.dispose();
            if (saveActionDisposableRef.current === disposable) {
                saveActionDisposableRef.current = null;
            }
        };
    }, [mountVersion, storageKey]);

    // Handle extraLibs with cleanup
    useEffect(() => {
        if (mountVersion === 0 || !monacoRef.current || !extraLibs) return;

        const monaco = monacoRef.current;
        const disposables: IDisposable[] = [];

        extraLibs.forEach((lib) => {
            disposables.push(monaco.typescript.javascriptDefaults.addExtraLib(lib.content, lib.filePath));
            disposables.push(monaco.typescript.typescriptDefaults.addExtraLib(lib.content, lib.filePath));
        });

        return () => {
            disposables.forEach(d => d.dispose());
        };
    }, [mountVersion, extraLibs]);

    return {
        editorRef,
        monacoRef,
        handleEditorMount,
    };
}
