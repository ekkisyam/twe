import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  ShoppingCart,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

type DemoOptionId = 'good' | 'actionOnly' | 'brittle';

const DEMO_OPTIONS: readonly DemoOptionId[] = ['good', 'actionOnly', 'brittle'];

export function HomeInteractiveDemo({ locale }: { locale: string }) {
  const { t } = useTranslation('home');
  const [selectedOption, setSelectedOption] = useState<DemoOptionId>('good');
  const [runState, setRunState] = useState<
    'idle' | 'running' | 'passed' | 'failed'
  >('idle');
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    setRunState('idle');
    setCartOpen(false);
  }, [selectedOption]);

  const handleRun = () => {
    setRunState('running');
    setCartOpen(false);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = prefersReducedMotion ? 0 : 260;

    window.setTimeout(() => {
      if (selectedOption === 'good') {
        setCartOpen(true);
        setRunState('passed');
      } else if (selectedOption === 'actionOnly') {
        setCartOpen(true);
        setRunState('failed');
      } else {
        setCartOpen(false);
        setRunState('failed');
      }
    }, delay);
  };

  const optionCode = t(`interactiveDemo.options.${selectedOption}.code`);
  const optionFeedback = t(
    `interactiveDemo.options.${selectedOption}.feedback`,
  );

  return (
    <div
      className="surface-dark overflow-hidden rounded-[10px] border border-[#393c38] bg-[#171918] text-[#f2f1ec] shadow-[0_18px_45px_rgba(29,29,27,0.18)]"
      data-testid="home-interactive-demo"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#393c38] px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.08em] text-[#a5a69f]">
          <Terminal className="h-3.5 w-3.5 text-[var(--brand-orange-text)]" aria-hidden="true" />
          <span>{t('interactiveDemo.header')}</span>
        </div>
        <button
          type="button"
          onClick={handleRun}
          disabled={runState === 'running'}
          data-testid="home-demo-run"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[var(--brand-orange-deep)] px-3 py-1 font-mono text-[11px] font-semibold text-white transition-colors hover:bg-[#9c3618] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]"
        >
          {runState === 'running' ? (
            <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
          )}
          {runState === 'running'
            ? t('interactiveDemo.running')
            : t('interactiveDemo.runButton')}
        </button>
      </div>

      <div className="grid gap-3 p-3 sm:grid-cols-[0.78fr_1.22fr]">
        <div className="rounded-md border border-[#393c38] bg-[#202321] p-3">
          <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#a5a69f]">
            <span>{t('interactiveDemo.targetLabel')}</span>
            <ShoppingCart className="h-3.5 w-3.5 text-[var(--brand-orange-text)]" aria-hidden="true" />
          </div>
          <div className="rounded-md bg-[#f2f1ec] p-3 text-[#1d1d1b]">
            {cartOpen ? (
              <div className="space-y-2" data-testid="home-demo-cart-view">
                <p className="text-sm font-semibold">
                  {t('interactiveDemo.cartHeading')}
                </p>
                <p className="text-xs text-[#4f514b]">
                  {t('interactiveDemo.cartAdded')}
                </p>
                <span className="inline-flex items-center gap-1 rounded bg-[#23856d]/12 px-2 py-0.5 font-mono text-[10px] font-medium text-[#1b6956]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  /cart
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Mechanical Keyboard</span>
                  <span
                    className={cn(
                      'rounded px-2 py-0.5 text-[10px] font-semibold underline',
                      selectedOption === 'good' && runState === 'running'
                        ? 'bg-[var(--brand-orange)] text-white'
                        : 'bg-[#e6e0d5] text-[#1d1d1b]',
                    )}
                  >
                    {t('interactiveDemo.cartLink')}
                  </span>
                </div>
                <p className="text-[11px] text-[#595b55]">
                  {t('interactiveDemo.cartEmpty')}
                </p>
                <div className="rounded bg-[#1d1d1b] px-2.5 py-1.5 text-center font-mono text-[10px] text-white">
                  {t('interactiveDemo.addToCartButton')}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col rounded-md border border-[#393c38] bg-[#202321] p-3">
          <p className="mb-2 font-mono text-[10px] text-[#a5a69f]">
            {t('interactiveDemo.chooseSnippetLabel')}
          </p>
          <div
            className="mb-3 flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label={t('interactiveDemo.chooseSnippetLabel')}
          >
            {DEMO_OPTIONS.map((optionId) => {
              const isSelected = selectedOption === optionId;
              return (
                <button
                  key={optionId}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedOption(optionId)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)]',
                    isSelected
                      ? 'border-[var(--brand-orange)] bg-[var(--brand-orange)]/15 text-[#f7f4ee]'
                      : 'border-[#393c38] bg-[#171918] text-[#b4b5ae] hover:border-[#60635d] hover:text-white',
                  )}
                >
                  {t(`interactiveDemo.options.${optionId}.label`)}
                </button>
              );
            })}
          </div>

          <pre className="overflow-x-auto rounded-md border border-[#323531] bg-[#141615] p-3 font-mono text-[11px] leading-5 text-[#f2f1ec]">
            <code>{optionCode}</code>
          </pre>

          {(runState === 'passed' || runState === 'failed') && (
            <div
              data-testid="home-demo-result"
              role="status"
              className={cn(
                'mt-3 rounded-md border p-3 text-xs leading-5',
                runState === 'passed'
                  ? 'border-[#5cc4a8]/40 bg-[#5cc4a8]/10 text-[#d8f6ed]'
                  : 'border-[#e07d6d]/40 bg-[#e07d6d]/10 text-[#fbe2de]',
              )}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                {runState === 'passed' ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#5cc4a8]" aria-hidden="true" />
                    <span className="text-[#5cc4a8]">
                      {t('interactiveDemo.passedTitle')}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5 text-[#f19485]" aria-hidden="true" />
                    <span className="text-[#f19485]">
                      {t('interactiveDemo.failedTitle')}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-[#f2f1ec]/90">
                {optionFeedback}
              </p>
              {runState === 'passed' && (
                <Link
                  to="/$locale/practice/$slug"
                  params={{ locale, slug: 'pw-first-test' }}
                  data-testid="home-demo-challenge-cta"
                  className="mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[#5cc4a8] px-3 py-1.5 text-[11px] font-semibold text-[#111917] transition-colors hover:bg-[#72d0b6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {t('interactiveDemo.tryRealChallengeCta')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
