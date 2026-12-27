import { cn } from '@/lib/utils';

interface SprintDiffViewerProps {
  path: string;
  content: string;
  className?: string;
}

export function SprintDiffViewer({
  path,
  content,
  className,
}: SprintDiffViewerProps) {
  const isDiff = path.endsWith('.diff');
  const lines = content.split(/\r?\n/);

  return (
    <div
      data-testid={isDiff ? 'sprint-diff-viewer' : 'sprint-log-viewer'}
      className={cn(
        'h-full w-full overflow-auto bg-[#141615] font-mono text-[12px] leading-6 text-[#e4e3dc]',
        className,
      )}
    >
      <div className="min-w-max py-2">
        {lines.map((line, index) => {
          const lineNumber = index + 1;
          let rowClass = '';
          let gutterClass = 'text-[#6e716a]';

          if (isDiff) {
            if (line.startsWith('+') && !line.startsWith('+++')) {
              rowClass = 'bg-[#1a3329]/70 text-[#8ee6bf]';
              gutterClass = 'text-[#4ade80]/70';
            } else if (line.startsWith('-') && !line.startsWith('---')) {
              rowClass = 'bg-[#3b1d1d]/70 text-[#f9a8a2]';
              gutterClass = 'text-[#f87171]/70';
            } else if (line.startsWith('@@')) {
              rowClass = 'bg-[#1e2631]/70 text-[#93c5fd]';
              gutterClass = 'text-[#60a5fa]/70';
            } else if (
              line.startsWith('diff ') ||
              line.startsWith('index ') ||
              line.startsWith('--- ') ||
              line.startsWith('+++ ')
            ) {
              rowClass = 'text-[#a5a69f] font-medium';
            }
          } else {
            if (
              line.includes('Error:') ||
              line.includes('strict mode violation') ||
              line.includes('FAIL') ||
              line.includes('failed')
            ) {
              rowClass = 'bg-[#3b1d1d]/45 text-[#fca5a5]';
            } else if (
              line.includes('FLAKE') ||
              line.includes('Failure rate') ||
              line.includes('Root cause')
            ) {
              rowClass = 'text-[#fcd34d]';
            } else if (
              line.startsWith('Run #') ||
              line.startsWith('Expected API') ||
              line.startsWith('QA Release')
            ) {
              rowClass = 'text-[#93c5fd]';
            }
          }

          return (
            <div
              key={`${path}-${lineNumber}`}
              className={cn('flex px-3 hover:bg-white/[0.03]', rowClass)}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'mr-4 w-8 shrink-0 select-none text-right text-[11px] tabular-nums',
                  gutterClass,
                )}
              >
                {lineNumber}
              </span>
              <span className="whitespace-pre">{line || ' '}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
