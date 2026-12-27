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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ViewMode } from './types';

interface PreviewEnvironmentOption {
    id: string;
    label: string;
    tone?: 'buggy' | 'fixed' | 'neutral';
}

interface PreviewHeaderProps {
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
    environmentOptions?: PreviewEnvironmentOption[];
    activeEnvironmentId?: string;
    onEnvironmentChange?: (environmentId: string) => void;
    pickLocatorActive?: boolean;
    onTogglePickLocator?: () => void;
    onReloadPreview?: () => void;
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
    environmentOptions,
    activeEnvironmentId,
    onEnvironmentChange,
    pickLocatorActive = false,
    onTogglePickLocator,
    onReloadPreview,
}: PreviewHeaderProps) {
    const { t } = useTranslation(['challenges']);
    const previewUrl =
        displayUrl ??
        (files
            ? `testingwithekki.local${currentPath || '/index.html'}`
            : targetElementId
              ? `target-website.com/preview#${targetElementId}`
              : 'target-website.com/preview');
    const hasEnvironmentSwitcher =
        Boolean(environmentOptions && environmentOptions.length > 1 && onEnvironmentChange);

    return (
        <>
        <div
            data-testid="preview-header"
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-muted/50 px-3 py-2 shrink-0"
        >
            {/* Window Controls & URL Bar */}
            <div className="flex min-w-0 flex-[1_1_190px] items-center gap-2">
                <div className="hidden sm:flex gap-1.5 shrink-0 group" aria-hidden="true">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/80 group-hover:bg-red-500 transition-colors" />
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 group-hover:bg-yellow-500 transition-colors" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/80 group-hover:bg-green-500 transition-colors" />
                </div>

                <div className="flex min-w-0 flex-1 items-center bg-background border border-border rounded-md px-2.5 h-8 shadow-sm">
                    <Lock className="h-3 w-3 text-muted-foreground mr-2 shrink-0" aria-hidden="true" />
                    <span
                        className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground"
                        title={previewUrl}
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
                        title={t('challenges:sprint.workspace.reloadPreview', 'Reload Preview')}
                        aria-label={t('challenges:sprint.workspace.reloadPreview', 'Reload Preview')}
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                )}
            </div>

            {/* Preview Controls */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-full">
                {/* Visual/Source Toggle */}
                <div className="flex items-center gap-0.5 bg-background border border-border rounded-md p-0.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => setViewMode('preview')}
                        className={cn(
                            'inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap',
                            viewMode === 'preview'
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                        )}
                        title="Visual Preview"
                        aria-label="Visual Preview"
                        aria-pressed={viewMode === 'preview'}
                    >
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('challenges:playground.previewVisualLabel', 'Preview')}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('source')}
                        className={cn(
                            'inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap',
                            viewMode === 'source'
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                        )}
                        title="View Source"
                        aria-label="View Source"
                        aria-pressed={viewMode === 'source'}
                    >
                        <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t('challenges:playground.previewHtmlLabel', 'HTML')}</span>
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
                            {t('challenges:playground.afterRunBadge', 'After Run')}
                        </Badge>
                        {onResetSnapshot && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
                                onClick={onResetSnapshot}
                                title={t('challenges:playground.resetPreview', 'Reset Preview')}
                                aria-label={t('challenges:playground.resetPreview', 'Reset Preview')}
                            >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            </Button>
                        )}
                    </div>
                )}

                {/* Interactive Pick Locator Toggle or legacy Inspect Active Badge */}
                {showControls && viewMode === 'preview' && (
                    onTogglePickLocator ? (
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
                            <Crosshair className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                                {pickLocatorActive
                                    ? t('challenges:sprint.workspace.pickingLocator', 'Picking...')
                                    : t('challenges:sprint.workspace.pickLocator', 'Pick Locator')}
                            </span>
                        </button>
                    ) : (
                        <Badge
                            variant="secondary"
                            data-testid="preview-inspect-badge"
                            className="h-6 shrink-0 whitespace-nowrap px-2 text-[11px] gap-1.5 font-normal bg-primary/10 text-primary border-primary/20 pointer-events-none"
                        >
                            <MousePointerClick className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Inspect Active</span>
                        </Badge>
                    )
                )}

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
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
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
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                    </div>
                )}
            </div>
        </div>

        {hasEnvironmentSwitcher && environmentOptions && onEnvironmentChange && (
            <div
                data-testid="preview-environment-switcher"
                className="flex flex-wrap items-center gap-2 border-t border-border/80 bg-background/70 px-3 py-1.5"
            >
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {t('challenges:sprint.workspace.environmentLabel', 'Build')}
                </span>
                <div
                    className="inline-flex flex-wrap items-center gap-1"
                    role="group"
                    aria-label={t('challenges:sprint.workspace.environmentLabel', 'Build')}
                >
                    {environmentOptions.map((option) => {
                        const isActive = option.id === activeEnvironmentId;
                        const dotClass =
                            option.tone === 'buggy'
                                ? 'bg-brand-error'
                                : option.tone === 'fixed'
                                  ? 'bg-brand-success'
                                  : 'bg-muted-foreground/60';
                        return (
                            <button
                                key={option.id}
                                type="button"
                                aria-pressed={isActive}
                                data-testid={`preview-env-${option.id}`}
                                onClick={() => onEnvironmentChange(option.id)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange',
                                    isActive
                                        ? 'border-foreground/30 bg-card font-medium text-foreground'
                                        : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground',
                                )}
                            >
                                <span
                                    aria-hidden="true"
                                    className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotClass)}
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
