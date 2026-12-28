export type EditorLanguage = 'javascript' | 'typescript' | 'css' | 'html';

export interface CodeEditorProps {
    initialCode?: string;
    language?: EditorLanguage;
    onChange?: (code: string) => void;
    onRun?: (code: string) => void;
    onReady?: () => void;
    storageKey?: string;
    fallbackStorageKey?: string;
    readOnly?: boolean;
    height?: string | number;
    showMinimap?: boolean;
    fontSize?: number;
    compactGutter?: boolean;
    wordWrap?: 'on' | 'off';
    className?: string;
    extraLibs?: { content: string; filePath?: string }[];
}
