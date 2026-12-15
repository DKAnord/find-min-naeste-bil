import { useId, type ReactNode } from 'react';
import { BurnoutLogo } from './BurnoutLogo';
import './visuals.css';

export type HeroBackdropTheme = 'obsidian' | 'light';

export interface HeroBackdropProps {
  /** Content rendered inside the showroom header frame. Omit when using `standalone`. */
  children?: ReactNode;
  /** When true, renders strictly as an absolute background layer inside an existing relative header. */
  standalone?: boolean;
  /** Visual density: 'showroom' (spacious hero banner) or 'compact' (sticky top bar backdrop). */
  variant?: 'showroom' | 'compact';
  /** Surface aesthetic: 'obsidian' (V2 Awwwards dark carbon showroom, default) or 'light'. */
  theme?: HeroBackdropTheme;
  className?: string;
}

/**
 * V2 Awwwards Modern Automotive Showroom architectural backdrop.
 * Default 'obsidian' theme delivers a dramatic Carbon/Obsidian studio stage (#0B0F14 -> #121821)
 * with kinetic overhead spotlights, subtle ember-orange rim reflection, precision measurement
 * floor grid, daylight sweep beam, and an illuminated desktop automotive elevation wireframe.
 */
export function HeroBackdrop({
  children,
  standalone = false,
  variant = 'showroom',
  theme = 'obsidian',
  className = '',
}: HeroBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const gridId = `studio-grid-${uid}`;
  const maskId = `studio-mask-${uid}`;
  const radialId = `studio-radial-${uid}`;

  const isDark = theme === 'obsidian';

  const backdropLayers = (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Studio cyclorama base */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? variant === 'compact'
              ? 'linear-gradient(180deg, rgba(11,15,20,0.96) 0%, rgba(16,22,31,0.92) 100%)'
              : 'linear-gradient(145deg, #090D12 0%, #0E141D 52%, #131B26 100%)'
            : variant === 'compact'
              ? 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(247,248,246,0.92) 100%)'
              : 'linear-gradient(165deg, #FFFFFF 0%, #F7F9F7 54%, #EEF3EF 100%)',
        }}
      />

      {/* Kinetic overhead studio spotlights (Emerald-Titanium + subtle Ember horizon rim) */}
      {isDark ? (
        <>
          <div
            className="absolute -top-28 left-[28%] h-72 w-[42rem] -translate-x-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.14) 0%, rgba(16, 185, 129, 0.04) 45%, rgba(11, 15, 20, 0) 74%)',
            }}
          />
          <div
            className="absolute -bottom-24 left-[14%] h-56 w-[30rem] -translate-x-1/3 rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 90, 31, 0.16) 0%, rgba(245, 158, 11, 0.05) 48%, rgba(11, 15, 20, 0) 74%)',
            }}
          />
          <div
            className="absolute -top-20 right-[8%] h-64 w-[28rem] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.08) 0%, rgba(11, 15, 20, 0) 70%)',
            }}
          />
        </>
      ) : (
        <div
          className="absolute -top-24 left-1/3 h-64 w-[38rem] -translate-x-1/2 rounded-full opacity-80"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(20, 69, 61, 0.065) 0%, rgba(20, 69, 61, 0.015) 48%, rgba(255, 255, 255, 0) 72%)',
          }}
        />
      )}

      {/* Calibrated automotive studio drafting grid with soft radial vignette */}
      <svg
        className="absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id={gridId}
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke={isDark ? '#FFFFFF' : '#14453D'}
              strokeOpacity={
                isDark
                  ? variant === 'compact'
                    ? '0.035'
                    : '0.05'
                  : variant === 'compact'
                    ? '0.045'
                    : '0.06'
              }
              strokeWidth="1"
            />
            <circle
              cx="0"
              cy="0"
              r="1.1"
              fill={isDark ? '#10B981' : '#14453D'}
              fillOpacity={isDark ? '0.22' : '0.12'}
            />
          </pattern>
          <radialGradient id={radialId} cx="50%" cy="40%" r="66%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="68%" stopColor="white" stopOpacity="0.42" />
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

      {/* Kinetic architectural studio light sweep (GPU-only transform) */}
      {variant === 'showroom' && (
        <div
          className="showroom-sweep-beam absolute -inset-y-8 left-0 w-72"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.065) 45%, rgba(255,90,31,0.08) 58%, rgba(16,185,129,0.06) 72%, rgba(255,255,255,0) 100%)'
              : 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.68) 48%, rgba(215,234,228,0.22) 64%, rgba(255,255,255,0) 100%)',
          }}
        />
      )}

      {/* Illuminated right-side technical fastback drafting blueprint (desktop showroom) */}
      {variant === 'showroom' && (
        <svg
          viewBox="0 0 340 130"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`absolute right-4 bottom-0 hidden h-[116px] w-[304px] lg:block xl:right-10 ${
            isDark ? 'opacity-30' : 'opacity-[0.16]'
          }`}
        >
          {/* Drafting baseline & wheelbase dimension calipers */}
          <line
            x1="14"
            y1="108"
            x2="324"
            y2="108"
            stroke={isDark ? '#10B981' : '#14453D'}
            strokeOpacity={isDark ? '0.55' : '0.8'}
            strokeWidth="0.9"
            strokeDasharray="3 4"
          />
          <line
            x1="92"
            y1="101"
            x2="92"
            y2="116"
            stroke={isDark ? '#94A3B8' : '#14453D'}
            strokeWidth="0.85"
          />
          <line
            x1="244"
            y1="101"
            x2="244"
            y2="116"
            stroke={isDark ? '#94A3B8' : '#14453D'}
            strokeWidth="0.85"
          />
          {/* Sculpted fastback contour */}
          <path
            d="M 40 90 C 34 89 33 83 36 75 L 41 61 C 46 49 69 38 96 33 L 171 32 C 183 32 192 37 201 44 L 227 57 L 286 63 C 296 65 301 72 301 80 L 298 90 L 265 90 C 264 76 256 67 244 67 C 232 67 224 76 223 90 L 113 90 C 112 76 104 67 92 67 C 80 67 72 76 71 90 Z"
            stroke={isDark ? '#E2E8F0' : '#14453D'}
            strokeWidth="1.2"
          />
          <path
            d="M 71 57 C 88 46 107 38 128 37 L 170 37 C 179 37 186 40 192 45 L 213 57 Z"
            stroke={isDark ? '#94A3B8' : '#14453D'}
            strokeWidth="0.9"
          />
          {/* Subtle glowing DRL & taillight signatures on dark showroom */}
          {isDark && (
            <>
              <path d="M 278 67 L 296 69.5" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M 38 66 L 52 66.5" stroke="#FF5A1F" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          <circle cx="92" cy="90" r="18" stroke={isDark ? '#E2E8F0' : '#14453D'} strokeWidth="1.1" />
          <circle cx="92" cy="90" r="10.5" stroke={isDark ? '#94A3B8' : '#14453D'} strokeWidth="0.8" strokeDasharray="2 3" />
          <circle cx="244" cy="90" r="18" stroke={isDark ? '#E2E8F0' : '#14453D'} strokeWidth="1.1" />
          <circle cx="244" cy="90" r="10.5" stroke={isDark ? '#94A3B8' : '#14453D'} strokeWidth="0.8" strokeDasharray="2 3" />
        </svg>
      )}

      {/* Architectural bottom rim line (ember-to-emerald micro-accent on obsidian) */}
      <div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background: isDark
            ? 'linear-gradient(90deg, rgba(255,90,31,0.08) 0%, rgba(255,90,31,0.45) 22%, rgba(16,185,129,0.4) 68%, rgba(255,255,255,0.08) 100%)'
            : 'linear-gradient(90deg, rgba(200,209,199,0.2) 0%, rgba(20,69,61,0.16) 35%, rgba(20,69,61,0.16) 65%, rgba(200,209,199,0.2) 100%)',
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
  theme?: HeroBackdropTheme;
  className?: string;
}

/**
 * Ready-to-use V2 Awwwards Carbon/Obsidian Automotive Showroom hero header
 * featuring the kinetic BurnoutLogo and expressive high-contrast display heading.
 */
export function ShowroomHero({
  title,
  subtitle,
  rightSlot,
  metaSlot,
  theme = 'obsidian',
  className = '',
}: ShowroomHeroProps) {
  const isDark = theme === 'obsidian';

  return (
    <HeroBackdrop
      variant="showroom"
      theme={theme}
      className={`border-b ${isDark ? 'border-white/10 text-white' : 'border-border-subtle text-ink'} ${className}`.trim()}
    >
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="group flex items-center gap-3.5">
              <BurnoutLogo variant="mark" size="lg" animated />
              <h1
                className={`text-2xl font-bold tracking-[-0.03em] sm:text-[2.125rem] sm:leading-[1.1] ${
                  isDark ? 'text-white' : 'text-ink'
                }`}
              >
                {title}
              </h1>
            </div>
            {subtitle && (
              <p
                className={`mt-3 max-w-[60ch] text-sm leading-relaxed sm:text-[15px] ${
                  isDark ? 'text-slate-300' : 'text-ink-secondary'
                }`}
              >
                {subtitle}
              </p>
            )}
            {metaSlot && <div className="mt-4">{metaSlot}</div>}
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
