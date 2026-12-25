import { useId, type CSSProperties } from 'react';
import { Flame } from 'lucide-react';
import type { SearchState } from '../../types/criteria';

export interface CompromiseSettingsProps {
  compromiseMinSavingsPct: number;
  maxCompromiseDrop: 1 | 2;
  onChange: (patch: Pick<SearchState, 'compromiseMinSavingsPct' | 'maxCompromiseDrop'>) => void;
  /** Optional master switch to show/hide smart compromises (defaults to true) */
  enabled?: boolean;
  onToggleEnabled?: (enabled: boolean) => void;
  className?: string;
}

const MIN_PCT = 5;
const MAX_PCT = 25;

export function CompromiseSettings({
  compromiseMinSavingsPct,
  maxCompromiseDrop,
  onChange,
  enabled = true,
  onToggleEnabled,
  className = '',
}: CompromiseSettingsProps) {
  const sliderId = useId();
  const clampedPct = Math.min(MAX_PCT, Math.max(MIN_PCT, compromiseMinSavingsPct));
  const progressPct = ((clampedPct - MIN_PCT) / (MAX_PCT - MIN_PCT)) * 100;

  return (
    <section
      aria-label="Indstillinger for smarte kompromisser"
      className={`rounded-[14px] border border-[#FDBA74]/85 bg-[#FFF7ED]/85 p-3.5 ${className}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#FDBA74] bg-[#FFEDD5] text-[#C2410C]">
            <Flame className="h-4 w-4" strokeWidth={2} />
          </span>
          <div>
            <h3 className="text-[13px] font-bold tracking-[-0.01em] text-ink">
              Smarte kompromisser
            </h3>
            <p className="mt-0.5 text-xs leading-snug text-ink-secondary">
              Vis biler der opfylder 1–2 færre ønsker, men sparer dig stort mod billigste top-match.
            </p>
          </div>
        </div>

        {onToggleEnabled && (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Vis smarte kompromisser"
            onClick={() => onToggleEnabled(!enabled)}
            className="inline-flex min-h-[36px] shrink-0 items-center cursor-pointer"
          >
            <span
              className={`relative inline-flex h-7 w-11 items-center rounded-full border transition-colors ${
                enabled
                  ? 'border-[#C2410C] bg-[#EA580C]'
                  : 'border-slate-300 bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        )}
      </div>

      {enabled && (
        <div className="mt-3.5 space-y-3.5 border-t border-[#FDBA74]/70 pt-3">
          {/* Min savings percentage slider */}
          <div>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <label htmlFor={sliderId} className="font-medium text-ink-secondary">
                Vis kompromisser der er mindst
              </label>
              <span className="tabular-nums rounded-full border border-[#FDBA74] bg-white px-2.5 py-0.5 text-xs font-bold text-[#9A3412]">
                {clampedPct} % billigere
              </span>
            </div>

            <div className="mt-1.5">
              <input
                id={sliderId}
                type="range"
                min={MIN_PCT}
                max={MAX_PCT}
                step={1}
                value={clampedPct}
                onChange={(e) =>
                  onChange({
                    compromiseMinSavingsPct: Number(e.target.value),
                    maxCompromiseDrop,
                  })
                }
                style={{ '--range-progress': `${progressPct}%` } as CSSProperties}
                className="showroom-range showroom-range--ember"
              />
              <div className="mt-0.5 flex justify-between text-[11px] font-medium tabular-nums text-[#7C2D12]/80">
                <span>5 %</span>
                <span>10 %</span>
                <span>15 %</span>
                <span>20 %</span>
                <span>25 %</span>
              </div>
            </div>
          </div>

          {/* Max criteria dropped */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-secondary">
              Tillad færre opfyldte ønsker
            </span>
            <div
              role="group"
              aria-label="Maks. antal fravalgte ønsker i kompromisforslag"
              className="inline-flex rounded-[10px] border border-[#FDBA74] bg-white p-0.5"
            >
              {([1, 2] as const).map((drop) => {
                const active = maxCompromiseDrop === drop;
                return (
                  <button
                    key={drop}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        compromiseMinSavingsPct: clampedPct,
                        maxCompromiseDrop: drop,
                      })
                    }
                    className={`min-h-[36px] rounded-[8px] px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#C2410C] text-white shadow-2xs'
                        : 'bg-transparent text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Op til {drop}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs leading-snug text-[#54645D]">
            Kriterier markeret som <strong className="font-semibold text-ink">Skal have</strong> fraviges aldrig.
          </p>
        </div>
      )}
    </section>
  );
}
