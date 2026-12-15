import './visuals.css';

export type SpecMeterTone = 'spruce' | 'emerald' | 'amber' | 'ember' | 'slate';
export type SpecMeterSurface = 'light' | 'dark';

export interface SpecMeterProps {
  /** Danish metric label (e.g. "Rækkevidde", "Lynladning (DC)", "Bagagerum"). */
  label: string;
  /** Primary formatted metric value (e.g. "533 km"). */
  valueText: string;
  /** Optional concise secondary context (e.g. "~440 km real", "28 min"). */
  secondaryText?: string;
  /** Primary fill ratio in [0, 1]. */
  ratio: number;
  /** Optional nested inner bar ratio in [0, 1] (e.g. realistic range inside WLTP range). */
  innerRatio?: number;
  /** Color tone from V2 Showroom palette. */
  tone?: SpecMeterTone;
  /** Surface context: 'light' (cards, default) or 'dark' (obsidian showcase). */
  surface?: SpecMeterSurface;
  /** Render as discrete precision segments (e.g. 5 segments for DC charge power). */
  segments?: number;
  /** Compact 2-line mobile-safe layout for 2×2 card grids. */
  compact?: boolean;
  className?: string;
}

const TONE_STYLES: Record<
  SpecMeterTone,
  { fill: string; secondaryFill: string; trackLight: string; trackDark: string }
> = {
  spruce: {
    fill: 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6]',
    secondaryFill: 'bg-[#99F6E4]/85',
    trackLight: 'bg-[#E5ECE9]',
    trackDark: 'bg-white/10',
  },
  emerald: {
    fill: 'bg-gradient-to-r from-[#059669] to-[#10B981]',
    secondaryFill: 'bg-[#A7F3D0]/85',
    trackLight: 'bg-[#E5ECE9]',
    trackDark: 'bg-white/10',
  },
  amber: {
    fill: 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]',
    secondaryFill: 'bg-[#FDE68A]',
    trackLight: 'bg-[#EFECE4]',
    trackDark: 'bg-white/10',
  },
  ember: {
    fill: 'bg-gradient-to-r from-[#EA580C] to-[#FF5A1F]',
    secondaryFill: 'bg-[#FED7AA]',
    trackLight: 'bg-[#F1EAE5]',
    trackDark: 'bg-white/10',
  },
  slate: {
    fill: 'bg-gradient-to-r from-[#475569] to-[#64748B]',
    secondaryFill: 'bg-[#CBD5E1]',
    trackLight: 'bg-[#E6EBEF]',
    trackDark: 'bg-white/10',
  },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function formatDaNumber(value: number, maxFractionDigits = 0): string {
  return new Intl.NumberFormat('da-DK', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

/**
 * Core V2 Showroom precision spec bar (continuous or segmented).
 * Compact mode uses a crisp 2-line header so Danish labels never truncate at 390px mobile.
 */
export function SpecMeter({
  label,
  valueText,
  secondaryText,
  ratio,
  innerRatio,
  tone = 'spruce',
  surface = 'light',
  segments,
  compact = false,
  className = '',
}: SpecMeterProps) {
  const styles = TONE_STYLES[tone];
  const isDark = surface === 'dark';
  const trackClass = isDark ? styles.trackDark : styles.trackLight;
  const labelClass = isDark ? 'text-slate-400' : 'text-ink-muted';
  const valueClass = isDark ? 'text-white' : 'text-ink';
  const clampedRatio = clamp01(ratio);
  const clampedInner =
    innerRatio !== undefined ? Math.min(clampedRatio, clamp01(innerRatio)) : undefined;

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`.trim()}>
      {compact ? (
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className={`text-[11px] font-medium leading-tight ${labelClass}`}>
            {label}
          </span>
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
            <span className={`text-[13px] font-semibold leading-tight ${valueClass}`}>
              {valueText}
            </span>
            {secondaryText && (
              <span className={`text-[11px] leading-tight ${labelClass}`}>
                {secondaryText}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <span className={`text-[11px] font-medium ${labelClass}`}>{label}</span>
          <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
            <span className={`text-[13px] font-semibold ${valueClass}`}>
              {valueText}
            </span>
            {secondaryText && (
              <span className={`text-[11px] ${labelClass}`}>{secondaryText}</span>
            )}
          </div>
        </div>
      )}

      {segments && segments > 1 ? (
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {Array.from({ length: segments }).map((_, idx) => {
            const threshold = (idx + 0.5) / segments;
            const filled = clampedRatio >= threshold;
            return (
              <span
                key={idx}
                className={`block h-1.5 rounded-full transition-colors duration-200 ${
                  filled ? styles.fill : trackClass
                }`}
              />
            );
          })}
        </div>
      ) : (
        <div
          className={`relative h-1.5 w-full overflow-hidden rounded-full ${trackClass}`}
          aria-hidden="true"
        >
          {clampedInner !== undefined ? (
            <>
              <div
                className={`spec-meter-fill absolute inset-y-0 left-0 rounded-full ${styles.secondaryFill}`}
                style={{ width: `${Math.round(clampedRatio * 100)}%` }}
              />
              <div
                className={`spec-meter-fill absolute inset-y-0 left-0 rounded-full ${styles.fill}`}
                style={{ width: `${Math.round(clampedInner * 100)}%` }}
              />
            </>
          ) : (
            <div
              className={`spec-meter-fill h-full rounded-full ${styles.fill}`}
              style={{ width: `${Math.round(clampedRatio * 100)}%` }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Domain-specific Automotive Micro-Visuals                                   */
/* -------------------------------------------------------------------------- */

export interface RangeMeterProps {
  /** Electric WLTP range in km (EV / PHEV). */
  wltpRangeKm?: number;
  /** Realistic Danish mixed/motorway range in km. */
  realWorldRangeKm?: number;
  /** Fuel economy fallback for ICE/Hybrid when electric range is omitted. */
  fuelConsumptionKmL?: number;
  /** Reference benchmark for 100% bar fill (defaults to 700 km for EV, 28 km/l for ICE). */
  benchmarkKm?: number;
  surface?: SpecMeterSurface;
  compact?: boolean;
  className?: string;
}

export function RangeMeter({
  wltpRangeKm,
  realWorldRangeKm,
  fuelConsumptionKmL,
  benchmarkKm = 700,
  surface = 'light',
  compact = false,
  className = '',
}: RangeMeterProps) {
  if (wltpRangeKm !== undefined && wltpRangeKm > 0) {
    const isPhevShortRange = wltpRangeKm <= 160;
    const scaleMax = isPhevShortRange ? 140 : benchmarkKm;
    return (
      <SpecMeter
        label={isPhevShortRange ? 'El-rækkevidde' : 'Rækkevidde'}
        valueText={`${formatDaNumber(wltpRangeKm)} km`}
        secondaryText={
          realWorldRangeKm
            ? `~${formatDaNumber(realWorldRangeKm)} real`
            : 'WLTP'
        }
        ratio={wltpRangeKm / scaleMax}
        innerRatio={
          realWorldRangeKm ? realWorldRangeKm / scaleMax : undefined
        }
        tone={isPhevShortRange ? 'amber' : 'emerald'}
        surface={surface}
        compact={compact}
        className={className}
      />
    );
  }

  if (fuelConsumptionKmL !== undefined && fuelConsumptionKmL > 0) {
    return (
      <SpecMeter
        label="Forbrug"
        valueText={`${formatDaNumber(fuelConsumptionKmL, 1)} km/l`}
        secondaryText="WLTP"
        ratio={fuelConsumptionKmL / 28}
        tone="slate"
        surface={surface}
        compact={compact}
        className={className}
      />
    );
  }

  return (
    <SpecMeter
      label="Rækkevidde"
      valueText="Ej oplyst"
      ratio={0}
      tone="slate"
      surface={surface}
      compact={compact}
      className={className}
    />
  );
}

export interface ChargeMeterProps {
  /** Peak DC fast-charge power in kW. */
  dcChargeKw?: number;
  /** DC 10-80% charge time in minutes. */
  dc10to80Min?: number;
  /** On-board AC charging fallback if car has no DC charging (e.g. some PHEVs). */
  acChargeKw?: number;
  surface?: SpecMeterSurface;
  compact?: boolean;
  className?: string;
}

export function ChargeMeter({
  dcChargeKw,
  dc10to80Min,
  acChargeKw,
  surface = 'light',
  compact = false,
  className = '',
}: ChargeMeterProps) {
  if (dcChargeKw !== undefined && dcChargeKw > 0) {
    const normalized = Math.min(1, Math.max(0.15, (dcChargeKw - 20) / 230));
    const isUltraFast = dcChargeKw >= 200 || (dc10to80Min !== undefined && dc10to80Min <= 22);
    return (
      <SpecMeter
        label="Lynladning (DC)"
        valueText={`${formatDaNumber(dcChargeKw)} kW`}
        secondaryText={dc10to80Min ? `${dc10to80Min} min` : undefined}
        ratio={normalized}
        segments={5}
        tone={isUltraFast ? 'emerald' : 'amber'}
        surface={surface}
        compact={compact}
        className={className}
      />
    );
  }

  if (acChargeKw !== undefined && acChargeKw > 0) {
    return (
      <SpecMeter
        label="AC-ladning"
        valueText={`${formatDaNumber(acChargeKw, 1)} kW`}
        ratio={acChargeKw / 22}
        segments={5}
        tone="amber"
        surface={surface}
        compact={compact}
        className={className}
      />
    );
  }

  return (
    <SpecMeter
      label="Opladning"
      valueText="Ingen stik"
      ratio={0}
      segments={5}
      tone="slate"
      surface={surface}
      compact={compact}
      className={className}
    />
  );
}

export interface TrunkMeterProps {
  /** Standard luggage volume in liters (VDA). */
  trunkLiters: number;
  /** Optional max volume with folded rear seats. */
  trunkMaxLiters?: number;
  /** Optional front trunk (frunk) volume in liters. */
  frunkLiters?: number;
  /** Reference benchmark for 100% bar fill (default 700 L). */
  benchmarkLiters?: number;
  surface?: SpecMeterSurface;
  compact?: boolean;
  className?: string;
}

export function TrunkMeter({
  trunkLiters,
  trunkMaxLiters,
  frunkLiters,
  benchmarkLiters = 700,
  surface = 'light',
  compact = false,
  className = '',
}: TrunkMeterProps) {
  const secondaryParts: string[] = [];
  if (frunkLiters && frunkLiters > 0) {
    secondaryParts.push(`+${formatDaNumber(frunkLiters)} L frunk`);
  } else if (trunkMaxLiters && trunkMaxLiters > trunkLiters) {
    secondaryParts.push(`maks. ${formatDaNumber(trunkMaxLiters)} L`);
  }

  return (
    <SpecMeter
      label="Bagagerum"
      valueText={`${formatDaNumber(trunkLiters)} L`}
      secondaryText={secondaryParts.length > 0 ? secondaryParts.join(' · ') : undefined}
      ratio={trunkLiters / benchmarkLiters}
      tone={trunkLiters >= 520 ? 'emerald' : 'spruce'}
      surface={surface}
      compact={compact}
      className={className}
    />
  );
}

export interface TowMeterProps {
  /** Max braked towing capacity in kg (0 = not approved). */
  towWeightKg: number;
  /** Reference benchmark for 100% bar fill (default 2000 kg). */
  benchmarkKg?: number;
  surface?: SpecMeterSurface;
  compact?: boolean;
  className?: string;
}

export function TowMeter({
  towWeightKg,
  benchmarkKg = 2000,
  surface = 'light',
  compact = false,
  className = '',
}: TowMeterProps) {
  const approved = towWeightKg > 0;
  return (
    <SpecMeter
      label="Trækvægt"
      valueText={approved ? `${formatDaNumber(towWeightKg)} kg` : 'Ej godkendt'}
      ratio={approved ? towWeightKg / benchmarkKg : 0}
      tone={towWeightKg >= 1500 ? 'ember' : approved ? 'spruce' : 'slate'}
      surface={surface}
      compact={compact}
      className={className}
    />
  );
}
