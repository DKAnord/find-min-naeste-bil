import { useEffect, useRef } from 'react';
import { RotateCcw, Scale, SlidersHorizontal, X } from 'lucide-react';
import '../../styles/showroom.css';
import type { SearchState } from '../../types/criteria';
import { CriteriaBuilder } from './CriteriaBuilder';

export interface MobileCriteriaDrawerProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  searchState: SearchState;
  onChange: (nextState: SearchState) => void;
  onReset?: () => void;
  matchedCount: number;
  showCompromises?: boolean;
  onToggleCompromises?: (enabled: boolean) => void;
  /** Optional compare trigger displayed on the mobile floating bar when >= 1 car is pinned */
  compareCount?: number;
  onOpenCompare?: () => void;
  /** Hide floating trigger bar if parent renders its own bottom bar */
  hideFloatingBar?: boolean;
}

export function MobileCriteriaDrawer({
  isOpen,
  onOpen,
  onClose,
  searchState,
  onChange,
  onReset,
  matchedCount,
  showCompromises = true,
  onToggleCompromises,
  compareCount = 0,
  onOpenCompare,
  hideFloatingBar = false,
}: MobileCriteriaDrawerProps) {
  const activeCount = searchState.criteria.length;
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Escape key, initial focus & scroll lock while drawer is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      onChange({ ...searchState, criteria: [] });
    }
  };

  return (
    <div className="lg:hidden">
      {/* V2 Obsidian Floating Bottom CTA Bar */}
      {!hideFloatingBar && !isOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-3 pt-2 pb-safe">
          <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2 rounded-full border border-white/15 bg-[#0B0F14]/95 p-1.5 shadow-[0_12px_32px_rgba(11,15,20,0.34)] backdrop-blur-md">
            <button
              type="button"
              onClick={onOpen}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#FF5A1F] px-4 text-sm font-bold text-white transition-colors duration-150 hover:bg-[#EA580C] active:bg-[#C2410C]"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={2.2} />
              <span>
                {activeCount > 0 ? `Tilpas krav (${activeCount})` : 'Vælg dine krav'}
              </span>
              <span className="tabular-nums rounded-full bg-black/22 px-2 py-0.5 text-xs font-semibold text-white">
                {matchedCount} {matchedCount === 1 ? 'bil' : 'biler'}
              </span>
            </button>

            {compareCount > 0 && onOpenCompare && (
              <button
                type="button"
                onClick={onOpenCompare}
                aria-label={`Sammenlign ${compareCount} valgte biler`}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[#10B981]/50 bg-[#10B981]/18 px-3.5 text-xs font-bold text-[#A7F3D0] transition-colors active:bg-[#10B981]/30"
              >
                <Scale className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
                <span className="tabular-nums">{compareCount}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Slide-up modal sheet */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tilpas dine bilkrav"
          className="fixed inset-0 z-50 flex items-end justify-center"
        >
          {/* Dim scrim */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Luk krav-panel"
            onClick={onClose}
            className="showroom-drawer-backdrop fixed inset-0 bg-[#0B0F14]/55"
          />

          {/* Sheet panel */}
          <div className="showroom-drawer-sheet relative z-10 flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[22px] bg-[#F3F5F8] shadow-[var(--shadow-drawer)]">
            {/* Grabber + sticky sheet header */}
            <div className="shrink-0 border-b border-slate-200 bg-white px-4 pb-3 pt-2.5">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-[-0.02em] text-ink">
                    Tilpas dine krav
                  </h2>
                  {activeCount > 0 && (
                    <span className="tabular-nums rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-xs font-semibold text-[#0F766E]">
                      {activeCount} valgt
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {activeCount > 0 && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#54645D] hover:bg-slate-100 hover:text-ink"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Nulstil</span>
                    </button>
                  )}
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={onClose}
                    aria-label="Luk krav-panel"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-ink"
                  >
                    <X className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable criteria body (hideResetButton avoids duplicate Nulstil) */}
            <div className="flex-1 overflow-y-auto px-4 py-4 showroom-scrollbar">
              <CriteriaBuilder
                searchState={searchState}
                onChange={onChange}
                onReset={handleReset}
                matchedCount={matchedCount}
                showPresets={true}
                hideResetButton={true}
                showCompromises={showCompromises}
                onToggleCompromises={onToggleCompromises}
              />
            </div>

            {/* Sticky bottom CTA footer */}
            <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[13px] bg-[#0B0F14] px-5 text-sm font-bold text-white transition-colors hover:bg-[#1E293B] active:bg-black"
              >
                {matchedCount > 0 ? (
                  <span className="tabular-nums">
                    Vis {matchedCount} matchende {matchedCount === 1 ? 'bil' : 'biler'}
                  </span>
                ) : (
                  <span>Se resultat (0 biler matcher alle krav)</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
