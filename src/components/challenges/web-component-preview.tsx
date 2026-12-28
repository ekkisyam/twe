import { useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { omitUndefined } from '@/lib/omit-undefined';
import {
  type WebComponentPreviewProps,
  normalizePreviewVfsPath,
  usePreviewState,
  PreviewHeader,
  PreviewFooter,
  IframeContainer,
} from './preview';

/**
 * WebComponentPreview - Visual preview for selector challenges
 * 
 * Refactored in 2026 for improved maintainability.
 * This component orchestrates the sandboxed iframe preview, 
 * element inspection, and selector highlighting.
 */
export function WebComponentPreview(props: WebComponentPreviewProps) {
  const {
    htmlContent,
    showControls = true,
    className,
    iframeRef: externalIframeRef,
    files,
    currentPath,
    targetElementId,
    executionSnapshotHtml,
    onResetSnapshot,
    inspectorMode = 'selector',
    displayUrl,
    resolvedVfsPath,
    chromeVariant = 'default',
    pickedLocator,
    onCopyPickedLocator,
    onDismissPickedLocator,
    environmentOptions,
    activeEnvironmentId,
    onEnvironmentChange,
    interactivePickerToggle,
    onReloadPreview,
    onNavigate,
  } = props;

  const internalIframeRef = useRef<HTMLIFrameElement>(null);
  const iframeRef = externalIframeRef || internalIframeRef;
  const isSnapshotActive = Boolean(executionSnapshotHtml);
  const effectiveInteractivePicker =
    interactivePickerToggle ?? chromeVariant === 'workstation';

  const handleNavigate = useCallback(
    (rawPath: string) => {
      const safePath = normalizePreviewVfsPath(rawPath);
      if (!safePath) return;
      if (isSnapshotActive) {
        onResetSnapshot?.();
      }
      onNavigate?.(safePath);
    },
    [isSnapshotActive, onNavigate, onResetSnapshot],
  );

  // Delegate logic to custom hook
  const {
    zoom,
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
  } = usePreviewState(
    {
      ...props,
      interactivePickerToggle: effectiveInteractivePicker,
      ...omitUndefined({
        onNavigate: onNavigate ? handleNavigate : undefined,
      }),
    },
    iframeRef,
  );

  const shouldShowReload = Boolean(
    onReloadPreview ||
      effectiveInteractivePicker ||
      chromeVariant === 'workstation',
  );
  const handleReloadPreview = useCallback(() => {
    onReloadPreview?.();
    handleReload();
  }, [onReloadPreview, handleReload]);

  return (
    <div
      className={cn(
        'flex flex-col bg-background rounded-lg overflow-hidden border border-border/50 shadow-sm relative',
        isFullscreen && 'fixed inset-4 z-50 border-2 shadow-2xl',
        className,
      )}
    >
      {/* Browser Window Frame with Toolbar */}
      <PreviewHeader
        {...omitUndefined({
          currentPath,
          files,
          targetElementId,
          onResetSnapshot,
          displayUrl,
          resolvedVfsPath,
          environmentOptions,
          activeEnvironmentId,
          onEnvironmentChange,
          pickLocatorActive: effectiveInteractivePicker
            ? pickLocatorActive
            : undefined,
          onTogglePickLocator: effectiveInteractivePicker
            ? handleTogglePickLocator
            : undefined,
          onReloadPreview: shouldShowReload ? handleReloadPreview : undefined,
        })}
        chromeVariant={chromeVariant}
        isSnapshotActive={isSnapshotActive}
        viewMode={viewMode}
        setViewMode={setViewMode}
        zoom={zoom}
        handleZoomIn={handleZoomIn}
        handleZoomOut={handleZoomOut}
        showControls={showControls}
      />

      {/* Main Preview/Source View Area */}
      <IframeContainer
        iframeRef={iframeRef}
        viewMode={viewMode}
        zoom={zoom}
        htmlContent={htmlContent}
      />

      {/* Status Bar / Inspector Footer */}
      {viewMode === 'preview' && (
        <PreviewFooter
          hoveredElement={hoveredElement}
          hoveredInspector={hoveredInspector}
          inspectorMode={inspectorMode}
          chromeVariant={chromeVariant}
          isPicking={effectiveInteractivePicker ? pickLocatorActive : false}
          {...omitUndefined({
            pickedLocator,
            onCopyPickedLocator,
            onDismissPickedLocator,
          })}
        />
      )}

      {/* Fullscreen Overlay Backdrop */}
      {isFullscreen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm -z-10"
          onClick={() => setIsFullscreen(false)}
        />
      )}
    </div>
  );
}

export default WebComponentPreview;
