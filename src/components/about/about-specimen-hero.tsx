import { useState } from 'react';
import { Code2, ScanSearch } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AboutSpecimenCopy {
  label: string;
  photoAlt: string;
  inspectOn: string;
  inspectOff: string;
  roleLabel: string;
  roleValue: string;
  baseLabel: string;
  baseValue: string;
  focusLabel: string;
  focusValue: string;
  inspector: {
    locator: string;
    roleKey: string;
    roleValue: string;
    domainsKey: string;
    domainsValue: string;
    philosophyKey: string;
    philosophyValue: string;
    statusKey: string;
    statusValue: string;
  };
}

interface AboutSpecimenHeroProps {
  copy: AboutSpecimenCopy;
  className?: string;
}

export function AboutSpecimenHero({ copy, className }: AboutSpecimenHeroProps) {
  const [inspectMode, setInspectMode] = useState(false);

  return (
    <div
      className={cn(
        'relative mx-auto w-full min-w-0 max-w-[460px] lg:ml-auto lg:mr-0',
        className,
      )}
    >
      {/* Offset editorial blush frame matching Rebrand V1 visual rhythm */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1.5 rotate-[1deg] rounded-[1.5rem] border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/60 sm:-inset-3.5 sm:rotate-[1.6deg]"
      />

      <figure className="relative w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-3 shadow-[0_20px_50px_rgba(29,29,27,0.08)] sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--soft-border)] pb-3">
          <span className="min-w-0 flex-1 truncate font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-graphite)]">
            {copy.label}
          </span>
          <button
            type="button"
            aria-pressed={inspectMode}
            data-testid="about-inspect-toggle"
            onClick={() => setInspectMode((prev) => !prev)}
            className={cn(
              'inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper-surface)]',
              inspectMode
                ? 'border-[var(--brand-orange-deep)] bg-[var(--brand-orange-deep)] text-white'
                : 'border-[var(--soft-border)] bg-[var(--warm-canvas)] text-[var(--graphite)] hover:border-[var(--brand-orange)] hover:text-[var(--brand-orange-text)]',
            )}
          >
            {inspectMode ? (
              <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ScanSearch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{inspectMode ? copy.inspectOn : copy.inspectOff}</span>
          </button>
        </div>

        <div className="relative rounded-xl">
          <img
            src="/me.jpg"
            alt={copy.photoAlt}
            width={1200}
            height={1600}
            loading="eager"
            fetchPriority="high"
            className="block aspect-[4/4.2] w-full rounded-xl object-cover object-top"
          />

          {inspectMode && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-lg border-2 border-dashed border-[var(--brand-orange)] bg-[var(--brand-orange)]/8"
            >
              <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded bg-[#171918]/92 px-2 py-1 font-mono text-[10px] text-[#f2f1ec] shadow-sm">
                <span className="text-[var(--brand-orange)]">locator:</span>{' '}
                {copy.inspector.locator}
              </span>
              <span className="absolute -left-1 -top-1 h-2.5 w-2.5 border-l-2 border-t-2 border-[var(--brand-orange)]" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 border-r-2 border-t-2 border-[var(--brand-orange)]" />
              <span className="absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[var(--brand-orange)]" />
              <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[var(--brand-orange)]" />
            </div>
          )}
        </div>

        {inspectMode ? (
          <div
            data-testid="about-inspect-panel"
            className="surface-dark mt-3 min-w-0 overflow-hidden rounded-xl border border-[#393c38] bg-[#171918] p-3.5 font-mono text-[11px] leading-5 text-[#f2f1ec]"
          >
            <dl className="space-y-2 sm:space-y-1.5">
              <div className="flex flex-col gap-0.5 border-b border-[#292c29] pb-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-3">
                <dt className="text-[10px] text-[#a5a69f] sm:text-[11px]">
                  {copy.inspector.roleKey}
                </dt>
                <dd className="text-left text-[#f2f1ec] sm:text-right">
                  {copy.inspector.roleValue}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 border-b border-[#292c29] pb-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-3">
                <dt className="text-[10px] text-[#a5a69f] sm:text-[11px]">
                  {copy.inspector.domainsKey}
                </dt>
                <dd className="text-left text-[#f2f1ec] sm:text-right">
                  {copy.inspector.domainsValue}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 border-b border-[#292c29] pb-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-3">
                <dt className="text-[10px] text-[#a5a69f] sm:text-[11px]">
                  {copy.inspector.philosophyKey}
                </dt>
                <dd className="text-left text-[#e7ba73] sm:text-right">
                  {copy.inspector.philosophyValue}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 pt-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-3">
                <dt className="text-[10px] text-[#a5a69f] sm:text-[11px]">
                  {copy.inspector.statusKey}
                </dt>
                <dd className="text-left text-[#5cc4a8] sm:text-right">
                  {copy.inspector.statusValue}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <figcaption className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]">
                {copy.roleLabel}
              </p>
              <p className="mt-0.5 text-xs font-semibold leading-5 text-[var(--graphite)] sm:text-sm">
                {copy.roleValue}
              </p>
            </div>
            <div className="min-w-0 text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]">
                {copy.baseLabel}
              </p>
              <p className="mt-0.5 text-xs font-semibold leading-5 text-[var(--graphite)] sm:text-sm">
                {copy.baseValue}
              </p>
            </div>
            <div className="col-span-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 border-t border-[var(--soft-border)] pt-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]">
                {copy.focusLabel}
              </span>
              <span className="font-mono text-[10px] text-[var(--brand-orange-text)] sm:text-[11px]">
                {copy.focusValue}
              </span>
            </div>
          </figcaption>
        )}
      </figure>
    </div>
  );
}
