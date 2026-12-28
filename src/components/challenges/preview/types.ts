import type { RefObject } from 'react';

export type SelectorType = 'css' | 'xpath';

export type PreviewChromeVariant = 'default' | 'workstation';

export interface PreviewEnvironmentOption {
    id: string;
    label: string;
    tone?: 'buggy' | 'fixed' | 'neutral';
}

export interface ElementInspectorInfo {
    path: string;
    tag: string;
    role?: string;
    name?: string;
    testId?: string;
    id?: string;
    suggestedLocator?: string;
}

export interface WebComponentPreviewProps {
    htmlContent: string;
    cssContent?: string;
    targetElementId?: string;
    targetSelector?: string;
    userSelector?: string;
    selectorType?: SelectorType;
    targetSelectorType?: SelectorType;
    onElementClick?: (elementPath: string) => void;
    onElementInspectClick?: (info: ElementInspectorInfo) => void;
    onValidationChange?: (result: {
        isValid: boolean;
        matchCount: number;
    }) => void;
    executionSnapshotHtml?: string | null;
    onResetSnapshot?: () => void;
    inspectorMode?: 'selector' | 'playwright';
    showControls?: boolean;
    height?: string | number;
    className?: string;
    iframeRef?: RefObject<HTMLIFrameElement | null>;
    files?: Record<string, string>;
    currentPath?: string;
    onNavigate?: (path: string) => void;
    displayUrl?: string;
    resolvedVfsPath?: string;
    chromeVariant?: PreviewChromeVariant;
    pickedLocator?: string | null;
    onCopyPickedLocator?: () => void;
    onDismissPickedLocator?: () => void;
    environmentOptions?: PreviewEnvironmentOption[];
    activeEnvironmentId?: string;
    onEnvironmentChange?: (environmentId: string) => void;
    interactivePickerToggle?: boolean;
    onReloadPreview?: () => void;
}

export type ViewMode = 'preview' | 'source';

export interface PreviewState {
    zoom: number;
    setZoom: (val: number | ((prev: number) => number)) => void;
    hoveredElement: string | null;
    setHoveredElement: (val: string | null) => void;
    viewMode: ViewMode;
    setViewMode: (val: ViewMode) => void;
    isFullscreen: boolean;
    setIsFullscreen: (val: boolean) => void;
}
