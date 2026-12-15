import type { ComponentType } from 'react';
import {
  BatteryCharging,
  Building2,
  Check,
  Compass,
  Route,
  Sparkles,
} from 'lucide-react';
import { DANISH_PRESETS } from '../../data/criteria';
import type { PresetDefinition, SearchState } from '../../types/criteria';
import { cloneCriterionValue, isPresetActive } from './searchHelpers';

export interface PresetBarProps {
  searchState: SearchState;
  onApplyPreset: (nextState: SearchState, preset: PresetDefinition) => void;
  /** 'compact' fits cleanly inside the 380px sidebar; 'grid' shines in the main welcome state. */
  variant?: 'compact' | 'grid';
  className?: string;
}

const PRESET_ICONS: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  'familie-elbil': BatteryCharging,
  'langdistance-pendler': Route,
  'familiebil-med-traek': Compass,
  'kompakt-bybil-budget': Building2,
};

const MARKET_BADGE_DA: Record<PresetDefinition['marketMode'], string> = {
  new: 'Ny bil',
  used: 'Let brugt',
  both: 'Ny & brugt',
};

export function PresetBar({
  searchState,
  onApplyPreset,
  variant = 'compact',
  className = '',
}: PresetBarProps) {
  const handleSelect = (preset: PresetDefinition) => {
    const nextState: SearchState = {
      ...searchState,
      marketMode: preset.marketMode,
      criteria: preset.criteria.map((item) => ({
        criterionId: item.criterionId,
        value: cloneCriterionValue(item.value),
        mustHave: item.mustHave,
      })),
    };
    onApplyPreset(nextState, preset);
  };

  if (variant === 'grid') {
    return (
      <div className={className}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.06em] text-ink-muted">
            <Sparkles className="h-3.5 w-3.5 text-spruce-700" strokeWidth={1.75} />
            <span>Hurtigstart — prøv en dansk skabelon</span>
          </div>
          <span className="text-xs text-ink-muted">1 klik · kan altid tilpasses</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DANISH_PRESETS.map((preset) => {
            const Icon = PRESET_ICONS[preset.id] ?? Sparkles;
            const active = isPresetActive(preset, searchState);
            const mustHaveCount = preset.criteria.filter((c) => c.mustHave).length;

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelect(preset)}
                aria-pressed={active}
                className={`showroom-card-hover group relative flex flex-col justify-between rounded-[var(--radius-card)] border p-4 text-left transition-colors ${
                  active
                    ? 'border-spruce-700 bg-spruce-50/80 ring-1 ring-spruce-700/20'
                    : 'border-border-subtle bg-surface hover:border-border-strong'
                }`}
              >
                <div>
                  <div className="mb-2.5 flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border transition-colors ${
                        active
                          ? 'border-spruce-200 bg-spruce-700 text-white'
                          : 'border-border-subtle bg-surface-subtle text-spruce-700 group-hover:border-spruce-200 group-hover:bg-spruce-50'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {MARKET_BADGE_DA[preset.marketMode]}
                      </span>
                      {active && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-spruce-700 text-white">
                          <Check className="h-3 w-3" strokeWidth={2.25} />
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                    {preset.titleDa}
                  </h3>
                  <p className="mt-1 text-[13px] leading-snug text-ink-secondary">
                    {preset.subtitleDa}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-border-subtle/80 pt-2.5 text-xs text-ink-muted">
                  <span className="tabular-nums font-medium text-ink-secondary">
                    {preset.criteria.length} kriterier
                    {mustHaveCount > 0 ? ` (${mustHaveCount} skal have)` : ''}
                  </span>
                  <span
                    className={`font-medium transition-colors ${
                      active ? 'text-spruce-700' : 'text-spruce-700 group-hover:text-spruce-600'
                    }`}
                  >
                    {active ? 'Aktiv' : 'Anvend →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Compact sidebar variant
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
          Hurtigstart
        </span>
        <span className="text-[11px] text-ink-muted">Prøv med 1 klik</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {DANISH_PRESETS.map((preset) => {
          const Icon = PRESET_ICONS[preset.id] ?? Sparkles;
          const active = isPresetActive(preset, searchState);

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelect(preset)}
              aria-pressed={active}
              title={preset.subtitleDa}
              className={`group flex min-h-[54px] flex-col justify-between rounded-[11px] border px-2.5 py-2 text-left transition-all ${
                active
                  ? 'border-spruce-700 bg-spruce-50 text-spruce-900 shadow-xs'
                  : 'border-border-subtle bg-surface text-ink hover:border-border-strong hover:bg-surface-subtle/50'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-spruce-700' : 'text-ink-muted group-hover:text-spruce-700'
                  }`}
                  strokeWidth={1.85}
                />
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                    active
                      ? 'bg-spruce-700 text-white'
                      : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {preset.criteria.length} krav
                </span>
              </div>
              <span className="mt-1 line-clamp-1 text-xs font-medium tracking-[-0.01em]">
                {preset.titleDa}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
