import { useTranslation } from 'react-i18next';
import { Copy, X } from 'lucide-react';
import type { ElementInspectorInfo, PreviewChromeVariant } from './types';

export interface PreviewFooterProps {
    hoveredElement: string | null;
    hoveredInspector?: ElementInspectorInfo | null;
    inspectorMode?: 'selector' | 'playwright';
    chromeVariant?: PreviewChromeVariant;
    isPicking?: boolean;
    pickedLocator?: string | null;
    onCopyPickedLocator?: () => void;
    onDismissPickedLocator?: () => void;
}

export function PreviewFooter({
    hoveredElement,
    hoveredInspector,
    inspectorMode = 'selector',
    chromeVariant = 'default',
    isPicking = false,
    pickedLocator,
    onCopyPickedLocator,
    onDismissPickedLocator,
}: PreviewFooterProps) {
    const { t } = useTranslation(['challenges']);

    const showPlaywrightHint =
        inspectorMode === 'playwright' &&
        hoveredInspector !== null &&
        hoveredInspector !== undefined;
    const normalizedPickedLocator = pickedLocator?.trim() || null;

    const handleCopyPickedLocator = () => {
        if (!normalizedPickedLocator) return;
        if (onCopyPickedLocator) {
            onCopyPickedLocator();
            return;
        }
        try {
            void Promise.resolve(
                navigator.clipboard?.writeText(normalizedPickedLocator),
            ).catch(() => undefined);
        } catch {
            // Clipboard access may be unavailable in restricted contexts.
        }
    };

    if (chromeVariant === 'workstation') {
        if (!isPicking && !normalizedPickedLocator) {
            return null;
        }

        const copyLabel = t('challenges:sprint.dock.copy', 'Copy');
        const dismissLabel = t('challenges:sprint.dock.dismiss', 'Dismiss');

        return (
            <div className="flex flex-col shrink-0">
                {isPicking && (showPlaywrightHint || hoveredElement || !normalizedPickedLocator) && (
                    <div
                        role="status"
                        className="flex min-h-8 items-center gap-2 border-t border-brand-orange/35 bg-brand-orange/10 px-3 py-1.5 text-xs text-foreground shrink-0"
                    >
                        <div
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full bg-brand-orange shrink-0"
                        />
                        {showPlaywrightHint ? (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 flex-1">
                                {hoveredInspector.suggestedLocator ? (
                                    <span
                                        className="font-mono font-medium text-[11px] leading-tight break-all text-foreground"
                                        title={hoveredInspector.suggestedLocator}
                                    >
                                        {hoveredInspector.suggestedLocator}
                                    </span>
                                ) : (
                                    <span
                                        className="font-mono font-medium text-[11px] leading-tight break-all"
                                        title={hoveredInspector.path}
                                    >
                                        {hoveredInspector.path}
                                    </span>
                                )}
                                {(hoveredInspector.role || hoveredInspector.testId) && (
                                    <span className="text-[11px] text-muted-foreground shrink-0">
                                        {[
                                            hoveredInspector.role
                                                ? `role="${hoveredInspector.role}"`
                                                : null,
                                            hoveredInspector.testId
                                                ? `testid="${hoveredInspector.testId}"`
                                                : null,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </span>
                                )}
                                {hoveredInspector.suggestedLocator && (
                                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--brand-orange-text)] shrink-0">
                                        <Copy
                                            className="h-2.5 w-2.5"
                                            aria-hidden="true"
                                        />
                                        {t(
                                            'challenges:playground.clickToCopyLocator',
                                            'Click to copy',
                                        )}
                                    </span>
                                )}
                            </div>
                        ) : hoveredElement ? (
                            <span
                                className="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground"
                                title={hoveredElement}
                            >
                                {hoveredElement}
                            </span>
                        ) : (
                            <span className="min-w-0 flex-1 text-[11px] text-foreground/90">
                                {t(
                                    'challenges:sprint.preview.pickingHint',
                                    'Pick Locator active — hover and click an element to copy its locator',
                                )}
                            </span>
                        )}
                    </div>
                )}

                {normalizedPickedLocator && (
                    <div
                        data-testid="picked-locator-bar"
                        className="flex min-h-9 shrink-0 items-center justify-between gap-2 border-t border-brand-orange/40 bg-[#202321] px-3 py-1.5 font-mono text-[11px] text-workspace-text"
                    >
                        <code
                            className="min-w-0 flex-1 truncate text-[#f6c4ae]"
                            title={normalizedPickedLocator}
                        >
                            {normalizedPickedLocator}
                        </code>
                        <div className="flex shrink-0 items-center gap-1">
                            <button
                                type="button"
                                onClick={handleCopyPickedLocator}
                                className="inline-flex items-center gap-1 rounded-sm border border-workspace-border bg-workspace-elevated px-2 py-0.5 text-[10px] text-workspace-text transition-colors hover:border-brand-orange/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                            >
                                <Copy
                                    className="h-2.5 w-2.5"
                                    aria-hidden="true"
                                />
                                <span>{copyLabel}</span>
                            </button>
                            <button
                                type="button"
                                aria-label={dismissLabel}
                                title={dismissLabel}
                                onClick={onDismissPickedLocator}
                                className="rounded-sm p-1 text-workspace-muted transition-colors hover:text-workspace-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                            >
                                <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="bg-muted/50 border-t border-border px-3 py-2 flex items-center justify-between text-sm text-foreground shrink-0 min-h-10 gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                {showPlaywrightHint ? (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 flex-1">
                        <div className="w-2.5 h-2.5 rounded-full bg-brand-orange shadow-sm shrink-0" />
                        {hoveredInspector.suggestedLocator ? (
                            <span
                                className="font-mono font-medium text-[11px] leading-tight break-all text-foreground"
                                title={hoveredInspector.suggestedLocator}
                            >
                                {hoveredInspector.suggestedLocator}
                            </span>
                        ) : (
                            <span
                                className="font-mono font-medium text-[11px] leading-tight break-all"
                                title={hoveredInspector.path}
                            >
                                {hoveredInspector.path}
                            </span>
                        )}
                        {(hoveredInspector.role || hoveredInspector.testId) && (
                            <span className="text-[11px] text-muted-foreground shrink-0">
                                {[
                                    hoveredInspector.role
                                        ? `role="${hoveredInspector.role}"`
                                        : null,
                                    hoveredInspector.testId
                                        ? `testid="${hoveredInspector.testId}"`
                                        : null,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </span>
                        )}
                        {hoveredInspector.suggestedLocator && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-[var(--brand-orange-text)] shrink-0">
                                <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                                {t(
                                    'challenges:playground.clickToCopyLocator',
                                    'Click to copy',
                                )}
                            </span>
                        )}
                    </div>
                ) : hoveredElement ? (
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shrink-0" />
                        <span
                            className="font-mono font-medium text-[11px] leading-tight break-all"
                            title={hoveredElement}
                        >
                            {hoveredElement}
                        </span>
                    </div>
                ) : (
                    <>
                        <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground/30 shrink-0" />
                        <span className="text-muted-foreground italic text-xs">
                            {inspectorMode === 'playwright'
                                ? t(
                                      'challenges:playground.inspectPlaywrightPrompt',
                                      'Hover elements to inspect Playwright locators',
                                  )
                                : 'Hover over elements to inspect'}
                        </span>
                    </>
                )}
            </div>
        </div>
    );
}
