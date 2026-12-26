import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import * as React from 'react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface CodeBlockProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
  className?: string;
}

const LANGUAGE_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  typescript: 'TypeScript',
  js: 'JavaScript',
  javascript: 'JavaScript',
  bash: 'Terminal (bash)',
  sh: 'Terminal (bash)',
  shell: 'Terminal',
  zsh: 'Terminal (zsh)',
  powershell: 'PowerShell (Windows)',
  ps1: 'PowerShell (Windows)',
  yaml: 'YAML (GitHub Actions)',
  yml: 'YAML (GitHub Actions)',
  env: '.env',
  json: 'JSON',
  markdown: 'Markdown',
  md: 'Markdown',
  text: 'Struktur / Alur',
  txt: 'Teks',
};

function getLanguageLabel(className?: string): string | null {
  if (!className) return null;
  const match = /language-([\w-]+)/.exec(className);
  const raw = match?.[1]?.toLowerCase();
  if (!raw) return null;
  // eslint-disable-next-line security/detect-object-injection -- safe lookup on static map
  return LANGUAGE_LABELS[raw] ?? raw.toUpperCase();
}

export function CodeBlock({ children, className, ...props }: CodeBlockProps) {
  const [isCopied, setIsCopied] = useState(false);
  const languageLabel = getLanguageLabel(className);

  // Extract text content safely
  const getTextContent = (node: React.ReactNode): string => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(getTextContent).join('');
    if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
      return getTextContent(node.props.children);
    }
    return '';
  };

  const copyToClipboard = async () => {
    const text = getTextContent(children);
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      toast.success('Kode disalin ke clipboard');
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error('Gagal menyalin kode');
    }
  };

  return (
    <div className="relative group rounded-lg bg-muted border border-border my-4 overflow-hidden">
      <div className="flex justify-between items-center px-4 py-2 bg-muted/50 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5" aria-hidden="true">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/25"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/25"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/25"></div>
          </div>
          {languageLabel && (
            <span className="font-mono text-[11px] font-medium tracking-wide text-muted-foreground">
              {languageLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            void copyToClipboard();
          }}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium hover:bg-background/70 text-muted-foreground hover:text-foreground transition-colors"
          title="Salin kode"
        >
          {isCopied ? (
            <>
              <Check className="reveal-pop w-3.5 h-3.5 text-green-600" />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Salin</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4">
        <code
          className={cn('text-sm font-mono block whitespace-pre leading-6', className)}
          {...props}
        >
          {children}
        </code>
      </div>
    </div>
  );
}
