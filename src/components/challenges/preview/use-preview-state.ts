import { useState, useEffect, useCallback } from 'react';
import { omitUndefined } from '@/lib/omit-undefined';
import { HIGHLIGHT_STYLES, INJECTED_SCRIPTS } from './constants';
import type {
    ElementInspectorInfo,
    WebComponentPreviewProps,
    ViewMode,
} from './types';

type PreviewMessage =
    | { type: 'elementClick'; path: string; inspector?: ElementInspectorInfo }
    | {
          type: 'elementHover';
          path: string | null;
          inspector?: ElementInspectorInfo | null;
      }
    | { type: 'validationResult'; isValid: boolean; matchCount: number }
    | { type: 'vfsNavigate'; path: string };

function isElementInspectorInfo(value: unknown): value is ElementInspectorInfo {
    if (typeof value !== 'object' || value === null) return false;
    if (!('path' in value) || typeof value.path !== 'string') return false;
    if (!('tag' in value) || typeof value.tag !== 'string') return false;
    if ('role' in value && value.role !== undefined && typeof value.role !== 'string') {
        return false;
    }
    if ('name' in value && value.name !== undefined && typeof value.name !== 'string') {
        return false;
    }
    if ('testId' in value && value.testId !== undefined && typeof value.testId !== 'string') {
        return false;
    }
    if ('id' in value && value.id !== undefined && typeof value.id !== 'string') {
        return false;
    }
    if (
        'suggestedLocator' in value &&
        value.suggestedLocator !== undefined &&
        typeof value.suggestedLocator !== 'string'
    ) {
        return false;
    }
    return true;
}

function isPreviewMessage(value: unknown): value is PreviewMessage {
    if (typeof value !== 'object' || value === null || !('type' in value)) {
        return false;
    }

    const type = value.type;
    if (typeof type !== 'string') return false;

    if (type === 'validationResult') {
        return (
            'isValid' in value &&
            typeof value.isValid === 'boolean' &&
            'matchCount' in value &&
            typeof value.matchCount === 'number'
        );
    }

    if (type === 'elementHover') {
        const hasValidPath =
            'path' in value &&
            (typeof value.path === 'string' || value.path === null);
        const hasValidInspector =
            !('inspector' in value) ||
            value.inspector === null ||
            value.inspector === undefined ||
            isElementInspectorInfo(value.inspector);
        return hasValidPath && hasValidInspector;
    }

    if (type === 'elementClick') {
        const hasValidPath = 'path' in value && typeof value.path === 'string';
        const hasValidInspector =
            !('inspector' in value) ||
            value.inspector === undefined ||
            isElementInspectorInfo(value.inspector);
        return hasValidPath && hasValidInspector;
    }

    return (
        type === 'vfsNavigate' &&
        'path' in value &&
        typeof value.path === 'string'
    );
}

export function usePreviewState(
    props: WebComponentPreviewProps,
    iframeRef: React.RefObject<HTMLIFrameElement | null>
) {
    const {
        htmlContent,
        cssContent,
        targetElementId,
        targetSelector,
        userSelector,
        selectorType = 'css',
        onElementClick,
        onElementInspectClick,
        onValidationChange,
        onNavigate,
        targetSelectorType = 'css',
        executionSnapshotHtml,
        interactivePickerToggle = false,
    } = props;

    const [zoom, setZoom] = useState(100);
    const [hoveredElement, setHoveredElement] = useState<string | null>(null);
    const [hoveredInspector, setHoveredInspector] =
        useState<ElementInspectorInfo | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [viewMode, setViewMode] = useState<ViewMode>('preview');
    const [pickLocatorActive, setPickLocatorActive] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);

    const activeHtml = executionSnapshotHtml ?? htmlContent;
    const pickerEnabledByDefault = !interactivePickerToggle;

    // Generate the full HTML document for the iframe
    const getFullIframeDocument = useCallback(() => {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 16px;
            font-family: 'Instrument Sans', system-ui, sans-serif;
            background: #ffffff;
            color: #1f2937;
            min-height: 100vh;
          }
          ${HIGHLIGHT_STYLES}
          ${cssContent || ''}
        </style>
        <script>
          window.__TWE_PREVIEW_MODE__ = true;
          window.__TWE_PICK_LOCATOR__ = ${pickerEnabledByDefault ? 'true' : 'false'};
          window.__TWE_PICK_INTERCEPT__ = ${interactivePickerToggle ? 'true' : 'false'};
        </script>
      </head>
      <body>
        ${activeHtml}
        <script>${INJECTED_SCRIPTS}</script>
        <script>
          // Initial highlight of target element
          setTimeout(() => {
            ${targetElementId
                ? `
                const target = document.getElementById('${targetElementId}');
                if (target) target.classList.add('twe-target-highlight');
              `
                : ''
            }
            ${targetSelector && !targetElementId
                ? `highlightElements('${targetSelector}', 'css', 'twe-target-highlight');`
                : ''
            }
          }, 100);
        </script>
      </body>
      </html>
    `;
    }, [
        activeHtml,
        cssContent,
        targetElementId,
        targetSelector,
        pickerEnabledByDefault,
        interactivePickerToggle,
        reloadTick,
    ]);

    // Effect: Update iframe content when the preview document changes. The
    // iframe stays mounted while source mode is shown, so switching modes
    // should not recreate its sandbox document or interrupt its layout.
    useEffect(() => {
        const iframe = iframeRef.current;
        if (!iframe) return;

        // Use srcdoc so the preview keeps an opaque sandbox origin. This lets
        // the inspector communicate through postMessage without granting the
        // preview access to the parent origin.
        iframe.srcdoc = getFullIframeDocument();
    }, [getFullIframeDocument, iframeRef]);

    // Sync interactive Pick Locator mode state into the iframe without reloading srcdoc
    useEffect(() => {
        if (!interactivePickerToggle) return;
        const iframe = iframeRef.current;
        if (!iframe?.contentWindow) return;
        iframe.contentWindow.postMessage(
            {
                type: 'setPickLocator',
                enabled: pickLocatorActive,
                intercept: true,
            },
            '*',
        );
    }, [interactivePickerToggle, pickLocatorActive, iframeRef]);

    // Effect: Listen for messages from the iframe
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (
                iframeRef.current?.contentWindow &&
                event.source !== iframeRef.current.contentWindow
            ) {
                return;
            }

            if (!isPreviewMessage(event.data)) return;
            const data = event.data;

            switch (data.type) {
                case 'elementClick':
                    onElementClick?.(data.path);
                    if (data.inspector) {
                        onElementInspectClick?.({
                            path: data.inspector.path,
                            tag: data.inspector.tag,
                            ...omitUndefined({
                                role: data.inspector.role,
                                name: data.inspector.name,
                                testId: data.inspector.testId,
                                id: data.inspector.id,
                                suggestedLocator:
                                    data.inspector.suggestedLocator,
                            }),
                        });
                    }
                    if (interactivePickerToggle) {
                        setPickLocatorActive(false);
                        setHoveredElement(null);
                        setHoveredInspector(null);
                    }
                    break;
                case 'elementHover':
                    setHoveredElement(data.path);
                    setHoveredInspector(data.inspector ?? null);
                    break;
                case 'validationResult':
                    onValidationChange?.({
                        isValid: data.isValid,
                        matchCount: data.matchCount,
                    });
                    break;
                case 'vfsNavigate':
                    onNavigate?.(data.path);
                    break;
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [
        onElementClick,
        onElementInspectClick,
        onValidationChange,
        onNavigate,
        iframeRef,
        interactivePickerToggle,
    ]);

    // Effect: Highlight user's selector matches
    useEffect(() => {
        const iframe = iframeRef.current;
        if (!iframe?.contentWindow || !userSelector || viewMode !== 'preview') return;

        iframe.contentWindow.postMessage(
            {
                type: 'highlight',
                selector: userSelector,
                selectorType,
                className: 'twe-user-match',
                targetSelector,
                targetSelectorType,
            },
            '*',
        );

        return () => {
            if (iframe?.contentWindow) {
                iframe.contentWindow.postMessage({ type: 'clearHighlights' }, '*');
            }
        };
    }, [userSelector, selectorType, viewMode, targetSelector, targetSelectorType, iframeRef]);

    const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
    const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));
    const handleTogglePickLocator = () => setPickLocatorActive((prev) => !prev);
    const handleReload = () => setReloadTick((prev) => prev + 1);

    return {
        zoom,
        setZoom,
        hoveredElement,
        hoveredInspector,
        viewMode,
        setViewMode,
        isFullscreen,
        setIsFullscreen,
        pickLocatorActive,
        handleTogglePickLocator,
        handleReload,
        handleZoomIn,
        handleZoomOut,
    };
}
