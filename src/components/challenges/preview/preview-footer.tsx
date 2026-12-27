import { useTranslation } from 'react-i18next';
import { Copy } from 'lucide-react';
import type { ElementInspectorInfo } from './types';

interface PreviewFooterProps {
    hoveredElement: string | null;
    hoveredInspector?: ElementInspectorInfo | null;
    inspectorMode?: 'selector' | 'playwright';
    zoom: number;
}

export function PreviewFooter({
    hoveredElement,
    hoveredInspector,
    inspectorMode = 'selector',
    zoom,
}: PreviewFooterProps) {
    const { t } = useTranslation(['challenges']);

    const showPlaywrightHint =
        inspectorMode === 'playwright' && hoveredInspector !== null && hoveredInspector !== undefined;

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
                                {t('challenges:playground.clickToCopyLocator', 'Click to copy')}
                            </span>
                        )}
                    </div>
                ) : hoveredElement ? (
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shrink-0" />
                        <span className="font-mono font-medium text-[11px] leading-tight break-all" title={hoveredElement}>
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
            <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium shrink-0 tabular-nums">
                <span>{zoom}%</span>
            </div>
        </div>
    );
}
