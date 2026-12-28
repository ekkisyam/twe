import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Lock,
    Eye,
    Code2,
    Minus,
    Plus,
    MousePointerClick,
    RotateCcw,
    Crosshair,
    RefreshCw,
    X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type {
    PreviewChromeVariant,
    PreviewEnvironmentOption,
    ViewMode,
} from './types';

export interface PreviewHeaderProps {
    currentPath?: string;
    files?: Record<string, string>;
    targetElementId?: string;
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
    zoom: number;
    handleZoomIn: () => void;
    handleZoomOut: () => void;
    showControls?: boolean;
    isSnapshotActive?: boolean;
    onResetSnapshot?: () => void;
    displayUrl?: string;
    resolvedVfsPath?: string;
    chromeVariant?: PreviewChromeVariant;
    environmentOptions?: PreviewEnvironmentOption[];
    activeEnvironmentId?: string;
    onEnvironmentChange?: (environmentId: string) => void;
    pickLocatorActive?: boolean;
    onTogglePickLocator?: () => void;
    onReloadPreview?: () => void;
}

const NEUTRAL_ACTIVE_TAB_CLASS =
    'bg-secondary text-foreground border-border font-medium shadow-xs';
const NEUTRAL_INACTIVE_TAB_CLASS =
    'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/70';

function getEnvironmentDotClass(
    tone?: PreviewEnvironmentOption['tone'],
): string {
    if (tone === 'buggy') return 'bg-brand-error';
    if (tone === 'fixed') return 'bg-brand-success';
    return 'bg-muted-foreground/60';
}

export function PreviewHeader({
    currentPath,
    files,
    targetElementId,
    viewMode,
    setViewMode,
    zoom,
    handleZoomIn,
    handleZoomOut,
    showControls,
    isSnapshotActive = false,
    onResetSnapshot,
    displayUrl,
    resolvedVfsPath,
    chromeVariant = 'default',
    environmentOptions,
    activeEnvironmentId,
    onEnvironmentChange,
    pickLocatorActive = false,
    onTogglePickLocator,
    onReloadPreview,
}: PreviewHeaderProps) {
    const { t } = useTranslation(['challenges']);
    const effectivePath = resolvedVfsPath || currentPath || '/index.html';
    const previewUrl =
        displayUrl ??
        (files
            ? `testingwithekki.local${effectivePath}`
            : targetElementId
              ? `target-website.com/preview#${targetElementId}`
              : 'target-website.com/preview');
    const urlTooltip =
        resolvedVfsPath && displayUrl
            ? t('challenges:sprint.preview.routeTooltip', {
                  url: previewUrl,
                  route: resolvedVfsPath,
                  defaultValue: '{{url}} (route: {{route}})',
              })
            : previewUrl;
    const hasEnvironmentSwitcher = Boolean(
        environmentOptions &&
            environmentOptions.length > 1 &&
            onEnvironmentChange,
    );
    const afterRunLabel = t('challenges:playground.afterRunBadge', 'After Run');
    const exitSnapshotLabel = t(
        'challenges:sprint.preview.exitSnapshot',
        'Exit post-run snapshot and return to live preview',
    );
    const reloadLabel = t(
        'challenges:sprint.workspace.reloadPreview',
        'Reload Preview',
    );
    const buildLabel = t(
        'challenges:sprint.workspace.environmentLabel',
        'Build',
    );

    const handleToolbarKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (
            event.key !== 'ArrowRight' &&
            event.key !== 'ArrowLeft' &&
            event.key !== 'Home' &&
            event.key !== 'End'
        ) {
            return;
        }
        const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
                'button:not(:disabled)',
            ),
        );
        if (buttons.length === 0) return;

        const currentIndex = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
        );
        if (currentIndex === -1) return;

        let nextIndex = currentIndex;
        if (event.key === 'ArrowRight') {
            nextIndex = (currentIndex + 1) % buttons.length;
        } else if (event.key === 'ArrowLeft') {
            nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        } else if (event.key === 'Home') {
            nextIndex = 0;
        } else if (event.key === 'End') {
            nextIndex = buttons.length - 1;
        }

        const nextButton = buttons.at(nextIndex);
        if (nextButton) {
            event.preventDefault();
            nextButton.focus();
        }
    };

    if (chromeVariant === 'workstation') {
        return (
            <div
                data-testid="preview-header"
                className="@container flex flex-col border-b border-border bg-muted/60 shrink-0"
            >
                {/* Row 1: Studio Browser Address Bar */}
                <div className="flex h-9 items-center gap-2 border-b border-border/70 px-2.5">
                    <div
                        className="@max-[340px]:hidden flex gap-1.5 shrink-0 group"
                        aria-hidden="true"
                    >
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500/75 group-hover:bg-red-500 transition-colors" />
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/75 group-hover:bg-yellow-500 transition-colors" />
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500/75 group-hover:bg-green-500 transition-colors" />
                    </div>

                    <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 h-7">
                        <Lock
                            className="h-3 w-3 text-muted-foreground shrink-0"
                            aria-hidden="true"
                        />
                        <span
                            data-testid="preview-url-bar"
                            className="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground/90"
                            title={urlTooltip}
                        >
                            {previewUrl}
                        </span>

                        {/* Integrated Interactive Snapshot Pill */}
                        {isSnapshotActive &&
                            viewMode === 'preview' &&
                            (onResetSnapshot ? (
                                <button
                                    type="button"
                                    data-testid="preview-snapshot-badge"
                                    onClick={onResetSnapshot}
                                    title={exitSnapshotLabel}
                                    aria-label={`${afterRunLabel} — ${exitSnapshotLabel}`}
                                    className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full border border-brand-success/40 bg-brand-success/15 px-2 text-[10px] font-medium text-[#8ee6bf] whitespace-nowrap transition-colors hover:bg-brand-success/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="h-1.5 w-1.5 rounded-full bg-brand-success shrink-0"
                                    />
                                    <span>{afterRunLabel}</span>
                                    <X
                                        className="h-2.5 w-2.5 shrink-0 opacity-85"
                                        aria-hidden="true"
                                    />
                                </button>
                            ) : (
                                <span
                                    data-testid="preview-snapshot-badge"
                                    className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full border border-brand-success/40 bg-brand-success/15 px-2 text-[10px] font-medium text-[#8ee6bf] whitespace-nowrap"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="h-1.5 w-1.5 rounded-full bg-brand-success shrink-0"
                                    />
                                    <span>{afterRunLabel}</span>
                                </span>
                            ))}
                    </div>

                    {onReloadPreview && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                            onClick={onReloadPreview}
                            title={reloadLabel}
                            aria-label={reloadLabel}
                        >
                            <RefreshCw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                        </Button>
                    )}
                </div>

                {/* Row 2: Slim 32px Studio Toolbar Strip */}
                <div
                    role="toolbar"
                    aria-label={t(
                        'challenges:playground.previewVisualLabel',
                        'Preview',
                    )}
                    onKeyDown={handleToolbarKeyDown}
                    className="flex min-h-8 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-2.5 py-1"
                >
                    <div className="flex min-w-0 items-center gap-1.5 shrink-0">
                        {/* Neutral Preview | HTML Switch */}
                        <div
                            role="group"
                            aria-label={t(
                                'challenges:playground.previewVisualLabel',
                                'Preview',
                            )}
                            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-background p-0.5 shrink-0"
                        >
                            <button
                                type="button"
                                onClick={() => setViewMode('preview')}
                                className={cn(
                                    'inline-flex h-6 items-center gap-1 rounded-[4px] border px-2 text-[11px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                                    viewMode === 'preview'
                                        ? NEUTRAL_ACTIVE_TAB_CLASS
                                        : NEUTRAL_INACTIVE_TAB_CLASS,
                                )}
                                title="Visual Preview"
                                aria-label="Visual Preview"
                                aria-pressed={viewMode === 'preview'}
                            >
                                <Eye
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    {t(
                                        'challenges:playground.previewVisualLabel',
                                        'Preview',
                                    )}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('source')}
                                className={cn(
                                    'inline-flex h-6 items-center gap-1 rounded-[4px] border px-2 text-[11px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                                    viewMode === 'source'
                                        ? NEUTRAL_ACTIVE_TAB_CLASS
                                        : NEUTRAL_INACTIVE_TAB_CLASS,
                                )}
                                title="View Source"
                                aria-label="View Source"
                                aria-pressed={viewMode === 'source'}
                            >
                                <Code2
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    {t(
                                        'challenges:playground.previewHtmlLabel',
                                        'HTML',
                                    )}
                                </span>
                            </button>
                        </div>

                        {/* Interactive Pick Locator Toggle */}
                        {showControls &&
                            viewMode === 'preview' &&
                            onTogglePickLocator && (
                                <button
                                    type="button"
                                    onClick={onTogglePickLocator}
                                    aria-pressed={pickLocatorActive}
                                    data-testid="preview-pick-locator-btn"
                                    title={t(
                                        'challenges:sprint.workspace.pickLocator',
                                        'Pick Locator',
                                    )}
                                    className={cn(
                                        'inline-flex h-6 shrink-0 items-center gap-1 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                                        pickLocatorActive
                                            ? 'border-brand-orange/50 bg-brand-orange/15 text-[var(--brand-orange-text)]'
                                            : 'border-border bg-background text-muted-foreground hover:text-foreground hover:bg-secondary/60',
                                    )}
                                >
                                    <Crosshair
                                        className="h-3 w-3 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {pickLocatorActive
                                            ? t(
                                                  'challenges:sprint.workspace.pickingLocator',
                                                  'Picking...',
                                              )
                                            : t(
                                                  'challenges:sprint.workspace.pickLocator',
                                                  'Pick Locator',
                                              )}
                                    </span>
                                </button>
                            )}
                    </div>

                    {/* Inline Build / Environment Switcher (inline at >=620px, clean sub-strip below without orphaning zoom) */}
                    {hasEnvironmentSwitcher &&
                        environmentOptions &&
                        onEnvironmentChange && (
                            <div
                                data-testid="preview-environment-switcher"
                                role="group"
                                aria-label={buildLabel}
                                className="order-last flex w-full flex-wrap items-center gap-1 border-t border-border/60 pt-1 @[620px]:order-none @[620px]:w-auto @[620px]:border-t-0 @[620px]:border-l @[620px]:border-border @[620px]:pl-2 @[620px]:pt-0 shrink-0"
                            >
                                <span className="@[620px]:hidden font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground mr-0.5">
                                    {buildLabel}
                                </span>
                                {environmentOptions.map((option) => {
                                    const isActive =
                                        option.id === activeEnvironmentId;
                                    return (
                                        <button
                                            key={option.id}
                                            type="button"
                                            aria-pressed={isActive}
                                            data-testid={`preview-env-${option.id}`}
                                            onClick={() =>
                                                onEnvironmentChange(option.id)
                                            }
                                            className={cn(
                                                'inline-flex h-6 items-center gap-1.5 rounded-sm border px-2 font-mono text-[10.5px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                                                isActive
                                                    ? 'border-foreground/30 bg-secondary font-medium text-foreground'
                                                    : 'border-transparent text-muted-foreground hover:border-border hover:bg-secondary/50 hover:text-foreground',
                                            )}
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    'h-1.5 w-1.5 rounded-full shrink-0',
                                                    getEnvironmentDotClass(
                                                        option.tone,
                                                    ),
                                                )}
                                            />
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                    {/* Compact Container-Responsive Zoom Controls */}
                    {viewMode === 'preview' && (
                        <div
                            data-testid="preview-zoom-controls"
                            role="group"
                            aria-label="Zoom"
                            className="ml-auto flex items-center gap-0.5 shrink-0"
                        >
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 shrink-0 @max-[280px]:hidden"
                                onClick={handleZoomOut}
                                title="Zoom Out"
                                aria-label="Zoom Out"
                            >
                                <Minus
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                />
                            </Button>
                            <span
                                data-testid="preview-zoom-value"
                                className="text-[11px] min-w-[2.25rem] text-center tabular-nums text-muted-foreground whitespace-nowrap shrink-0"
                            >
                                {zoom}%
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 shrink-0 @max-[280px]:hidden"
                                onClick={handleZoomIn}
                                title="Zoom In"
                                aria-label="Zoom In"
                            >
                                <Plus
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                />
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <>
            <div
                data-testid="preview-header"
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-muted/50 px-3 py-2 shrink-0"
            >
                {/* Window Controls & URL Bar */}
                <div className="flex min-w-0 flex-[1_1_190px] items-center gap-2">
                    <div
                        className="hidden sm:flex gap-1.5 shrink-0 group"
                        aria-hidden="true"
                    >
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500/80 group-hover:bg-red-500 transition-colors" />
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 group-hover:bg-yellow-500 transition-colors" />
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500/80 group-hover:bg-green-500 transition-colors" />
                    </div>

                    <div className="flex min-w-0 flex-1 items-center bg-background border border-border rounded-md px-2.5 h-8 shadow-sm">
                        <Lock
                            className="h-3 w-3 text-muted-foreground mr-2 shrink-0"
                            aria-hidden="true"
                        />
                        <span
                            data-testid="preview-url-bar"
                            className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground"
                            title={urlTooltip}
                        >
                            {previewUrl}
                        </span>
                    </div>

                    {onReloadPreview && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                            onClick={onReloadPreview}
                            title={reloadLabel}
                            aria-label={reloadLabel}
                        >
                            <RefreshCw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                        </Button>
                    )}
                </div>

                {/* Preview Controls */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-full">
                    {/* Neutral Visual/Source Toggle */}
                    <div className="flex items-center gap-0.5 bg-background border border-border rounded-md p-0.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => setViewMode('preview')}
                            className={cn(
                                'inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                                viewMode === 'preview'
                                    ? NEUTRAL_ACTIVE_TAB_CLASS
                                    : NEUTRAL_INACTIVE_TAB_CLASS,
                            )}
                            title="Visual Preview"
                            aria-label="Visual Preview"
                            aria-pressed={viewMode === 'preview'}
                        >
                            <Eye
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                {t(
                                    'challenges:playground.previewVisualLabel',
                                    'Preview',
                                )}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('source')}
                            className={cn(
                                'inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-orange',
                                viewMode === 'source'
                                    ? NEUTRAL_ACTIVE_TAB_CLASS
                                    : NEUTRAL_INACTIVE_TAB_CLASS,
                            )}
                            title="View Source"
                            aria-label="View Source"
                            aria-pressed={viewMode === 'source'}
                        >
                            <Code2
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                {t(
                                    'challenges:playground.previewHtmlLabel',
                                    'HTML',
                                )}
                            </span>
                        </button>
                    </div>

                    {/* Snapshot Badge */}
                    {isSnapshotActive && viewMode === 'preview' && (
                        <div className="flex items-center gap-1 shrink-0">
                            <Badge
                                variant="secondary"
                                data-testid="preview-snapshot-badge"
                                className="h-6 shrink-0 whitespace-nowrap px-2 text-[11px] font-medium bg-brand-success/15 text-brand-success border-brand-success/30"
                            >
                                {afterRunLabel}
                            </Badge>
                            {onResetSnapshot && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
                                    onClick={onResetSnapshot}
                                    title={t(
                                        'challenges:playground.resetPreview',
                                        'Reset Preview',
                                    )}
                                    aria-label={t(
                                        'challenges:playground.resetPreview',
                                        'Reset Preview',
                                    )}
                                >
                                    <RotateCcw
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                    />
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Interactive Pick Locator Toggle or legacy Inspect Active Badge */}
                    {showControls &&
                        viewMode === 'preview' &&
                        (onTogglePickLocator ? (
                            <button
                                type="button"
                                onClick={onTogglePickLocator}
                                aria-pressed={pickLocatorActive}
                                data-testid="preview-pick-locator-btn"
                                className={cn(
                                    'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
                                    pickLocatorActive
                                        ? 'border-brand-orange/50 bg-brand-orange/15 text-[var(--brand-orange-text)]'
                                        : 'border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted',
                                )}
                            >
                                <Crosshair
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    {pickLocatorActive
                                        ? t(
                                              'challenges:sprint.workspace.pickingLocator',
                                              'Picking...',
                                          )
                                        : t(
                                              'challenges:sprint.workspace.pickLocator',
                                              'Pick Locator',
                                          )}
                                </span>
                            </button>
                        ) : (
                            <Badge
                                variant="secondary"
                                data-testid="preview-inspect-badge"
                                className="h-6 shrink-0 whitespace-nowrap px-2 text-[11px] gap-1.5 font-normal bg-primary/10 text-primary border-primary/20 pointer-events-none"
                            >
                                <MousePointerClick
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Inspect Active</span>
                            </Badge>
                        ))}

                    {/* Zoom Controls */}
                    {viewMode === 'preview' && (
                        <div
                            data-testid="preview-zoom-controls"
                            className="flex items-center gap-0.5 shrink-0"
                        >
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 shrink-0"
                                onClick={handleZoomOut}
                                title="Zoom Out"
                                aria-label="Zoom Out"
                            >
                                <Minus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            </Button>
                            <span
                                data-testid="preview-zoom-value"
                                className="text-xs min-w-[2.5rem] text-center tabular-nums text-muted-foreground whitespace-nowrap shrink-0"
                            >
                                {zoom}%
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 shrink-0"
                                onClick={handleZoomIn}
                                title="Zoom In"
                                aria-label="Zoom In"
                            >
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {hasEnvironmentSwitcher &&
                environmentOptions &&
                onEnvironmentChange && (
                    <div
                        data-testid="preview-environment-switcher"
                        className="flex flex-wrap items-center gap-2 border-t border-border/80 bg-background/70 px-3 py-1.5"
                    >
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                            {buildLabel}
                        </span>
                        <div
                            className="inline-flex flex-wrap items-center gap-1"
                            role="group"
                            aria-label={buildLabel}
                        >
                            {environmentOptions.map((option) => {
                                const isActive =
                                    option.id === activeEnvironmentId;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        aria-pressed={isActive}
                                        data-testid={`preview-env-${option.id}`}
                                        onClick={() =>
                                            onEnvironmentChange(option.id)
                                        }
                                        className={cn(
                                            'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
                                            isActive
                                                ? 'border-foreground/30 bg-card font-medium text-foreground'
                                                : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground',
                                        )}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'h-1.5 w-1.5 rounded-full shrink-0',
                                                getEnvironmentDotClass(
                                                    option.tone,
                                                ),
                                            )}
                                        />
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
        </>
    );
}
