import type { ComponentType } from 'react';
import {
  Armchair,
  ArrowUpFromLine,
  ArrowUpToLine,
  Award,
  Banknote,
  BatteryCharging,
  BatteryFull,
  Calendar,
  Car,
  Compass,
  Droplets,
  Eye,
  Flame,
  Fuel,
  Gauge,
  GitCommitHorizontal,
  KeyRound,
  Maximize2,
  Navigation,
  Plug,
  PlugZap,
  Radar,
  Radio,
  Receipt,
  RefreshCw,
  Route,
  Ruler,
  ScanEye,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  ThermometerSun,
  Timer,
  TimerReset,
  Users,
  Video,
  Volume2,
  VolumeX,
  Waypoints,
  Wind,
  Zap,
} from 'lucide-react';
import type { CriterionCategory, CriterionId } from '../../types/criteria';

export type KnownCriterionIconId =
  | CriterionId
  | 'brand'
  | 'batteryWarrantyYears'
  | 'heatedWindshield'
  | 'onePedalDrive'
  | 'premiumAudio'
  | 'interiorMaterial'
  | 'energyConsumptionWhKm';

export type CriterionIconTone = 'auto' | 'current' | 'light' | 'dark';

export interface CriterionIconProps {
  /** Any CriterionId (all 51+) plus upcoming criteria like 'brand' or 'batteryWarrantyYears'. */
  criterionId: KnownCriterionIconId | (string & {});
  /** Icon pixel size (default 15). */
  size?: number;
  /** Wraps icon in a color-coded squircle mini-badge for menus, chips, and tilvalg boxes. */
  withBadge?: boolean;
  /** 'auto' = semantic category color, 'current' = inherit text color, 'light'/'dark' = surface optimized. */
  tone?: CriterionIconTone;
  className?: string;
}

interface MiniSvgProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Bespoke Automotive Mini-SVGs (1.85px stroke matching Lucide geometry)      */
/* -------------------------------------------------------------------------- */

function SunroofOpenableSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function PanoramicGlassSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function TowbarSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function IsofixSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function HeatPumpSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function Camera360Svg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function TrunkSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function FrunkSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function PowerTailgateSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function HeatedSteeringSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function HeatedSeatSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

function VentilatedSeatSvg({ size = 16, strokeWidth = 1.85, className = '' }: MiniSvgProps) {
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

/* -------------------------------------------------------------------------- */
/* Color-Coded Semantic Registry (58 criteria covered + safe fallback)        */
/* -------------------------------------------------------------------------- */

type PaletteKey = 'emerald' | 'sky' | 'amber' | 'violet' | 'ember' | 'slate';

interface CriterionVisualMeta {
  Icon: ComponentType<MiniSvgProps>;
  palette: PaletteKey;
}

const PALETTE_CLASSES: Record<
  PaletteKey,
  { icon: string; iconDark: string; badge: string; badgeDark: string }
> = {
  emerald: {
    icon: 'text-[#059669]',
    iconDark: 'text-[#34D399]',
    badge: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]/70',
    badgeDark: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/30',
  },
  sky: {
    icon: 'text-[#0284C7]',
    iconDark: 'text-[#38BDF8]',
    badge: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]/80',
    badgeDark: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/30',
  },
  amber: {
    icon: 'text-[#D97706]',
    iconDark: 'text-[#FBBF24]',
    badge: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]/85',
    badgeDark: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/30',
  },
  ember: {
    icon: 'text-[#EA580C]',
    iconDark: 'text-[#FF7849]',
    badge: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]/85',
    badgeDark: 'bg-[#FF5A1F]/16 text-[#FF7849] border-[#FF5A1F]/35',
  },
  violet: {
    icon: 'text-[#6366F1]',
    iconDark: 'text-[#818CF8]',
    badge: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]/80',
    badgeDark: 'bg-[#818CF8]/15 text-[#A5B4FC] border-[#818CF8]/30',
  },
  slate: {
    icon: 'text-[#475569]',
    iconDark: 'text-[#CBD5E1]',
    badge: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]/80',
    badgeDark: 'bg-white/10 text-[#CBD5E1] border-white/15',
  },
};

const CRITERION_ICON_MAP: Record<string, CriterionVisualMeta> = {
  // Drivmiddel & Energi
  fuelType: { Icon: Fuel, palette: 'emerald' },
  wltpRangeKm: { Icon: Route, palette: 'emerald' },
  realWorldRangeKm: { Icon: Navigation, palette: 'emerald' },
  dcChargeKw: { Icon: Zap, palette: 'amber' },
  dc10to80Min: { Icon: Timer, palette: 'amber' },
  acChargeKw: { Icon: PlugZap, palette: 'emerald' },
  heatPump: { Icon: HeatPumpSvg, palette: 'emerald' },
  batteryPreconditioning: { Icon: BatteryCharging, palette: 'emerald' },
  v2l: { Icon: Plug, palette: 'emerald' },
  fuelConsumptionKmL: { Icon: Droplets, palette: 'sky' },
  energyConsumptionWhKm: { Icon: Gauge, palette: 'emerald' },

  // Plads & Praktik
  bodyType: { Icon: Car, palette: 'sky' },
  seats: { Icon: Users, palette: 'sky' },
  trunkLiters: { Icon: TrunkSvg, palette: 'sky' },
  trunkMaxLiters: { Icon: Maximize2, palette: 'sky' },
  frunkLiters: { Icon: FrunkSvg, palette: 'sky' },
  isofixCount: { Icon: IsofixSvg, palette: 'sky' },
  towWeightKg: { Icon: TowbarSvg, palette: 'ember' },
  towbarFactory: { Icon: TowbarSvg, palette: 'ember' },
  roofLoadKg: { Icon: ArrowUpToLine, palette: 'sky' },
  lengthMm: { Icon: Ruler, palette: 'slate' },

  // Komfort & Udstyr
  sunroofOpenable: { Icon: SunroofOpenableSvg, palette: 'amber' },
  panoramicFixedGlass: { Icon: PanoramicGlassSvg, palette: 'sky' },
  heatedSeatsFront: { Icon: HeatedSeatSvg, palette: 'ember' },
  heatedSeatsRear: { Icon: HeatedSeatSvg, palette: 'ember' },
  heatedSteeringWheel: { Icon: HeatedSteeringSvg, palette: 'ember' },
  ventilatedSeats: { Icon: VentilatedSeatSvg, palette: 'sky' },
  powerTailgate: { Icon: PowerTailgateSvg, palette: 'amber' },
  keylessEntry: { Icon: KeyRound, palette: 'amber' },
  wirelessCarPlayAndroidAuto: { Icon: Smartphone, palette: 'violet' },
  memorySeats: { Icon: Armchair, palette: 'amber' },
  threeZoneClimate: { Icon: Wind, palette: 'sky' },
  appRemoteClimate: { Icon: ThermometerSun, palette: 'ember' },
  quietCabin: { Icon: VolumeX, palette: 'slate' },
  highSeatingPosition: { Icon: ArrowUpFromLine, palette: 'sky' },
  heatedWindshield: { Icon: Flame, palette: 'ember' },
  premiumAudio: { Icon: Volume2, palette: 'violet' },
  interiorMaterial: { Icon: Armchair, palette: 'amber' },

  // Kørsel & Sikkerhed
  drivetrain: { Icon: Compass, palette: 'violet' },
  automaticTransmission: { Icon: GitCommitHorizontal, palette: 'slate' },
  powerHp: { Icon: Flame, palette: 'ember' },
  zeroToHundredSec: { Icon: TimerReset, palette: 'ember' },
  euroNcapStars: { Icon: ShieldCheck, palette: 'emerald' },
  adaptiveCruiseControl: { Icon: Radar, palette: 'violet' },
  laneCentering: { Icon: Waypoints, palette: 'violet' },
  blindSpotMonitor: { Icon: Eye, palette: 'violet' },
  rearCamera: { Icon: Video, palette: 'violet' },
  camera360: { Icon: Camera360Svg, palette: 'violet' },
  parkingSensors: { Icon: Radio, palette: 'violet' },
  matrixLed: { Icon: Sparkles, palette: 'amber' },
  headUpDisplay: { Icon: ScanEye, palette: 'violet' },
  onePedalDrive: { Icon: RefreshCw, palette: 'emerald' },

  // Økonomi & Tryghed
  maxPriceDkk: { Icon: Banknote, palette: 'emerald' },
  warrantyYears: { Icon: Shield, palette: 'emerald' },
  batteryWarrantyYears: { Icon: BatteryFull, palette: 'emerald' },
  monthlyOwnerTaxDkk: { Icon: Receipt, palette: 'amber' },
  minYear: { Icon: Calendar, palette: 'slate' },
  brand: { Icon: Award, palette: 'amber' },
};

const CATEGORY_ICON_MAP: Record<CriterionCategory, CriterionVisualMeta> = {
  drivmiddel: { Icon: Zap, palette: 'emerald' },
  plads: { Icon: TrunkSvg, palette: 'sky' },
  komfort: { Icon: SunroofOpenableSvg, palette: 'amber' },
  koersel: { Icon: ShieldCheck, palette: 'violet' },
  oekonomi: { Icon: Banknote, palette: 'ember' },
};

/**
 * Renders a crisp, color-coded mini icon for every criterion & optional package.
 * Covers all 51 current CriterionIds + upcoming criteria ('brand', 'batteryWarrantyYears', etc.).
 */
export function CriterionIcon({
  criterionId,
  size = 15,
  withBadge = false,
  tone = 'auto',
  className = '',
}: CriterionIconProps) {
  const meta = CRITERION_ICON_MAP[criterionId] ?? {
    Icon: SlidersHorizontal,
    palette: 'slate' as PaletteKey,
  };
  const palette = PALETTE_CLASSES[meta.palette];
  const IconComp = meta.Icon;

  if (withBadge) {
    const badgeToneClass =
      tone === 'dark'
        ? palette.badgeDark
        : tone === 'current'
          ? 'bg-current/10 text-current border-current/20'
          : palette.badge;
    const boxPx = Math.max(22, size + 9);
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-[7px] border ${badgeToneClass} ${className}`.trim()}
        style={{ width: boxPx, height: boxPx }}
        aria-hidden="true"
      >
        <IconComp size={size} strokeWidth={1.9} />
      </span>
    );
  }

  const colorClass =
    tone === 'current'
      ? ''
      : tone === 'dark'
        ? palette.iconDark
        : palette.icon;

  return (
    <IconComp
      size={size}
      strokeWidth={1.9}
      className={`shrink-0 ${colorClass} ${className}`.trim()}
    />
  );
}

export interface CategoryIconProps {
  category: CriterionCategory;
  size?: number;
  withBadge?: boolean;
  tone?: CriterionIconTone;
  className?: string;
}

/**
 * Renders the matching color-coded header icon for one of the 5 criteria categories.
 */
export function CategoryIcon({
  category,
  size = 16,
  withBadge = true,
  tone = 'auto',
  className = '',
}: CategoryIconProps) {
  const meta = CATEGORY_ICON_MAP[category];
  const palette = PALETTE_CLASSES[meta.palette];
  const IconComp = meta.Icon;

  if (withBadge) {
    const badgeClass =
      tone === 'dark'
        ? palette.badgeDark
        : tone === 'current'
          ? 'bg-current/10 text-current border-current/20'
          : palette.badge;
    const boxPx = Math.max(26, size + 10);
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-[8px] border ${badgeClass} ${className}`.trim()}
        style={{ width: boxPx, height: boxPx }}
        aria-hidden="true"
      >
        <IconComp size={size} strokeWidth={1.9} />
      </span>
    );
  }

  const colorClass =
    tone === 'current'
      ? ''
      : tone === 'dark'
        ? palette.iconDark
        : palette.icon;

  return (
    <IconComp
      size={size}
      strokeWidth={1.9}
      className={`shrink-0 ${colorClass} ${className}`.trim()}
    />
  );
}
