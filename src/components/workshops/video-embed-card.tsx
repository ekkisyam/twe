import { useState } from 'react';
import { Clock, ExternalLink, Film, Play, Video } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  formatResourceKindLabel,
  formatVideoProviderLabel,
  parseVideoEmbed,
  type WorkshopResourceKind,
} from '@/lib/workshop-classroom';

export interface VideoEmbedCardProps {
  title: string;
  description?: string | null;
  url: string;
  kind: WorkshopResourceKind;
  durationLabel?: string | null;
  sessionLabel?: string | null;
  defaultExpanded?: boolean;
}

function getKindBadgeClass(kind: WorkshopResourceKind): string {
  switch (kind) {
    case 'PRE_CLASS_VIDEO':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200';
    case 'RECORDING':
      return 'border-[var(--brand-orange)]/30 bg-[var(--orange-tint)] text-[var(--brand-orange-text)]';
    case 'BONUS_VIDEO':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
    default:
      return 'border-[var(--soft-border)] bg-[var(--warm-canvas)] text-[var(--graphite)]';
  }
}

export function VideoEmbedCard({
  title,
  description,
  url,
  kind,
  durationLabel,
  sessionLabel,
  defaultExpanded = false,
}: VideoEmbedCardProps) {
  const parsed = parseVideoEmbed(url);
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <article className="overflow-hidden rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)]">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={getKindBadgeClass(kind)}>
              {kind === 'RECORDING' ? (
                <Video className="mr-1 h-3 w-3" aria-hidden="true" />
              ) : (
                <Film className="mr-1 h-3 w-3" aria-hidden="true" />
              )}
              {formatResourceKindLabel(kind)}
            </Badge>
            {sessionLabel && (
              <span className="rounded bg-[var(--warm-canvas)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]">
                {sessionLabel}
              </span>
            )}
            {parsed && (
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted-graphite)]">
                {formatVideoProviderLabel(parsed.provider)}
              </span>
            )}
            {durationLabel && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted-graphite)]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {durationLabel}
              </span>
            )}
          </div>

          <h3 className="text-base font-semibold tracking-[-0.015em] text-[var(--graphite)] sm:text-lg">
            {title}
          </h3>
          {description && (
            <p className="text-sm leading-6 text-[var(--muted-graphite)]">
              {description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {parsed && (
            <Button
              type="button"
              size="sm"
              variant={expanded ? 'outline' : 'default'}
              onClick={() => setExpanded((prev) => !prev)}
              className={
                expanded
                  ? undefined
                  : 'bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618]'
              }
            >
              <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {expanded ? 'Sembunyikan Player' : 'Putar Video'}
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Buka di Tab Baru
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>

      {parsed && expanded && (
        <div className="border-t border-[var(--soft-border)] bg-[#131514]">
          <div className="relative aspect-video w-full">
            <iframe
              src={parsed.embedUrl}
              title={title}
              className="absolute inset-0 h-full w-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      )}
    </article>
  );
}
