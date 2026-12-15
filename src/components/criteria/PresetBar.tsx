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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#54645D]">
            <Sparkles className="h-3.5 w-3.5 text-[#FF5A1F]" strokeWidth={2} />
            <span>Hurtigstart — prøv en dansk skabelon</span>
          </div>
          <span className="text-xs text-[#54645D]">1 klik · kan altid tilpasses</span>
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
                className={`showroom-card-hover group relative flex flex-col justify-between rounded-[16px] border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#0F766E] bg-[#ECFDF5]/80 ring-1 ring-[#0F766E]/25'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="mb-2.5 flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border transition-colors ${
                        active
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-slate-200 bg-slate-100 text-[#0F766E] group-hover:border-[#99F6E4] group-hover:bg-[#F0FDFA]'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {MARKET_BADGE_DA[preset.marketMode]}
                      </span>
                      {active && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0F766E] text-white">
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-[15px] font-bold tracking-[-0.015em] text-ink">
                    {preset.titleDa}
                  </h3>
                  <p className="mt-1 text-[13px] leading-snug text-ink-secondary">
                    {preset.subtitleDa}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs text-[#54645D]">
                  <span className="tabular-nums font-medium text-ink-secondary">
                    {preset.criteria.length} kriterier
                    {mustHaveCount > 0 ? ` (${mustHaveCount} skal have)` : ''}
                  </span>
                  <span className="font-semibold text-[#0F766E] group-hover:text-[#0D9488]">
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

  // Compact sidebar variant — allows 2-line titles so zero names truncate with "..."
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#54645D]">
          Hurtigstart
        </span>
        <span className="text-xs text-[#54645D]">1 klik</span>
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
              className={`group flex min-h-[68px] flex-col justify-between rounded-[12px] border px-2.5 py-2 text-left transition-colors duration-150 ${
                active
                  ? 'border-[#0F766E] bg-[#ECFDF5] text-[#064E3B] shadow-xs'
                  : 'border-slate-200 bg-white text-ink hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#0F766E]' : 'text-[#54645D] group-hover:text-[#0F766E]'
                  }`}
                  strokeWidth={1.9}
                />
                <span
                  className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none ${
                    active
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-slate-100 text-[#54645D]'
                  }`}
                >
                  {preset.criteria.length} krav
                </span>
              </div>
              <span className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug tracking-[-0.01em]">
                {preset.titleDa}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
