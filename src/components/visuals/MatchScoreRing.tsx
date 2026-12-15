import { useEffect, useState } from 'react';
import './visuals.css';

export type MatchScoreRingSize = 'sm' | 'md' | 'lg';
export type MatchScoreRingVariant = 'default' | 'compromise';
export type MatchScoreRingSurface = 'light' | 'dark';

export interface MatchScoreRingProps {
  /** Number of fulfilled criteria (met + met_via_option). */
  fulfilled: number;
  /** Total number of active selected criteria. */
  total: number;
  /** Optional count of near-miss criteria shown as a subtle amber continuation arc. */
  nearMiss?: number;
  /** Visual diameter preset: sm (44px), md (56px), lg (72px). */
  size?: MatchScoreRingSize;
  /** Optional tone override for compromise cards. */
  variant?: MatchScoreRingVariant;
  /** Surface context: 'light' (cards, default) or 'dark' (obsidian showcase). */
  surface?: MatchScoreRingSurface;
  /** Show a concise Danish caption ("opfyldt") beneath the fraction (best at lg). */
  showCaption?: boolean;
  /** Disable initial mount sweep animation. */
  animateOnMount?: boolean;
  className?: string;
}

interface RingDimensions {
  px: number;
  stroke: number;
  tickInner: number;
  tickOuter: number;
  numClass: string;
  denClass: string;
}

const SIZE_SPEC: Record<MatchScoreRingSize, RingDimensions> = {
  sm: {
    px: 44,
    stroke: 3.4,
    tickInner: 19.4,
    tickOuter: 21,
    numClass: 'text-[13px] font-bold leading-none',
    denClass: 'text-[10px] font-medium leading-none',
  },
  md: {
    px: 56,
    stroke: 3.9,
    tickInner: 24.8,
    tickOuter: 26.8,
    numClass: 'text-[15.5px] font-bold leading-none',
    denClass: 'text-[11px] font-medium leading-none',
  },
  lg: {
    px: 72,
    stroke: 4.6,
    tickInner: 32,
    tickOuter: 34.4,
    numClass: 'text-[20px] font-bold leading-none',
    denClass: 'text-[12px] font-medium leading-none',
  },
};

function getScorePalette(
  fulfilled: number,
  total: number,
  variant: MatchScoreRingVariant,
  surface: MatchScoreRingSurface,
): {
  stroke: string;
  track: string;
  textClass: string;
  denClass: string;
  tickActive: string;
  tickIdle: string;
} {
  const isDark = surface === 'dark';

  if (total <= 0) {
    return {
      stroke: isDark ? '#64748B' : '#94A3B8',
      track: isDark ? 'rgba(255,255,255,0.1)' : '#E5EAE6',
      textClass: isDark ? 'text-slate-400' : 'text-ink-muted',
      denClass: isDark ? 'text-slate-500' : 'text-ink-muted',
      tickActive: '#64748B',
      tickIdle: isDark ? 'rgba(255,255,255,0.18)' : '#CBD5CE',
    };
  }

  const ratio = fulfilled / total;

  if (variant === 'compromise') {
    return {
      stroke: isDark ? '#FF6B2C' : '#EA580C',
      track: isDark ? 'rgba(255,90,31,0.18)' : '#FFEDD5',
      textClass: isDark ? 'text-[#FF854F]' : 'text-[#C2410C]',
      denClass: isDark ? 'text-slate-400' : 'text-ink-muted',
      tickActive: isDark ? '#FF6B2C' : '#EA580C',
      tickIdle: isDark ? 'rgba(255,255,255,0.16)' : '#FED7AA',
    };
  }

  if (fulfilled >= total) {
    return {
      stroke: isDark ? '#10B981' : '#059669',
      track: isDark ? 'rgba(16,185,129,0.18)' : '#D1FAE5',
      textClass: isDark ? 'text-[#34D399]' : 'text-[#047857]',
      denClass: isDark ? 'text-slate-400' : 'text-ink-muted',
      tickActive: isDark ? '#10B981' : '#059669',
      tickIdle: isDark ? 'rgba(255,255,255,0.18)' : '#A7F3D0',
    };
  }

  if (ratio >= 0.75) {
    return {
      stroke: isDark ? '#14B8A6' : '#0F766E',
      track: isDark ? 'rgba(20,184,166,0.16)' : '#CCFBF1',
      textClass: isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E]',
      denClass: isDark ? 'text-slate-400' : 'text-ink-muted',
      tickActive: isDark ? '#14B8A6' : '#0F766E',
      tickIdle: isDark ? 'rgba(255,255,255,0.16)' : '#CBD5E1',
    };
  }

  if (ratio >= 0.5) {
    return {
      stroke: isDark ? '#F59E0B' : '#D97706',
      track: isDark ? 'rgba(245,158,11,0.18)' : '#FEF3C7',
      textClass: isDark ? 'text-[#FBBF24]' : 'text-[#B45309]',
      denClass: isDark ? 'text-slate-400' : 'text-ink-muted',
      tickActive: isDark ? '#F59E0B' : '#D97706',
      tickIdle: isDark ? 'rgba(255,255,255,0.16)' : '#FDE68A',
    };
  }

  return {
    stroke: isDark ? '#94A3B8' : '#64748B',
    track: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
    textClass: isDark ? 'text-slate-300' : 'text-ink-secondary',
    denClass: isDark ? 'text-slate-500' : 'text-ink-muted',
    tickActive: isDark ? '#94A3B8' : '#64748B',
    tickIdle: isDark ? 'rgba(255,255,255,0.14)' : '#CBD5E1',
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function MatchScoreRing({
  fulfilled,
  total,
  nearMiss = 0,
  size = 'md',
  variant = 'default',
  surface = 'light',
  showCaption = false,
  animateOnMount = true,
  className = '',
}: MatchScoreRingProps) {
  const safeTotal = Math.max(0, Math.round(total));
  const safeFulfilled = Math.max(0, Math.min(safeTotal, Math.round(fulfilled)));
  const safeNearMiss = Math.max(
    0,
    Math.min(safeTotal - safeFulfilled, Math.round(nearMiss)),
  );

  const [mounted, setMounted] = useState(
    () => !animateOnMount || prefersReducedMotion(),
  );

  useEffect(() => {
    if (mounted) return;
    const raf = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(raf);
  }, [mounted]);

  const spec = SIZE_SPEC[size];
  const center = spec.px / 2;
  const radius = center - spec.stroke - 2.5;
  const circumference = 2 * Math.PI * radius;

  const fulfilledRatio = safeTotal > 0 ? safeFulfilled / safeTotal : 0;
  const nearMissRatio =
    safeTotal > 0 ? (safeFulfilled + safeNearMiss) / safeTotal : 0;

  const activeFulfilledRatio = mounted ? fulfilledRatio : 0;
  const activeNearMissRatio = mounted ? nearMissRatio : 0;

  const fulfilledOffset = circumference * (1 - activeFulfilledRatio);
  const nearMissOffset = circumference * (1 - activeNearMissRatio);

  const palette = getScorePalette(safeFulfilled, safeTotal, variant, surface);

  const ariaLabel =
    safeTotal === 0
      ? 'Ingen kriterier valgt endnu'
      : safeNearMiss > 0
        ? `Opfylder ${safeFulfilled} af ${safeTotal} kriterier, samt ${safeNearMiss} tæt på`
        : `Opfylder ${safeFulfilled} af ${safeTotal} kriterier`;

  // Calibrated perimeter dial ticks when criteria count is readable (2..12)
  const showTicks = safeTotal >= 2 && safeTotal <= 12;

  return (
    <div
      className={`relative inline-flex shrink-0 select-none items-center justify-center ${className}`.trim()}
      style={{ width: spec.px, height: spec.px }}
      role="img"
      aria-label={ariaLabel}
    >
      <svg
        width={spec.px}
        height={spec.px}
        viewBox={`0 0 ${spec.px} ${spec.px}`}
        className="block -rotate-90"
        aria-hidden="true"
      >
        {/* Subtle precision instrument dial ticks */}
        {showTicks &&
          Array.from({ length: safeTotal }).map((_, idx) => {
            const angle = (idx / safeTotal) * 2 * Math.PI;
            const x1 = center + Math.cos(angle) * spec.tickInner;
            const y1 = center + Math.sin(angle) * spec.tickInner;
            const x2 = center + Math.cos(angle) * spec.tickOuter;
            const y2 = center + Math.sin(angle) * spec.tickOuter;
            const isLit = idx < safeFulfilled;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isLit ? palette.tickActive : palette.tickIdle}
                strokeOpacity={isLit ? 0.72 : 0.5}
                strokeWidth="1.15"
                strokeLinecap="round"
              />
            );
          })}

        {/* Background gauge track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={palette.track}
          strokeWidth={spec.stroke}
        />

        {/* Secondary near-miss amber continuation arc */}
        {safeNearMiss > 0 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.72"
            strokeWidth={spec.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={nearMissOffset}
            className="match-ring-arc"
          />
        )}

        {/* Primary fulfilled criteria arc */}
        {safeTotal > 0 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={spec.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={fulfilledOffset}
            className="match-ring-arc"
          />
        )}
      </svg>

      {/* Center tabular numeral readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center tabular-nums">
        {safeTotal === 0 ? (
          <span className={`text-xs font-medium ${palette.textClass}`}>–</span>
        ) : (
          <>
            <div className="flex items-baseline gap-[1px]">
              <span className={`${spec.numClass} ${palette.textClass}`}>
                {safeFulfilled}
              </span>
              <span className={`${spec.denClass} ${palette.denClass}`}>
                /{safeTotal}
              </span>
            </div>
            {showCaption && size === 'lg' && (
              <span
                className={`mt-0.5 text-[9.5px] font-medium tracking-wide ${palette.denClass}`}
              >
                opfyldt
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
