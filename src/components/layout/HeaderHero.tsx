import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Scale,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import '../../styles/showroom.css';
import { getAppTitle } from '../../config/appConfig';
import type { MarketMode } from '../../types/criteria';
import { HeroBackdrop } from '../visuals/HeroBackdrop';

export interface HeaderHeroProps {
  /** Active market filter: 'new' | 'used' | 'both' */
  marketMode: MarketMode;
  onMarketModeChange: (mode: MarketMode) => void;
  /** Total trims in the curated Danish catalog */
  totalCatalogCount: number;
  /** Number of cars matching current search & must-haves */
  matchedCount: number;
  /** Number of currently active criteria */
  activeCriteriaCount: number;
  /** Optional count of locked "Skal have" criteria */
  mustHaveCount?: number;
  /** Favorites state */
  favoritesCount: number;
  showFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  /** Compare tray state */
  compareCount: number;
  onOpenCompare: () => void;
  /** Optional share URL resolver (defaults to current window.location.href) */
  getShareUrl?: () => string;
  /** Optional title override (defaults to getAppTitle() -> "Find Ronni's næste bil") */
  title?: string;
  /** Optional editorial subtitle override */
  subtitle?: string;
  /** Mobile trigger for opening the criteria drawer from the sticky bar */
  onOpenMobileCriteria?: () => void;
}

const MARKET_MODES: { id: MarketMode; labelDa: string; shortLabelDa: string }[] = [
  { id: 'new', labelDa: 'Ny bil', shortLabelDa: 'Ny' },
  { id: 'used', labelDa: 'Let brugt (1–3 år)', shortLabelDa: 'Brugt 1–3 år' },
  { id: 'both', labelDa: 'Begge', shortLabelDa: 'Begge' },
];

const DEFAULT_SUBTITLE_DA =
  'En afdækkende søgning — ikke bare et filter. Vælg dine ønsker og se også biler der opfylder 4 af 5 krav, men er titusindvis af kroner billigere.';

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}

export function HeaderHero({
  marketMode,
  onMarketModeChange,
  totalCatalogCount,
  matchedCount,
  activeCriteriaCount,
  mustHaveCount = 0,
  favoritesCount,
  showFavoritesOnly,
  onToggleFavoritesOnly,
  compareCount,
  onOpenCompare,
  getShareUrl,
  title,
  subtitle = DEFAULT_SUBTITLE_DA,
  onOpenMobileCriteria,
}: HeaderHeroProps) {
  const [resolvedTitle, setResolvedTitle] = useState<string>(() => title ?? getAppTitle());
  const [copiedToast, setCopiedToast] = useState(false);
  const [isScrolledPastHero, setIsScrolledPastHero] = useState(false);
  const heroSentinelRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const nextTitle = title ?? getAppTitle();
    setResolvedTitle(nextTitle);
    if (typeof document !== 'undefined') {
      document.title = nextTitle;
    }
  }, [title]);

  useEffect(() => {
    const sentinel = heroSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsScrolledPastHero(!entry.isIntersecting);
        }
      },
      { threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleShare = async () => {
    const url =
      getShareUrl?.() ??
      (typeof window !== 'undefined' ? window.location.href : '');
    if (!url) return;

    await copyTextToClipboard(url);
    setCopiedToast(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setCopiedToast(false);
    }, 2400);
  };

  return (
    <>
      {/* Scandinavian Automotive Showroom Hero */}
      <header className="relative">
        <HeroBackdrop variant="showroom" className="border-b border-border-subtle pt-safe">
          <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              {/* Brand identity & editorial subtitle */}
              <div className="max-w-2xl">
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-spruce-200/80 bg-spruce-50/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em] text-spruce-800">
                    <Sparkles className="h-3 w-3 text-spruce-700" strokeWidth={2} />
                    <span>Afdækkende dansk bilsøgning</span>
                  </span>

                  <span
                    className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface/90 px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
                    aria-live="polite"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-spruce-600" />
                    <span>{totalCatalogCount} danske bilvarianter</span>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src="/favicon.svg"
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-[11px] border border-border-subtle/70 shadow-xs sm:h-10 sm:w-10"
                  />
                  <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[1.875rem]">
                    {resolvedTitle}
                  </h1>
                </div>

                <p className="mt-2.5 max-w-[62ch] text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                  {subtitle}
                </p>
              </div>

              {/* Market Mode segmented control & Del søgning */}
              <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
                <div
                  role="group"
                  aria-label="Vælg ny bil, let brugt eller begge"
                  className="inline-flex rounded-[12px] border border-border-strong/80 bg-surface/95 p-1 shadow-2xs"
                >
                  {MARKET_MODES.map((mode) => {
                    const active = marketMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onMarketModeChange(mode.id)}
                        className={`min-h-[38px] flex-1 whitespace-nowrap rounded-[9px] px-3 text-xs font-semibold transition-colors duration-150 sm:flex-initial sm:px-3.5 sm:text-[13px] ${
                          active
                            ? 'bg-spruce-700 text-white shadow-xs'
                            : 'bg-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                        }`}
                      >
                        <span className="sm:hidden">{mode.shortLabelDa}</span>
                        <span className="hidden sm:inline">{mode.labelDa}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative flex items-center">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] border border-border-strong/80 bg-surface/95 px-4 text-[13px] font-semibold text-ink shadow-2xs transition-colors hover:border-spruce-600/60 hover:bg-spruce-50/60 hover:text-spruce-800 sm:w-auto"
                  >
                    {copiedToast ? (
                      <>
                        <Check className="h-4 w-4 text-met-ink" strokeWidth={2.25} />
                        <span className="text-met-ink">Link kopieret!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4 text-spruce-700" strokeWidth={1.85} />
                        <span>Del søgning</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </HeroBackdrop>

        {/* Sentinel observed to compact/enrich the sticky sub-header on scroll */}
        <div ref={heroSentinelRef} className="pointer-events-none h-px w-full" aria-hidden="true" />
      </header>

      {/* Sticky Compact Sub-Header */}
      <div className="sticky top-0 z-30 border-b border-border-subtle showroom-glass">
        <div className="mx-auto flex min-h-[52px] max-w-[1320px] items-center justify-between gap-2 px-4 py-2 sm:px-6">
          {/* Left: Compact brand on scroll + active criteria & match count */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {isScrolledPastHero && (
              <div className="hidden items-center gap-2 border-r border-border-subtle pr-3 md:flex">
                <img
                  src="/favicon.svg"
                  alt=""
                  className="h-6 w-6 shrink-0 rounded-md"
                />
                <span className="truncate text-sm font-semibold tracking-[-0.015em] text-ink">
                  {resolvedTitle}
                </span>
              </div>
            )}

            {/* Criteria count badge (clickable on mobile to open drawer) */}
            {onOpenMobileCriteria ? (
              <button
                type="button"
                onClick={onOpenMobileCriteria}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink lg:pointer-events-none"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-spruce-700" strokeWidth={1.85} />
                <span className="tabular-nums">
                  {activeCriteriaCount > 0
                    ? `${activeCriteriaCount} krav`
                    : 'Alle biler'}
                </span>
                {mustHaveCount > 0 && (
                  <span className="hidden text-ink-muted sm:inline">
                    ({mustHaveCount} skal have)
                  </span>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary">
                <SlidersHorizontal className="h-3.5 w-3.5 text-spruce-700" strokeWidth={1.85} />
                <span className="tabular-nums">
                  {activeCriteriaCount > 0 ? `${activeCriteriaCount} krav valgt` : 'Ingen krav valgt'}
                </span>
                {mustHaveCount > 0 && (
                  <span className="hidden text-ink-muted sm:inline">
                    · {mustHaveCount} skal have
                  </span>
                )}
              </span>
            )}

            <span className="tabular-nums truncate text-xs font-medium text-ink-secondary sm:text-[13px]">
              <strong className="font-semibold text-ink">{matchedCount}</strong>{' '}
              <span>{matchedCount === 1 ? 'bil matcher' : 'biler matcher'}</span>
            </span>
          </div>

          {/* Right: Favorites filter, Compare trigger, and compact Share on scroll */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Favorites toggle */}
            <button
              type="button"
              onClick={onToggleFavoritesOnly}
              aria-pressed={showFavoritesOnly}
              title={showFavoritesOnly ? 'Vis alle biler igen' : 'Vis kun gemte favoritter'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                showFavoritesOnly
                  ? 'border-spruce-700 bg-spruce-700 text-white'
                  : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  showFavoritesOnly
                    ? 'fill-current text-white'
                    : favoritesCount > 0
                      ? 'fill-spruce-700/20 text-spruce-700'
                      : 'text-ink-muted'
                }`}
                strokeWidth={1.9}
              />
              <span className="hidden sm:inline">Favoritter</span>
              {favoritesCount > 0 && (
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                    showFavoritesOnly
                      ? 'bg-white/20 text-white'
                      : 'bg-surface-subtle text-ink'
                  }`}
                >
                  {favoritesCount}
                </span>
              )}
            </button>

            {/* Compare tray trigger */}
            <button
              type="button"
              onClick={onOpenCompare}
              disabled={compareCount === 0}
              title={
                compareCount === 0
                  ? 'Vælg 2–3 biler for at sammenligne side om side'
                  : `Sammenlign ${compareCount} valgte biler`
              }
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                compareCount > 0
                  ? 'border-spruce-700 bg-spruce-50 text-spruce-800 hover:bg-spruce-100'
                  : 'cursor-not-allowed border-border-subtle bg-surface-subtle/60 text-ink-muted'
              }`}
            >
              <Scale className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span className="hidden sm:inline">Sammenlign</span>
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  compareCount > 0
                    ? 'bg-spruce-700 text-white'
                    : 'bg-surface text-ink-muted'
                }`}
              >
                {compareCount}
              </span>
            </button>

            {/* Compact share button appears once hero scrolls out of view */}
            {isScrolledPastHero && (
              <button
                type="button"
                onClick={handleShare}
                aria-label="Del søgning"
                title="Kopiér delbart link til denne søgning"
                className="hidden min-h-[36px] items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:border-border-strong hover:text-ink sm:inline-flex"
              >
                {copiedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-met-ink" strokeWidth={2.25} />
                    <span className="text-met-ink">Kopieret!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-spruce-700" strokeWidth={1.85} />
                    <span>Del</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Floating toast notification for share feedback */}
      {copiedToast && (
        <div
          role="status"
          aria-live="polite"
          className="showroom-toast pointer-events-none fixed right-4 top-16 z-50 flex items-center gap-2 rounded-full border border-spruce-200 bg-spruce-800 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(10,37,32,0.22)] sm:right-6"
        >
          <Check className="h-3.5 w-3.5 text-spruce-200" strokeWidth={2.5} />
          <span>Link kopieret! Klar til at dele</span>
        </div>
      )}
    </>
  );
}
