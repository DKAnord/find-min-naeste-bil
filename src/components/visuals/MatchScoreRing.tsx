import { useEffect, useState } from 'react';
import './visuals.css';

export type MatchScoreRingSize = 'sm' | 'md' | 'lg';
export type MatchScoreRingVariant = 'default' | 'compromise';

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
    stroke: 3.25,
    tickInner: 19.5,
    tickOuter: 21,
    numClass: 'text-[13px] font-semibold leading-none',
    denClass: 'text-[10px] font-medium leading-none',
  },
  md: {
    px: 56,
    stroke: 3.75,
    tickInner: 25,
    tickOuter: 26.8,
    numClass: 'text-[15px] font-semibold leading-none',
    denClass: 'text-[11px] font-medium leading-none',
  },
  lg: {
    px: 72,
    stroke: 4.5,
    tickInner: 32.2,
    tickOuter: 34.4,
    numClass: 'text-[19px] font-semibold leading-none',
    denClass: 'text-[12px] font-medium leading-none',
  },
};

function getScorePalette(
  fulfilled: number,
  total: number,
  variant: MatchScoreRingVariant,
): {
  stroke: string;
  track: string;
  textClass: string;
  tickActive: string;
} {
  if (total <= 0) {
    return {
      stroke: '#9AA8A2',
      track: '#E6EBE5',
      textClass: 'text-ink-muted',
      tickActive: '#9AA8A2',
    };
  }

  const ratio = fulfilled / total;

  if (variant === 'compromise') {
    return {
      stroke: '#B4690E',
      track: '#F4E7CC',
      textClass: 'text-amber-ink',
      tickActive: '#B4690E',
    };
  }

  if (fulfilled >= total) {
    return {
      stroke: '#16593C',
      track: '#DFEFE7',
      textClass: 'text-met-ink',
      tickActive: '#16593C',
    };
  }

  if (ratio >= 0.75) {
    return {
      stroke: '#14453D',
      track: '#E1ECE8',
      textClass: 'text-spruce-700',
      tickActive: '#1D5E53',
    };
  }

  if (ratio >= 0.5) {
    return {
      stroke: '#B4690E',
      track: '#F5EAD3',
      textClass: 'text-amber-ink',
      tickActive: '#B4690E',
    };
  }

  return {
    stroke: '#62726B',
    track: '#E6EBE5',
    textClass: 'text-ink-secondary',
    tickActive: '#62726B',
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

  const palette = getScorePalette(safeFulfilled, safeTotal, variant);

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
        {/* Subtle precision dial ticks */}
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
                stroke={isLit ? palette.tickActive : '#C8D1C7'}
                strokeOpacity={isLit ? 0.55 : 0.45}
                strokeWidth="1"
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
            stroke="#D99B38"
            strokeOpacity="0.65"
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
          <span className="text-xs font-medium text-ink-muted">–</span>
        ) : (
          <>
            <div className="flex items-baseline gap-[1px]">
              <span className={`${spec.numClass} ${palette.textClass}`}>
                {safeFulfilled}
              </span>
              <span className={`${spec.denClass} text-ink-muted`}>
                /{safeTotal}
              </span>
            </div>
            {showCaption && size === 'lg' && (
              <span className="mt-0.5 text-[9.5px] font-medium tracking-wide text-ink-muted">
                opfyldt
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
