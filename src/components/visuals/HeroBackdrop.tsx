import { useId, type ReactNode } from 'react';
import './visuals.css';

export interface HeroBackdropProps {
  /** Content rendered inside the Scandinavian studio header frame. Omit when using `standalone`. */
  children?: ReactNode;
  /** When true, renders strictly as an absolute background layer inside an existing relative header. */
  standalone?: boolean;
  /** Visual density: 'showroom' (spacious hero banner) or 'compact' (sticky top bar backdrop). */
  variant?: 'showroom' | 'compact';
  className?: string;
}

/**
 * Bespoke Scandinavian Automotive Studio architectural backdrop.
 * Combines a warm alabaster cyclorama gradient, calibrated drafting floor grid
 * with radial mask falloff, subtle overhead softbox daylight sweep (pauses on
 * prefers-reduced-motion), and a delicate desktop drafting elevation watermark.
 */
export function HeroBackdrop({
  children,
  standalone = false,
  variant = 'showroom',
  className = '',
}: HeroBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const gridId = `studio-grid-${uid}`;
  const maskId = `studio-mask-${uid}`;
  const radialId = `studio-radial-${uid}`;

  const backdropLayers = (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Warm Nordic alabaster-to-stone studio cyclorama */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === 'compact'
              ? 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(247,248,246,0.92) 100%)'
              : 'linear-gradient(165deg, #FFFFFF 0%, #F7F9F7 54%, #EEF3EF 100%)',
        }}
      />

      {/* Overhead Scandinavian studio softbox radial highlight */}
      <div
        className="absolute -top-24 left-1/3 h-64 w-[38rem] -translate-x-1/2 rounded-full opacity-80"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(20, 69, 61, 0.065) 0%, rgba(20, 69, 61, 0.015) 48%, rgba(255, 255, 255, 0) 72%)',
        }}
      />

      {/* Calibrated automotive studio floor drafting grid with soft radial vignette */}
      <svg
        className="absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id={gridId}
            width="36"
            height="36"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 36 0 L 0 0 0 36"
              fill="none"
              stroke="#14453D"
              strokeOpacity={variant === 'compact' ? '0.045' : '0.06'}
              strokeWidth="1"
            />
            <circle
              cx="0"
              cy="0"
              r="1"
              fill="#14453D"
              fillOpacity={variant === 'compact' ? '0.08' : '0.12'}
            />
          </pattern>
          <radialGradient id={radialId} cx="52%" cy="42%" r="64%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="68%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill={`url(#${radialId})`} />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill={`url(#${gridId})`}
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Ultra-subtle architectural studio daylight sweep (GPU-only transform) */}
      {variant === 'showroom' && (
        <div
          className="showroom-sweep-beam absolute -inset-y-8 left-0 w-64"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.68) 48%, rgba(215,234,228,0.22) 64%, rgba(255,255,255,0) 100%)',
          }}
        />
      )}

      {/* Right-aligned hairline automotive elevation wireframe watermark (desktop showroom) */}
      {variant === 'showroom' && (
        <svg
          viewBox="0 0 320 124"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute right-4 bottom-0 hidden h-[108px] w-[280px] opacity-[0.16] lg:block xl:right-10"
        >
          {/* Drafting baseline & wheelbase dimension ticks */}
          <line
            x1="16"
            y1="104"
            x2="306"
            y2="104"
            stroke="#14453D"
            strokeWidth="0.9"
            strokeDasharray="3 4"
          />
          <line x1="88" y1="98" x2="88" y2="112" stroke="#14453D" strokeWidth="0.8" />
          <line x1="234" y1="98" x2="234" y2="112" stroke="#14453D" strokeWidth="0.8" />
          {/* Fastback / touring studio drafting contour */}
          <path
            d="M 38 86 C 32 85 31 79 34 71 L 39 58 C 44 46 66 36 92 31 L 164 30 C 175 30 184 35 193 42 L 218 55 L 274 60 C 284 62 288 69 288 77 L 285 86 L 254 86 C 253 72 245 64 234 64 C 223 64 215 72 214 86 L 108 86 C 107 72 99 64 88 64 C 77 64 69 72 68 86 Z"
            stroke="#14453D"
            strokeWidth="1.1"
          />
          <path
            d="M 68 54 C 84 44 102 36 122 35 L 163 35 C 171 35 178 38 184 43 L 204 55 Z"
            stroke="#14453D"
            strokeWidth="0.85"
          />
          <circle cx="88" cy="86" r="17.5" stroke="#14453D" strokeWidth="1" />
          <circle cx="88" cy="86" r="10.5" stroke="#14453D" strokeWidth="0.75" strokeDasharray="2 3" />
          <circle cx="234" cy="86" r="17.5" stroke="#14453D" strokeWidth="1" />
          <circle cx="234" cy="86" r="10.5" stroke="#14453D" strokeWidth="0.75" strokeDasharray="2 3" />
        </svg>
      )}

      {/* Subtle architectural bottom calibration hairline */}
      <div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, rgba(200,209,199,0.2) 0%, rgba(20,69,61,0.16) 35%, rgba(20,69,61,0.16) 65%, rgba(200,209,199,0.2) 100%)',
        }}
      />
    </div>
  );

  if (standalone) {
    return backdropLayers;
  }

  return (
    <div className={`relative overflow-hidden ${className}`.trim()}>
      {backdropLayers}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export interface ShowroomHeroProps {
  /** Primary page heading — defaults to APP_CONFIG.DEFAULT_APP_TITLE ("Find Ronni's næste bil"). */
  title: string;
  /** Concise Danish subtitle displayed beneath the heading. */
  subtitle?: string;
  /** Optional right-aligned controls slot (market mode switch, share, compare). */
  rightSlot?: ReactNode;
  /** Optional compact spec/summary strip rendered cleanly below the title row. */
  metaSlot?: ReactNode;
  className?: string;
}

/**
 * Ready-to-use Scandinavian Automotive Showroom header band.
 * Keeps the H1 crisp with zero eyebrow clutter above it, placing the warm subtitle
 * beneath the title and anchoring controls neatly to the right.
 */
export function ShowroomHero({
  title,
  subtitle,
  rightSlot,
  metaSlot,
  className = '',
}: ShowroomHeroProps) {
  return (
    <HeroBackdrop variant="showroom" className={`border-b border-border-subtle ${className}`.trim()}>
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <img
                src="/favicon.svg"
                alt=""
                className="h-9 w-9 shrink-0 rounded-[11px] shadow-xs"
              />
              <h1 className="text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[1.75rem] sm:leading-tight">
                {title}
              </h1>
            </div>
            {subtitle && (
              <p className="mt-2.5 max-w-[60ch] text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                {subtitle}
              </p>
            )}
            {metaSlot && <div className="mt-3.5">{metaSlot}</div>}
          </div>

          {rightSlot && (
            <div className="flex flex-wrap items-center gap-2.5 lg:pb-0.5">
              {rightSlot}
            </div>
          )}
        </div>
      </div>
    </HeroBackdrop>
  );
}
