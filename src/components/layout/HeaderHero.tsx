import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Scale,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import '../../styles/showroom.css';
import { getAppTitle } from '../../config/appConfig';
import type { MarketMode } from '../../types/criteria';
import { BurnoutLogo } from '../visuals/BurnoutLogo';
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
  { id: 'new', labelDa: 'Ny bil', shortLabelDa: 'Ny bil' },
  { id: 'used', labelDa: 'Let brugt (1–3 år)', shortLabelDa: 'Brugt 1–3 år' },
  { id: 'both', labelDa: 'Begge', shortLabelDa: 'Begge' },
];

const DEFAULT_SUBTITLE_DA =
  'Afdækkende bilsøgning — ikke bare et filter. Vælg dine ønsker og se også billigere biler med f.eks. 4 af 5 opfyldte krav.';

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
      {/* Awwwards V2 Carbon/Obsidian Showroom Hero */}
      <header className="relative">
        <HeroBackdrop
          variant="showroom"
          theme="obsidian"
          className="border-b border-white/10 pt-safe"
        >
          <div className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6 sm:py-6 lg:py-7">
            {/* Compact single-line top status + mobile share action */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div
                className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-sm"
                aria-live="polite"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.75)]" />
                <span className="truncate tabular-nums">
                  {totalCatalogCount} danske biler
                  <span className="hidden text-slate-400 sm:inline"> · </span>
                  <span className="hidden text-slate-300 sm:inline">
                    Afdækkende søgning i DKK
                  </span>
                </span>
              </div>

              {/* Compact share action on mobile so it doesn't eat a full row below */}
              <button
                type="button"
                onClick={handleShare}
                aria-label="Del søgning"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-[#FF5A1F]/50 bg-[#FF5A1F]/18 px-3 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#FF5A1F]/30 sm:hidden"
              >
                {copiedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={2.25} />
                    <span className="text-[#A7F3D0]">Kopieret!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-[#FF854F]" strokeWidth={2} />
                    <span>Del</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              {/* Brand BurnoutLogo + expressive display title + concise subtitle */}
              <div className="max-w-2xl">
                <div className="group flex items-center gap-3 sm:gap-3.5">
                  <span className="inline-flex shrink-0 sm:hidden">
                    <BurnoutLogo variant="mark" size="md" animated />
                  </span>
                  <span className="hidden shrink-0 sm:inline-flex">
                    <BurnoutLogo variant="mark" size="lg" animated />
                  </span>
                  <h1 className="text-[1.45rem] font-bold leading-[1.12] tracking-[-0.03em] text-white sm:text-[2rem] lg:text-[2.125rem]">
                    {resolvedTitle}
                  </h1>
                </div>

                <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-slate-300 sm:mt-2.5 sm:text-[15px]">
                  {subtitle}
                </p>
              </div>

              {/* Right controls: Dark-glass Market Mode segmented control & Del søgning */}
              <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center lg:justify-end">
                <div
                  role="group"
                  aria-label="Vælg ny bil, let brugt eller begge"
                  className="inline-flex rounded-[12px] border border-white/15 bg-white/[0.07] p-1 backdrop-blur-md"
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
                            ? 'bg-white text-[#0B0F14] shadow-sm'
                            : 'bg-transparent text-slate-200 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        <span className="sm:hidden">{mode.shortLabelDa}</span>
                        <span className="hidden sm:inline">{mode.labelDa}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  className="hidden min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-[12px] border border-[#FF5A1F]/55 bg-[#FF5A1F]/18 px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:border-[#FF5A1F] hover:bg-[#FF5A1F]/30 sm:inline-flex"
                >
                  {copiedToast ? (
                    <>
                      <Check className="h-4 w-4 text-[#34D399]" strokeWidth={2.25} />
                      <span className="text-[#A7F3D0]">Link kopieret!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4 text-[#FF854F]" strokeWidth={1.9} />
                      <span>Del søgning</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </HeroBackdrop>

        {/* Sentinel observed to enrich the sticky sub-header on scroll */}
        <div
          ref={heroSentinelRef}
          className="pointer-events-none h-px w-full"
          aria-hidden="true"
        />
      </header>

      {/* Obsidian Frosted-Glass Sticky Compact Sub-Header */}
      <div className="sticky top-0 z-30 border-b border-white/10 text-white showroom-glass">
        <div className="mx-auto flex min-h-[52px] max-w-[1320px] items-center justify-between gap-2 px-4 py-2 sm:px-6">
          {/* Left: Compact BurnoutLogo on scroll + Criteria status + Live Match Count */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            {isScrolledPastHero && (
              <div className="hidden items-center gap-2 border-r border-white/15 pr-3 md:flex">
                <BurnoutLogo variant="badge" size="sm" animated={false} />
                <span className="truncate text-sm font-bold tracking-[-0.02em] text-white">
                  {resolvedTitle}
                </span>
              </div>
            )}

            {/* Mobile: real clickable button (min-h 36px) to open criteria drawer */}
            {onOpenMobileCriteria && (
              <button
                type="button"
                onClick={onOpenMobileCriteria}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 text-xs font-semibold text-white transition-colors duration-150 hover:bg-white/[0.15] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF854F]" strokeWidth={2} />
                <span className="tabular-nums">
                  {activeCriteriaCount > 0 ? `${activeCriteriaCount} krav` : 'Vælg krav'}
                </span>
              </button>
            )}

            {/* Desktop: crisp frameless metadata (no false button affordance) */}
            <div className="hidden items-center gap-2 text-xs text-slate-300 lg:flex">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />
              <span className="tabular-nums font-medium text-slate-200">
                {activeCriteriaCount > 0
                  ? `${activeCriteriaCount} valgte krav`
                  : 'Ingen krav valgt'}
              </span>
              {mustHaveCount > 0 && (
                <span className="text-slate-400">({mustHaveCount} skal have)</span>
              )}
              <span className="text-white/20" aria-hidden="true">
                |
              </span>
            </div>

            <span className="tabular-nums truncate text-xs font-medium text-slate-300 sm:text-[13px]">
              <strong className="font-bold text-white">{matchedCount}</strong>{' '}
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
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors duration-150 ${
                showFavoritesOnly
                  ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                  : 'border-white/15 bg-white/[0.07] text-slate-200 hover:bg-white/[0.14] hover:text-white'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  showFavoritesOnly
                    ? 'fill-current text-white'
                    : favoritesCount > 0
                      ? 'fill-[#FF5A1F]/40 text-[#FF854F]'
                      : 'text-slate-300'
                }`}
                strokeWidth={1.9}
              />
              <span className="hidden sm:inline">Favoritter</span>
              {favoritesCount > 0 && (
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                    showFavoritesOnly
                      ? 'bg-white/20 text-white'
                      : 'bg-white/15 text-white'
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
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors duration-150 ${
                compareCount > 0
                  ? 'border-[#10B981]/55 bg-[#10B981]/18 text-[#A7F3D0] hover:bg-[#10B981]/28'
                  : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-slate-400'
              }`}
            >
              <Scale className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span className="hidden sm:inline">Sammenlign</span>
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  compareCount > 0
                    ? 'bg-[#10B981] text-[#052E24]'
                    : 'bg-white/10 text-slate-400'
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
                className="hidden min-h-[36px] items-center gap-1.5 rounded-full border border-[#FF5A1F]/45 bg-[#FF5A1F]/15 px-3 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#FF5A1F]/28 sm:inline-flex"
              >
                {copiedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={2.25} />
                    <span className="text-[#A7F3D0]">Kopieret!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-[#FF854F]" strokeWidth={1.9} />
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
          className="showroom-toast pointer-events-none fixed right-4 top-16 z-50 flex items-center gap-2 rounded-full border border-[#10B981]/45 bg-[#0B0F14] px-4 py-2 text-xs font-semibold text-white shadow-[0_12px_30px_rgba(11,15,20,0.38)] sm:right-6"
        >
          <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
          <span>Link kopieret! Klar til at dele</span>
        </div>
      )}
    </>
  );
}
