import type { CSSProperties } from 'react';
import { Lightbulb } from 'lucide-react';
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
  const clampedPct = Math.min(MAX_PCT, Math.max(MIN_PCT, compromiseMinSavingsPct));
  const progressPct = ((clampedPct - MIN_PCT) / (MAX_PCT - MIN_PCT)) * 100;

  return (
    <section
      aria-label="Indstillinger for smarte kompromisser"
      className={`rounded-[var(--radius-card)] border border-amber-border/80 bg-amber-bg/55 p-3.5 ${className}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-bg border border-amber-border text-amber-ink">
            <Lightbulb className="h-4 w-4" strokeWidth={1.85} />
          </span>
          <div>
            <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">
              Smarte kompromisser
            </h3>
            <p className="text-[11px] leading-snug text-ink-secondary">
              Vis biler der opfylder 1–2 færre ønsker, men er markant billigere end billigste top-match.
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
            className={`relative mt-0.5 inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors ${
              enabled
                ? 'border-amber-ink/40 bg-amber-ink'
                : 'border-border-strong bg-surface-muted'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                enabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        )}
      </div>

      {enabled && (
        <div className="mt-3.5 space-y-3.5 border-t border-amber-border/60 pt-3">
          {/* Min savings percentage slider */}
          <div>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <label htmlFor="compromise-min-savings" className="text-ink-secondary">
                Vis kompromisser der er mindst
              </label>
              <span className="tabular-nums rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-amber-ink border border-amber-border/80">
                {clampedPct} % billigere
              </span>
            </div>

            <div className="mt-1.5">
              <input
                id="compromise-min-savings"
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
                className="showroom-range showroom-range--amber"
              />
              <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-ink-muted">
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
            <span className="text-xs text-ink-secondary">
              Tillad færre opfyldte ønsker
            </span>
            <div
              role="group"
              aria-label="Maks. antal fravalgte ønsker i kompromisforslag"
              className="inline-flex rounded-[9px] border border-amber-border/80 bg-surface p-0.5"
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
                    className={`rounded-[7px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-amber-ink text-white shadow-2xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Op til {drop}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] leading-snug text-ink-muted">
            Kriterier markeret som <strong className="font-medium text-ink-secondary">Skal have</strong> fraviges aldrig.
          </p>
        </div>
      )}
    </section>
  );
}
