export interface MiniSvgProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Bespoke Automotive Mini-SVGs (1.85px stroke matching Lucide geometry)      */
/* -------------------------------------------------------------------------- */

export function SunroofOpenableSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Car roof arch */}
      <path d="M3 17h18" />
      <path d="M4.5 17 7.5 11.5h9L19.5 17" />
      {/* Visibly tilted open sunroof panel */}
      <path d="M8.5 11.2 15.8 7.5" strokeWidth={strokeWidth + 0.35} />
      {/* Fresh air / sunlight breeze */}
      <path d="M13 4.5c.8-.6 1.8-.6 2.5 0" />
      <path d="M18.2 5.2 19.6 3.8" />
    </svg>
  );
}

export function PanoramicGlassSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Flush panoramic glass roof frame */}
      <rect x="3.5" y="7" width="17" height="10" rx="3" />
      {/* Glass sheen lines */}
      <path d="M8 14.5 12.5 9.5" />
      <path d="M13 14.5 16 11" />
    </svg>
  );
}

export function TowbarSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Rear bumper bar */}
      <path d="M3.5 7.5h6.5v5H3.5" />
      {/* Swan-neck tow hook */}
      <path d="M10 10.5h3.5a2.5 2.5 0 0 1 2.5 2.5v2a2 2 0 0 0 2 2h1" />
      {/* Tow ball */}
      <circle cx="19" cy="12" r="2.2" />
      <path d="M19 14.2V17" />
    </svg>
  );
}

export function IsofixSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Child seat backrest & base */}
      <path d="M7.5 4.5 10 14h8.5" />
      <path d="M10 14v3.5" />
      {/* Child head dot */}
      <circle cx="13.5" cy="7.5" r="2.2" />
      {/* ISOFIX anchor bar & bracket */}
      <path d="M4.5 17.5h15" />
      <circle cx="8" cy="17.5" r="1.4" />
      <circle cx="16" cy="17.5" r="1.4" />
    </svg>
  );
}

export function HeatPumpSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Thermal exchange loop */}
      <path d="M12 3.5a8.5 8.5 0 1 0 7.4 4.3" />
      <path d="M19.5 3.8v4.2h-4.2" />
      {/* Heat waves inside */}
      <path d="M9.2 15c-.8-1 .8-2 0-3" />
      <path d="M12.2 15c-.8-1 .8-2 0-3" />
      <path d="M15.2 15c-.8-1 .8-2 0-3" />
    </svg>
  );
}

export function Camera360Svg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* 360 orbital ring */}
      <ellipse cx="12" cy="12" rx="9.5" ry="6.2" strokeDasharray="3.2 2.4" />
      {/* Top-down compact car capsule */}
      <rect x="8.8" y="6.2" width="6.4" height="11.6" rx="2.6" />
      <path d="M9.6 9.5h4.8" />
      <path d="M9.8 14.8h4.4" />
    </svg>
  );
}

export function TrunkSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Open rear trunk compartment */}
      <path d="M3.5 18h17" />
      <path d="M5 18v-6.5l2.5-4.5h5" />
      <path d="M12.5 7 18.5 4.2" />
      {/* Luggage box inside trunk */}
      <rect x="9.5" y="11" width="7.5" height="7" rx="1.2" />
      <path d="M12 11V9.5h2.5V11" />
    </svg>
  );
}

export function FrunkSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Popped front hood */}
      <path d="M3.5 18h17" />
      <path d="M19 18v-5.5l-3.5-5H12" />
      <path d="M12 7.5 5 5.2" />
      {/* Compact frunk cable bag */}
      <rect x="6.5" y="12" width="6.5" height="6" rx="1.2" />
    </svg>
  );
}

export function PowerTailgateSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Car rear */}
      <path d="M3.5 17.5h12.5" />
      <path d="M5 17.5v-5.5l2.8-4.5h5.2" />
      {/* Lifting tailgate */}
      <path d="M13 7.5 19.5 4.8" />
      {/* Electric up/down arrow */}
      <path d="M19 11.5v5.5" />
      <path d="M16.8 13.7 19 11.5l2.2 2.2" />
    </svg>
  );
}

export function HeatedSteeringSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="13.5" r="7" />
      <circle cx="12" cy="13.5" r="1.8" />
      <path d="M5.5 12.5h4.7" />
      <path d="M13.8 12.5h4.7" />
      <path d="M12 15.3v5.2" />
      {/* Heat waves above rim */}
      <path d="M9.5 4.8c-.6-.7.6-1.4 0-2.1" />
      <path d="M14.5 4.8c-.6-.7.6-1.4 0-2.1" />
    </svg>
  );
}

export function HeatedSeatSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Car seat contour */}
      <path d="M6.5 6.5 9 16.5h9.5" />
      <path d="M8.5 19.5h9" />
      {/* Rising heat waves */}
      <path d="M12.5 13c-.7-1 .7-2 0-3" />
      <path d="M15.8 13c-.7-1 .7-2 0-3" />
    </svg>
  );
}

export function VentilatedSeatSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Car seat contour */}
      <path d="M6.5 6.5 9 16.5h9.5" />
      {/* Cool airflow lines */}
      <path d="M12.5 9.5h5.5" />
      <path d="M13.5 12.5h6" />
      <path d="M16.5 7.5 18.5 9.5 16.5 11.5" />
    </svg>
  );
}
