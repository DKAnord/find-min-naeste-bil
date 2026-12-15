import { useId } from 'react';
import './visuals.css';

export type BurnoutLogoVariant = 'mark' | 'badge';
export type BurnoutLogoSize = 'sm' | 'md' | 'lg' | 'xl';

export interface BurnoutLogoProps {
  /** 'mark' = wide dynamic tire+flame emblem; 'badge' = obsidian squircle app icon. */
  variant?: BurnoutLogoVariant;
  /** Visual size preset. */
  size?: BurnoutLogoSize;
  /** Enables subtle ambient flame breathing (always pauses on prefers-reduced-motion). */
  animated?: boolean;
  /** Accessible label when used as a standalone brand mark; omit for decorative use. */
  label?: string;
  className?: string;
}

const MARK_SIZE: Record<BurnoutLogoSize, string> = {
  sm: 'h-8 w-auto',
  md: 'h-10 w-auto',
  lg: 'h-12 w-auto',
  xl: 'h-16 w-auto',
};

const BADGE_SIZE: Record<BurnoutLogoSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

/**
 * Iconic performance-tire burnout & flame SVG logo for "Find Ronni's næste bil".
 * Hover triggers smooth 5-spoke rim spin and kinetic flame flicker (respects prefers-reduced-motion).
 */
export function BurnoutLogo({
  variant = 'mark',
  size = 'md',
  animated = true,
  label,
  className = '',
}: BurnoutLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `bo-bg-${uid}`;
  const glowId = `bo-glow-${uid}`;
  const outerFlameId = `bo-fo-${uid}`;
  const midFlameId = `bo-fm-${uid}`;
  const coreFlameId = `bo-fc-${uid}`;
  const skidId = `bo-skid-${uid}`;
  const rimId = `bo-rim-${uid}`;

  if (variant === 'badge') {
    return (
      <span
        className={`burnout-logo-root inline-flex shrink-0 select-none items-center justify-center ${
          animated ? 'burnout-logo-ambient' : ''
        } ${BADGE_SIZE[size]} ${className}`.trim()}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full overflow-visible"
          role={label ? 'img' : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#161E29" />
              <stop offset="100%" stopColor="#090C10" />
            </linearGradient>
            <radialGradient id={glowId} cx="30%" cy="76%" r="58%">
              <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#0B0F14" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={outerFlameId} x1="36" y1="46" x2="6" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF3D00" />
              <stop offset="52%" stopColor="#FF5A1F" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <linearGradient id={coreFlameId} x1="35" y1="45" x2="15" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="45%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#FB923C" />
            </linearGradient>
            <linearGradient id={skidId} x1="42" y1="49" x2="7" y2="49" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#F59E0B" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={rimId} x1="31" y1="22" x2="51" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="50%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>

          <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
          <rect width="64" height="64" rx="16" fill={`url(#${glowId})`} />
          <rect
            x="0.75"
            y="0.75"
            width="62.5"
            height="62.5"
            rx="15.25"
            stroke="#FFFFFF"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />

          {/* Smoke plume */}
          <path
            d="M26 24C21 20 15 21 12 16C16 14 23 15 28 20"
            stroke="#94A3B8"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Heated asphalt burnout track */}
          <path d="M43 49.5H8" stroke={`url(#${skidId})`} strokeWidth="2.6" strokeLinecap="round" />

          {/* Kinetic flame tongues */}
          <g className="burnout-flame-group">
            <path
              d="M36 47.5C27.5 48.2 18.5 46.5 9.5 41.2C14.8 39.2 17 36.2 7 32.5C15.5 31.8 21 33.2 25 29.8C21 26.8 16.5 26 12.2 25.4C20.5 22.8 29 26.8 33.5 34.5L36 47.5Z"
              fill={`url(#${outerFlameId})`}
            />
            <path
              d="M35.2 46.5C29.2 46.5 23 44.5 16.2 40.5C20.2 39 22 36.8 16.8 34.6C22.8 34.4 27 35.8 30.8 34.5L35.2 46.5Z"
              fill={`url(#${coreFlameId})`}
            />
            <circle cx="10.5" cy="21" r="1.35" fill="#FDE047" className="burnout-spark" />
            <circle cx="15.5" cy="17.5" r="1" fill="#FF5A1F" className="burnout-spark" />
          </g>

          {/* Rotational speed arcs */}
          <path
            d="M35.5 15.2A18.5 18.5 0 0 1 56.5 25.5"
            stroke="#F8FAFC"
            strokeOpacity="0.48"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M43 13.5A20.5 20.5 0 0 1 58.2 22"
            stroke="#FF5A1F"
            strokeOpacity="0.75"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Tire carcass & notched tread */}
          <circle cx="41.5" cy="33.5" r="14.5" fill="#0E131A" stroke="#334155" strokeWidth="1.4" />
          <circle
            cx="41.5"
            cy="33.5"
            r="14.5"
            stroke="#090C10"
            strokeWidth="2.2"
            strokeDasharray="2.4 2.4"
          />
          <circle cx="41.5" cy="33.5" r="9.2" fill="#18202B" />
          <path
            d="M34.2 38.2A8.8 8.8 0 0 1 33.2 31.2"
            stroke="#FF5A1F"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Spinning 5-spoke alloy rim */}
          <g className="burnout-rim-spin" style={{ transformOrigin: '41.5px 33.5px' }}>
            <circle cx="41.5" cy="33.5" r="9.2" stroke={`url(#${rimId})`} strokeWidth="1.75" />
            <g stroke={`url(#${rimId})`} strokeWidth="1.6" strokeLinecap="round">
              <line x1="41.5" y1="30.5" x2="41.5" y2="24.8" />
              <line x1="44.3" y1="32.6" x2="49.7" y2="30.8" />
              <line x1="43.3" y1="35.9" x2="46.6" y2="40.5" />
              <line x1="39.7" y1="35.9" x2="36.4" y2="40.5" />
              <line x1="38.7" y1="32.6" x2="33.3" y2="30.8" />
            </g>
            <circle cx="41.5" cy="33.5" r="2.7" fill="#0E131A" stroke="#F8FAFC" strokeWidth="1.2" />
          </g>
        </svg>
      </span>
    );
  }

  // Landscape wide performance mark (ideal for Hero & Navbar)
  return (
    <span
      className={`burnout-logo-root inline-flex shrink-0 select-none items-center justify-center ${
        animated ? 'burnout-logo-ambient' : ''
      } ${MARK_SIZE[size]} ${className}`.trim()}
    >
      <svg
        viewBox="0 0 96 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto overflow-visible"
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        <defs>
          <radialGradient id={glowId} cx="46%" cy="80%" r="54%">
            <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.44" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={outerFlameId} x1="60" y1="47" x2="8" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF3D00" />
            <stop offset="48%" stopColor="#FF5A1F" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id={midFlameId} x1="58" y1="46" x2="18" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="60%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
          <linearGradient id={coreFlameId} x1="57" y1="46" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#FBBF24" />
          </linearGradient>
          <linearGradient id={skidId} x1="72" y1="49" x2="4" y2="49" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.65" />
            <stop offset="78%" stopColor="#64748B" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#64748B" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={rimId} x1="54" y1="14" x2="80" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        {/* Ambient ember glow under burnout contact zone */}
        <ellipse cx="44" cy="44" rx="34" ry="12" fill={`url(#${glowId})`} />

        {/* Stylized smoke trails drifting above the flames */}
        <path
          d="M46 18.5C38 13.5 29 14.5 22 9.5C28 7.5 38 8.5 46 14"
          stroke="#94A3B8"
          strokeOpacity="0.36"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M36 22.5C28 19.5 19 20.5 12 17"
          stroke="#CBD5E1"
          strokeOpacity="0.22"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Twin asphalt rubber burnout tracks */}
        <path d="M72 49.5H6" stroke={`url(#${skidId})`} strokeWidth="2.8" strokeLinecap="round" />
        <path
          d="M66 52.8H16"
          stroke={`url(#${skidId})`}
          strokeOpacity="0.45"
          strokeWidth="1.35"
          strokeLinecap="round"
        />

        {/* Stylized roaring burnout flames erupting from rear of tire */}
        <g className="burnout-flame-group">
          {/* Outer ember flame */}
          <path
            d="M59 47.5C47 48.6 31 46.8 14 40.5C22 38.2 26 34.4 9 29.8C22.5 28.6 31.5 30.8 38.5 26.8C32.5 22.8 25.5 21.6 18 20.8C31.5 17 45 21.8 53 31.5L59 47.5Z"
            fill={`url(#${outerFlameId})`}
          />
          {/* Mid molten amber flame */}
          <path
            d="M57.5 46.8C48.5 47.2 36.5 45.2 24 40C30.5 38.2 33 35.4 23 32.5C33.5 32 41 33.8 46.5 31.2C44 28.5 40 27.2 36.2 26.5C45 25.2 52 29.2 55.5 36.5L57.5 46.8Z"
            fill={`url(#${midFlameId})`}
          />
          {/* White-hot friction core */}
          <path
            d="M57 46.5C50.5 46.5 43.5 45 36.5 41.8C41.8 40.6 44.5 38.8 42.5 36.8C48 37.2 52.5 38.8 55.5 41.5L57 46.5Z"
            fill={`url(#${coreFlameId})`}
          />
          {/* Flying kinetic ember sparks */}
          <path d="M13 15.5L8 13.5" stroke="#FDE047" strokeWidth="1.7" strokeLinecap="round" className="burnout-spark" />
          <path d="M9.5 36.5L4 35.5" stroke="#FF5A1F" strokeWidth="1.6" strokeLinecap="round" className="burnout-spark" />
          <circle cx="19.5" cy="12" r="1.4" fill="#FB923C" className="burnout-spark" />
        </g>

        {/* High-velocity motion arcs around tire */}
        <path
          d="M59 8.5A22 22 0 0 1 88.5 20"
          stroke="#F8FAFC"
          strokeOpacity="0.52"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M68 5.2A25 25 0 0 1 91.2 16.5"
          stroke="#FF5A1F"
          strokeOpacity="0.82"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Performance tire carcass + sculpted notched tread */}
        <circle cx="67.5" cy="29.5" r="18.5" fill="#0D1219" stroke="#334155" strokeWidth="1.6" />
        <circle
          cx="67.5"
          cy="29.5"
          r="18.5"
          stroke="#070A0E"
          strokeWidth="2.8"
          strokeDasharray="3 2.8"
        />
        <circle
          cx="67.5"
          cy="29.5"
          r="15.2"
          stroke="#1E293B"
          strokeWidth="1"
        />

        {/* Brake rotor + glowing ember performance caliper */}
        <circle cx="67.5" cy="29.5" r="11.6" fill="#151D27" />
        <circle
          cx="67.5"
          cy="29.5"
          r="8.4"
          stroke="#475569"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <path
          d="M58.4 35.4A11 11 0 0 1 57.1 26.8"
          stroke="#FF5A1F"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Spinning 5-spoke split titanium alloy rim */}
        <g className="burnout-rim-spin" style={{ transformOrigin: '67.5px 29.5px' }}>
          <circle cx="67.5" cy="29.5" r="11.6" stroke={`url(#${rimId})`} strokeWidth="2" />
          {[0, 72, 144, 216, 288].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const x1 = 67.5 + Math.cos(rad) * 3.8;
            const y1 = 29.5 + Math.sin(rad) * 3.8;
            const x2 = 67.5 + Math.cos(rad) * 11.1;
            const y2 = 29.5 + Math.sin(rad) * 11.1;
            return (
              <line
                key={deg}
                x1={x1.toFixed(2)}
                y1={y1.toFixed(2)}
                x2={x2.toFixed(2)}
                y2={y2.toFixed(2)}
                stroke={`url(#${rimId})`}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            );
          })}
          <circle cx="67.5" cy="29.5" r="3.4" fill="#0D1219" stroke="#F8FAFC" strokeWidth="1.35" />
          <circle cx="67.5" cy="29.5" r="1.2" fill="#FF5A1F" />
        </g>
      </svg>
    </span>
  );
}
