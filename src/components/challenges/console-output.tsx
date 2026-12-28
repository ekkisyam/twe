/**
 * ConsoleOutput - Component to display console logs from user code execution
 *
 * Features:
 * - Color-coded log types (log, warn, error)
 * - Clear button
 * - Auto-scroll to bottom
 * - Empty state
 */

import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Trash2, Terminal } from 'lucide-react';

export interface LogEntry {
  id?: string;
  type: 'log' | 'warn' | 'error';
  message: string;
  timestamp?: number;
}

export interface ConsoleOutputProps {
  logs: LogEntry[];
  onClear?: () => void;
  compact?: boolean;
  className?: string;
}

const LOG_STYLES: Record<LogEntry['type'], string> = {
  log: 'text-foreground',
  warn: 'text-brand-warning',
  error: 'text-brand-error',
};

const LOG_PREFIXES: Record<LogEntry['type'], string> = {
  log: '›',
  warn: '⚠',
  error: '✕',
};

export function ConsoleOutput({
  logs,
  onClear,
  compact = false,
  className,
}: ConsoleOutputProps) {
  const { t } = useTranslation(['challenges']);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  if (logs.length === 0) {
    return (
      <div
        className={cn(
          'flex h-full flex-col items-center justify-center text-center',
          compact ? 'min-h-[88px] p-3' : 'min-h-[120px] p-4',
          className,
        )}
      >
        <div
          className={cn(
            'rounded-full bg-muted/50',
            compact ? 'mb-2 p-2' : 'mb-3 p-3',
          )}
        >
          <Terminal
            className={cn(
              'text-muted-foreground',
              compact ? 'h-4 w-4' : 'h-5 w-5',
            )}
            aria-hidden="true"
          />
        </div>
        <p
          className={cn(
            'font-medium text-muted-foreground',
            compact ? 'font-mono text-xs' : 'text-sm',
          )}
        >
          {t('challenges:console.emptyTitle', 'Console output will appear here')}
        </p>
        <p
          className={cn(
            'mt-1 text-muted-foreground/70',
            compact ? 'font-mono text-[11px]' : 'text-xs',
          )}
        >
          {t(
            'challenges:console.emptyHint',
            'Use console.log() to debug your code',
          )}
        </p>
      </div>
    );
  }

  return (
    <div className={cn('flex h-full flex-col', className)}>
      {/* Header */}
      <div
        className={cn(
          'flex shrink-0 items-center justify-between border-b border-border bg-muted/30',
          compact ? 'px-3 py-1.5' : 'px-3 py-2',
        )}
      >
        <span
          className={cn(
            'font-medium tabular-nums text-muted-foreground',
            compact ? 'font-mono text-[10px]' : 'text-xs',
          )}
        >
          {t('challenges:console.entryCount', {
            count: logs.length,
            defaultValue:
              logs.length === 1 ? '{{count}} entry' : '{{count}} entries',
          })}
        </span>
        {onClear && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className={cn(
              'h-6 px-2 text-muted-foreground hover:text-foreground',
              compact ? 'font-mono text-[10px]' : 'text-xs',
            )}
          >
            <Trash2 className="mr-1 h-3 w-3" aria-hidden="true" />
            {t('challenges:console.clear', 'Clear')}
          </Button>
        )}
      </div>

      {/* Logs */}
      <div
        ref={containerRef}
        className={cn(
          'flex-1 overflow-auto font-mono',
          compact ? 'space-y-0.5 p-2.5 text-[11px] leading-5' : 'space-y-1 p-3 text-sm',
        )}
      >
        {logs.map((log, index) => (
          <div
            key={log.id || `log-${index}`}
            className={cn(
              'flex items-start gap-2 py-0.5',
              LOG_STYLES[log.type],
            )}
          >
            <span className="shrink-0 select-none opacity-60" aria-hidden="true">
              {LOG_PREFIXES[log.type]}
            </span>
            <span className="break-all whitespace-pre-wrap">{log.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ConsoleOutput;
