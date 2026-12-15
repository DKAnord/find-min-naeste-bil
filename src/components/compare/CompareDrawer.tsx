import { ArrowRight, Scale, Trash2, X } from 'lucide-react';
import type { MatchResult } from '../../types/criteria';
import { formatDkk } from '../../utils/deepLinks';

export interface CompareDrawerProps {
  items: MatchResult[];
  maxItems?: number;
  onRemove: (carId: string) => void;
  onClear: () => void;
  onOpenModal: () => void;
}

/**
 * Floating Carbon/Obsidian bottom comparison tray shown when 1–3 cars are pinned.
 */
export function CompareDrawer({
  items,
  maxItems = 3,
  onRemove,
  onClear,
  onOpenModal,
}: CompareDrawerProps) {
  if (items.length === 0) {
    return null;
  }

  const canCompare = items.length >= 2;

  return (
    <div
      role="region"
      aria-label="Sammenlign valgte biler"
      className="fixed inset-x-0 bottom-[74px] z-30 px-3 sm:px-6 lg:bottom-4 pointer-events-none"
    >
      <div className="mx-auto max-w-4xl pointer-events-auto rounded-[18px] border border-white/15 bg-[#0B0F14]/95 backdrop-blur-md text-white shadow-[0_18px_46px_rgba(11,15,20,0.34)] px-3.5 py-3 sm:px-5 sm:py-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Pinned car chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0">
            <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]">
              <Scale className="h-4 w-4" strokeWidth={1.9} />
            </div>

            <div className="flex items-center gap-2">
              {items.map((match) => (
                <div
                  key={match.car.id}
                  className="flex items-center gap-2 rounded-[11px] border border-white/12 bg-white/[0.07] px-2.5 py-1.5 shrink-0"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/25"
                    style={{ backgroundColor: match.car.imageAccentColor }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 leading-tight">
                    <p className="text-xs font-bold text-white truncate max-w-[140px]">
                      {match.car.brand} {match.car.model}
                    </p>
                    <p className="text-[11.5px] text-slate-300 tabular-nums">
                      {formatDkk(match.effectivePriceDkk)}
                      {match.totalCount > 0 && (
                        <span>
                          {' '}
                          · {match.fulfilledCount}/{match.totalCount}
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(match.car.id)}
                    aria-label={`Fjern ${match.car.brand} ${match.car.model} fra sammenligning`}
                    className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              ))}

              {items.length < maxItems && (
                <span className="hidden md:inline-flex items-center rounded-[11px] border border-dashed border-white/20 px-3 py-2 text-xs text-slate-300">
                  + Vælg op til {maxItems - items.length} mere
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Ryd</span>
            </button>

            <button
              type="button"
              onClick={onOpenModal}
              disabled={!canCompare}
              className={`inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-sm font-bold transition-colors ${
                canCompare
                  ? 'bg-[#FF5A1F] text-white hover:bg-[#EA580C] shadow-[0_6px_18px_rgba(255,90,31,0.3)] cursor-pointer'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Scale className="h-4 w-4 sm:hidden" strokeWidth={1.9} />
              <span>
                {canCompare
                  ? `Sammenlign (${items.length})`
                  : 'Vælg 1 bil mere'}
              </span>
              {canCompare && <ArrowRight className="h-4 w-4" strokeWidth={2} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
