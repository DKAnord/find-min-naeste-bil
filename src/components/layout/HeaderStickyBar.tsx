import {
  Check,
  Heart,
  Scale,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { BurnoutLogo } from '../visuals/BurnoutLogo';

export interface HeaderStickyBarProps {
  isScrolledPastHero: boolean;
  resolvedTitle: string;
  activeCriteriaCount: number;
  mustHaveCount: number;
  matchedCount: number;
  favoritesCount: number;
  showFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  compareCount: number;
  onOpenCompare: () => void;
  copiedToast: boolean;
  onShare: () => void;
  onOpenMobileCriteria?: () => void;
}

export function HeaderStickyBar({
  isScrolledPastHero,
  resolvedTitle,
  activeCriteriaCount,
  mustHaveCount,
  matchedCount,
  favoritesCount,
  showFavoritesOnly,
  onToggleFavoritesOnly,
  compareCount,
  onOpenCompare,
  copiedToast,
  onShare,
  onOpenMobileCriteria,
}: HeaderStickyBarProps) {
  return (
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
              onClick={onShare}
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
  );
}

export function ShareCopiedToast() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="showroom-toast pointer-events-none fixed right-4 top-16 z-50 flex items-center gap-2 rounded-full border border-[#10B981]/45 bg-[#0B0F14] px-4 py-2 text-xs font-semibold text-white shadow-[0_12px_30px_rgba(11,15,20,0.38)] sm:right-6"
    >
      <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
      <span>Link kopieret! Klar til at dele</span>
    </div>
  );
}
