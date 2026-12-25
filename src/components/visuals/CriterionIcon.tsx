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
import {
  Camera360Svg,
  FrunkSvg,
  HeatedSeatSvg,
  HeatedSteeringSvg,
  HeatPumpSvg,
  IsofixSvg,
  PanoramicGlassSvg,
  PowerTailgateSvg,
  SunroofOpenableSvg,
  TowbarSvg,
  TrunkSvg,
  VentilatedSeatSvg,
  type MiniSvgProps,
} from './CriterionMiniSvgs';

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
