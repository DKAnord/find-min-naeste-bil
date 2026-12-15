import { useId } from 'react';
import type { BodySilhouette, CarTrim, FuelType } from '../../types/car';
import './visuals.css';

export type CarSilhouetteSize = 'sm' | 'md' | 'lg' | 'fluid';

export interface CarSilhouetteProps {
  /** Vehicle body profile silhouette (supports all BodyType values + 'fastback'). */
  silhouette: BodySilhouette;
  /** Drives subtle studio floor light & powertrain accent color. */
  fuelType: FuelType;
  /** Muted hex paint color (e.g. car.imageAccentColor). Defaults to Nordic mineral slate. */
  accentColor?: string;
  /** Renders a visibly tilted openable glass sunroof above the roofline. */
  hasOpenableSunroof?: boolean;
  /** Renders a flush tinted panoramic glass roof when openable sunroof is not shown. */
  hasPanoramicGlass?: boolean;
  /** Subtle indicator tint when openable sunroof is an optional upgrade rather than standard. */
  sunroofOptional?: boolean;
  /** Preset size or 'fluid' to fill parent width responsively. */
  size?: CarSilhouetteSize;
  /** Highlights the studio floor pedestal (e.g. pinned for compare or focused card). */
  selected?: boolean;
  /** Enables gentle studio hover micro-elevation on standalone usage. */
  interactive?: boolean;
  /** Accessible description when used as meaningful content; omit for decorative use. */
  label?: string;
  className?: string;
}

/**
 * Convenience helper so result cards & drawers can bind a CarTrim directly:
 * `<CarSilhouette {...extractCarVisualProps(car)} />`
 */
export function extractCarVisualProps(
  car: CarTrim,
): Pick<
  CarSilhouetteProps,
  | 'silhouette'
  | 'fuelType'
  | 'accentColor'
  | 'hasOpenableSunroof'
  | 'hasPanoramicGlass'
  | 'sunroofOptional'
> {
  const sunroofStatus = car.features.sunroofOpenable?.status;
  const panoStatus = car.features.panoramicFixedGlass?.status;
  const hasOpenableSunroof =
    sunroofStatus === 'standard' || sunroofStatus === 'optional';
  const hasPanoramicGlass =
    !hasOpenableSunroof &&
    (panoStatus === 'standard' || panoStatus === 'optional');

  return {
    silhouette: car.bodySilhouette ?? car.bodyType,
    fuelType: car.fuelType,
    accentColor: car.imageAccentColor,
    hasOpenableSunroof,
    hasPanoramicGlass,
    sunroofOptional: sunroofStatus === 'optional',
  };
}

interface SilhouetteGeometry {
  bodyPath: string;
  glassPath: string;
  pillarLines: ReadonlyArray<{ x1: number; y1: number; x2: number; y2: number }>;
  creasePath: string;
  rockerPath: string;
  headlightPath: string;
  taillightPath: string;
  roofRailPath?: string;
  sunroof: { x1: number; y1: number; x2: number; y2: number };
  panoPath: string;
  rearWheel: { cx: number; cy: number; r: number };
  frontWheel: { cx: number; cy: number; r: number };
  shadow: { cx: number; rx: number };
}

const SILHOUETTES: Record<BodySilhouette, SilhouetteGeometry> = {
  suv: {
    bodyPath:
      'M 34 74 C 29 73 27 68 28 61 L 31 45 C 33 38 39 30 48 26 L 148 25 C 156 25 162 28 168 33 L 188 45 L 238 49 C 246 50 251 56 252 64 L 251 73 C 250 76 247 77 242 77 L 224 77 C 223 64 214 55 202 55 C 190 55 181 64 180 77 L 98 77 C 97 64 88 55 76 55 C 64 55 55 64 54 77 L 38 77 C 35 77 34 76 34 74 Z',
    glassPath:
      'M 49 30 L 145 29 C 151 29 156 31 160 35 L 176 46 L 43 45 C 44 38 46 33 49 30 Z',
    pillarLines: [
      { x1: 114, y1: 29, x2: 112, y2: 46 },
      { x1: 72, y1: 29.5, x2: 67, y2: 45.5 },
    ],
    creasePath: 'M 38 51 Q 136 47 244 53',
    rockerPath: 'M 99 74 L 179 74',
    headlightPath: 'M 235 53 L 249 55 L 247 59 L 234 57 Z',
    taillightPath: 'M 29 48 L 39 48.5 L 38 52.5 L 28.5 52 Z',
    roofRailPath: 'M 54 23.2 L 146 23.2',
    sunroof: { x1: 86, y1: 25, x2: 140, y2: 25 },
    panoPath: 'M 64 25.4 L 144 25.4',
    rearWheel: { cx: 76, cy: 74.5, r: 17.5 },
    frontWheel: { cx: 202, cy: 74.5, r: 17.5 },
    shadow: { cx: 140, rx: 114 },
  },
  stationcar: {
    bodyPath:
      'M 28 75 C 24 74 23 69 25 62 L 30 48 C 33 40 39 33 48 31 L 146 30 C 154 30 160 33 167 38 L 187 48 L 244 53 C 252 54 256 60 256 67 L 254 74 C 253 77 250 78 245 78 L 228 78 C 227 66 219 58 208 58 C 197 58 189 66 188 78 L 96 78 C 95 66 87 58 76 58 C 65 58 57 66 56 78 L 33 78 C 30 78 28 77 28 75 Z',
    glassPath:
      'M 50 34.5 L 144 33.5 C 150 33.5 156 36 161 40 L 177 49 L 40 48.5 C 42 42 45 37 50 34.5 Z',
    pillarLines: [
      { x1: 116, y1: 33.5, x2: 113, y2: 49 },
      { x1: 76, y1: 34, x2: 71, y2: 49 },
    ],
    creasePath: 'M 32 54 Q 140 50 248 57',
    rockerPath: 'M 98 75.5 L 186 75.5',
    headlightPath: 'M 238 56.5 L 253 58.5 L 251 62 L 237 60 Z',
    taillightPath: 'M 25 53 L 38 53.5 L 36.5 57 L 24.5 56.5 Z',
    roofRailPath: 'M 54 28.5 L 142 28.5',
    sunroof: { x1: 88, y1: 30, x2: 140, y2: 30 },
    panoPath: 'M 64 30.4 L 142 30.4',
    rearWheel: { cx: 76, cy: 76.5, r: 15.5 },
    frontWheel: { cx: 208, cy: 76.5, r: 15.5 },
    shadow: { cx: 140, rx: 118 },
  },
  hatchback: {
    bodyPath:
      'M 45 75 C 41 74 40 69 42 62 L 46 47 C 49 39 56 32 64 30 L 146 30 C 154 30 160 33 166 38 L 185 48 L 234 53 C 241 54 246 60 246 67 L 244 74 C 243 77 240 78 235 78 L 222 78 C 221 66 213 58 202 58 C 191 58 183 66 182 78 L 102 78 C 101 66 93 58 82 58 C 71 58 63 66 62 78 L 50 78 C 47 78 45 77 45 75 Z',
    glassPath:
      'M 64 34 L 143 33.5 C 149 33.5 155 36 160 40 L 176 49 L 56 48.5 C 58 42 60 36.5 64 34 Z',
    pillarLines: [{ x1: 118, y1: 33.5, x2: 115, y2: 49 }],
    creasePath: 'M 47 54 Q 142 50 238 57',
    rockerPath: 'M 104 75.5 L 180 75.5',
    headlightPath: 'M 228 56.5 L 243 58.5 L 241 62 L 227 60 Z',
    taillightPath: 'M 42 51.5 L 54 52.5 L 52.5 56 L 41.5 55 Z',
    sunroof: { x1: 92, y1: 30, x2: 140, y2: 30 },
    panoPath: 'M 74 30.4 L 142 30.4',
    rearWheel: { cx: 82, cy: 76.5, r: 15.5 },
    frontWheel: { cx: 202, cy: 76.5, r: 15.5 },
    shadow: { cx: 143, rx: 106 },
  },
  sedan: {
    bodyPath:
      'M 28 75 C 25 74 24 69 26 62 L 29 52 C 30 49 34 48 40 48 L 57 47 L 78 33 C 83 30 89 29.5 96 29.5 L 146 29.5 C 154 29.5 161 33 168 38 L 188 48 L 244 53 C 252 54 256 60 256 67 L 254 74 C 253 77 250 78 245 78 L 228 78 C 227 66 219 58 208 58 C 197 58 189 66 188 78 L 95 78 C 94 66 86 58 75 58 C 64 58 56 66 55 78 L 33 78 C 30 78 28 77 28 75 Z',
    glassPath:
      'M 66 47.5 L 84 34.5 C 88 33 92 33 97 33 L 143 33 C 149 33 155 35.5 160 39.5 L 178 48.5 Z',
    pillarLines: [{ x1: 121, y1: 33, x2: 118, y2: 48.5 }],
    creasePath: 'M 32 54 Q 140 50 248 57',
    rockerPath: 'M 97 75.5 L 186 75.5',
    headlightPath: 'M 238 56.5 L 253 58.5 L 251 62 L 237 60 Z',
    taillightPath: 'M 26 53 L 40 53.5 L 39 57 L 25.5 56.5 Z',
    sunroof: { x1: 95, y1: 29.5, x2: 141, y2: 29.5 },
    panoPath: 'M 86 30 L 144 30',
    rearWheel: { cx: 75, cy: 76.5, r: 15.5 },
    frontWheel: { cx: 208, cy: 76.5, r: 15.5 },
    shadow: { cx: 141, rx: 118 },
  },
  fastback: {
    bodyPath:
      'M 30 75 C 26 74 26 68 28 61 L 31 51 C 32 48 36 46 42 45 C 58 41 72 32 88 29 L 148 28.5 C 156 28.5 164 32 171 37 L 190 47.5 L 244 52.5 C 252 53.5 256 60 256 67 L 253 74 C 252 76.5 249 77.5 244 77.5 L 228 77.5 C 227 65 219 57 208 57 C 197 57 189 65 188 77.5 L 96 77.5 C 95 65 87 57 76 57 C 65 57 57 65 56 77.5 L 35 77.5 C 32 77.5 30 76.5 30 75 Z',
    glassPath:
      'M 56 46.5 C 68 41 79 34 91 32.5 L 145 32 C 152 32 158 34.5 163 38.5 L 180 48 Z',
    pillarLines: [{ x1: 123, y1: 32, x2: 119, y2: 48 }],
    creasePath: 'M 36 53.5 Q 142 48.5 248 56.5',
    rockerPath: 'M 98 75 L 186 75',
    headlightPath: 'M 237 56 L 253 58 L 251 61.5 L 236 59.5 Z',
    taillightPath: 'M 28.5 51.5 L 43 52 L 42 55.5 L 28 55 Z',
    sunroof: { x1: 95, y1: 28.5, x2: 143, y2: 28.5 },
    panoPath: 'M 80 30.5 Q 114 28.5 148 29',
    rearWheel: { cx: 76, cy: 76, r: 16 },
    frontWheel: { cx: 208, cy: 76, r: 16 },
    shadow: { cx: 141, rx: 117 },
  },
  mpv: {
    bodyPath:
      'M 32 75 C 29 74 28 69 29 62 L 31 32 C 32 25 36 22 44 22 L 168 22 C 176 22 182 26 188 32 L 214 47 L 240 53 C 246 55 249 60 249 67 L 248 74 C 247 76.5 244 77.5 239 77.5 L 228 77.5 C 227 65 219 57 208 57 C 197 57 189 65 188 77.5 L 94 77.5 C 93 65 85 57 74 57 C 63 57 55 65 54 77.5 L 37 77.5 C 34 77.5 32 76.5 32 75 Z',
    glassPath:
      'M 39 27 L 166 26.5 C 172 26.5 177 29 182 34 L 204 47 L 38 46.5 Z',
    pillarLines: [
      { x1: 142, y1: 26.5, x2: 140, y2: 47 },
      { x1: 88, y1: 26.5, x2: 86, y2: 47 },
    ],
    creasePath: 'M 33 52.5 L 238 55.5',
    rockerPath: 'M 96 75 L 186 75',
    headlightPath: 'M 233 56.5 L 246 58.5 L 245 62.5 L 232 60.5 Z',
    taillightPath: 'M 29.5 46 L 36 46.5 L 35.5 55 L 29 54.5 Z',
    sunroof: { x1: 96, y1: 22, x2: 156, y2: 22 },
    panoPath: 'M 64 22.4 L 162 22.4',
    rearWheel: { cx: 74, cy: 76, r: 16 },
    frontWheel: { cx: 208, cy: 76, r: 16 },
    shadow: { cx: 139, rx: 112 },
  },
  bybil: {
    bodyPath:
      'M 60 76 C 56 75 55 70 57 63 L 60 46 C 62 37 68 31 76 30 L 148 30 C 156 30 162 33 167 39 L 183 50 L 216 54 C 223 55 227 61 227 68 L 225 75 C 224 77.5 221 78.5 216 78.5 L 212 78.5 C 211 67 203 60 194 60 C 185 60 177 67 176 78.5 L 108 78.5 C 107 67 99 60 90 60 C 81 60 73 67 72 78.5 L 64 78.5 C 62 78.5 60 77.5 60 76 Z',
    glassPath:
      'M 75 34.5 L 145 34 C 151 34 156 36.5 161 41 L 174 50 L 68 49.5 C 69 43 71 37 75 34.5 Z',
    pillarLines: [{ x1: 122, y1: 34, x2: 120, y2: 50 }],
    creasePath: 'M 62 55.5 Q 140 52.5 220 58',
    rockerPath: 'M 110 76 L 174 76',
    headlightPath: 'M 211 57.5 L 224 59.5 L 222.5 63 L 210 61 Z',
    taillightPath: 'M 57 51 L 66 51.5 L 65 56 L 56.5 55.5 Z',
    sunroof: { x1: 96, y1: 30, x2: 142, y2: 30 },
    panoPath: 'M 82 30.4 L 144 30.4',
    rearWheel: { cx: 90, cy: 77.5, r: 14.5 },
    frontWheel: { cx: 194, cy: 77.5, r: 14.5 },
    shadow: { cx: 141, rx: 90 },
  },
};

interface FuelPalette {
  floorGlow: string;
  floorLine: string;
  badgeBg: string;
  badgeStroke: string;
  labelDa: string;
}

const FUEL_PALETTES: Record<FuelType, FuelPalette> = {
  el: {
    floorGlow: '#1B8064',
    floorLine: '#1D5E53',
    badgeBg: '#E9F4EE',
    badgeStroke: '#16593C',
    labelDa: 'El',
  },
  phev: {
    floorGlow: '#B87214',
    floorLine: '#9E6110',
    badgeBg: '#FBF3E2',
    badgeStroke: '#844D0B',
    labelDa: 'PHEV',
  },
  hybrid: {
    floorGlow: '#B87214',
    floorLine: '#9E6110',
    badgeBg: '#FBF3E2',
    badgeStroke: '#844D0B',
    labelDa: 'Hybrid',
  },
  benzin: {
    floorGlow: '#3D5F7D',
    floorLine: '#3B5770',
    badgeBg: '#ECF2F9',
    badgeStroke: '#1E4B7A',
    labelDa: 'Benzin',
  },
  diesel: {
    floorGlow: '#485A68',
    floorLine: '#42525E',
    badgeBg: '#EFF2EE',
    badgeStroke: '#43524C',
    labelDa: 'Diesel',
  },
};

const SIZE_CLASSES: Record<CarSilhouetteSize, string> = {
  sm: 'w-28 h-[46px]',
  md: 'w-44 h-[72px]',
  lg: 'w-64 h-[104px]',
  fluid: 'w-full h-auto',
};

/**
 * Safely normalizes an optional hex paint color and generates highlight/shade stops
 * so any car.imageAccentColor renders like realistic Scandinavian metallic studio paint.
 */
function sanitizePaintHex(hex?: string): string {
  if (!hex) return '#3C525C';
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1] ?? '4';
    const g = trimmed[2] ?? '5';
    const b = trimmed[3] ?? '6';
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return '#3C525C';
}

function adjustHexBrightness(hex: string, amount: number): string {
  const clean = hex.slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);

  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(amount > 0 ? r + (255 - r) * amount : r * (1 + amount));
  const ng = clamp(amount > 0 ? g + (255 - g) * amount : g * (1 + amount));
  const nb = clamp(amount > 0 ? b + (255 - b) * amount : b * (1 + amount));

  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

function AlloyWheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const rimR = r * 0.64;
  const hubR = r * 0.22;
  const spokeAngles = [0, 72, 144, 216, 288];

  return (
    <g>
      {/* Tire sidewall */}
      <circle cx={cx} cy={cy} r={r} fill="#1B2220" />
      <circle
        cx={cx}
        cy={cy}
        r={r - 1.1}
        fill="none"
        stroke="#2E3835"
        strokeWidth="0.9"
      />
      {/* Brake rotor recess */}
      <circle cx={cx} cy={cy} r={rimR} fill="#2A3330" />
      <circle
        cx={cx}
        cy={cy}
        r={rimR * 0.72}
        fill="none"
        stroke="#46524E"
        strokeWidth="1.2"
        opacity="0.7"
      />
      {/* Outer alloy rim lip */}
      <circle
        cx={cx}
        cy={cy}
        r={rimR}
        fill="none"
        stroke="#D4DDD8"
        strokeWidth="1.75"
      />
      {/* 5-spoke turbine alloy spokes */}
      {spokeAngles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * hubR;
        const y1 = cy + Math.sin(rad) * hubR;
        const x2 = cx + Math.cos(rad) * (rimR - 0.6);
        const y2 = cy + Math.sin(rad) * (rimR - 0.6);
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#C7D2CC"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        );
      })}
      {/* Center hub cap */}
      <circle cx={cx} cy={cy} r={hubR} fill="#1E2724" stroke="#DCE3DF" strokeWidth="0.9" />
    </g>
  );
}

export function CarSilhouette({
  silhouette,
  fuelType,
  accentColor,
  hasOpenableSunroof = false,
  hasPanoramicGlass = false,
  sunroofOptional = false,
  size = 'md',
  selected = false,
  interactive = false,
  label,
  className = '',
}: CarSilhouetteProps) {
  const uid = useId().replace(/:/g, '');
  const geom = SILHOUETTES[silhouette] ?? SILHOUETTES.suv;
  const fuel = FUEL_PALETTES[fuelType] ?? FUEL_PALETTES.el;

  const baseHex = sanitizePaintHex(accentColor);
  const paintLight = adjustHexBrightness(baseHex, 0.28);
  const paintMid = baseHex;
  const paintDark = adjustHexBrightness(baseHex, -0.32);

  const bodyGradId = `car-body-${uid}`;
  const glassGradId = `car-glass-${uid}`;
  const floorGlowId = `car-glow-${uid}`;
  const shadowGradId = `car-shadow-${uid}`;
  const sunroofGradId = `car-sunroof-${uid}`;

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${
        interactive ? 'showroom-car-interactive' : ''
      } ${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      <svg
        viewBox="0 0 280 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full overflow-visible"
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        <defs>
          {/* Studio metallic body paint gradient */}
          <linearGradient id={bodyGradId} x1="0" y1="20" x2="0" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={paintLight} />
            <stop offset="38%" stopColor={paintMid} />
            <stop offset="72%" stopColor={paintDark} />
            <stop offset="100%" stopColor={adjustHexBrightness(baseHex, -0.45)} />
          </linearGradient>

          {/* Cabin dark-tinted acoustic glass */}
          <linearGradient id={glassGradId} x1="55" y1="24" x2="185" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1A2528" />
            <stop offset="48%" stopColor="#2A3A40" />
            <stop offset="56%" stopColor="#3B5058" />
            <stop offset="100%" stopColor="#172124" />
          </linearGradient>

          {/* Subtle fuel-type studio floor reflection */}
          <radialGradient id={floorGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={fuel.floorGlow} stopOpacity={selected ? '0.28' : '0.16'} />
            <stop offset="65%" stopColor={fuel.floorGlow} stopOpacity={selected ? '0.09' : '0.04'} />
            <stop offset="100%" stopColor={fuel.floorGlow} stopOpacity="0" />
          </radialGradient>

          {/* Ground contact ambient occlusion */}
          <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#141B19" stopOpacity="0.28" />
            <stop offset="72%" stopColor="#141B19" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#141B19" stopOpacity="0" />
          </radialGradient>

          {/* Openable sunroof sky specular sheen */}
          <linearGradient id={sunroofGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7EC4B2" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#D7EFE9" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2C4A46" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Studio floor fuel accent reflection plane */}
        <ellipse
          cx={geom.shadow.cx}
          cy={95}
          rx={geom.shadow.rx + 12}
          ry={10.5}
          fill={`url(#${floorGlowId})`}
        />

        {/* Subtle architectural studio horizon hairline */}
        <line
          x1={Math.max(12, geom.shadow.cx - geom.shadow.rx - 8)}
          y1={92.5}
          x2={Math.min(268, geom.shadow.cx + geom.shadow.rx + 8)}
          y2={92.5}
          stroke={fuel.floorLine}
          strokeOpacity={selected ? '0.35' : '0.18'}
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Ground contact shadow */}
        <ellipse
          cx={geom.shadow.cx}
          cy={92.5}
          rx={geom.shadow.rx}
          ry={5}
          fill={`url(#${shadowGradId})`}
        />

        {/* Car body elevation group (carries gentle studio hover motion) */}
        <g className="showroom-car-stage">
          {/* Openable sunroof — tilted glass vent panel above roof contour */}
          {hasOpenableSunroof && (
            <g>
              {/* Subtle cabin opening shadow under tilted pane */}
              <path
                d={`M ${geom.sunroof.x1 + 3} ${geom.sunroof.y1} L ${geom.sunroof.x2 - 2} ${geom.sunroof.y2} L ${geom.sunroof.x2 - 4} ${geom.sunroof.y2 - 3.6} Z`}
                fill="#141B19"
                fillOpacity="0.35"
              />
              {/* Tilted glass sunroof panel */}
              <line
                x1={geom.sunroof.x1}
                y1={geom.sunroof.y1 - 0.5}
                x2={geom.sunroof.x2}
                y2={geom.sunroof.y2 - 5}
                stroke="#1E2F2C"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <line
                x1={geom.sunroof.x1 + 1}
                y1={geom.sunroof.y1 - 1.3}
                x2={geom.sunroof.x2 - 0.5}
                y2={geom.sunroof.y2 - 5.6}
                stroke={`url(#${sunroofGradId})`}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeDasharray={sunroofOptional ? '4 2.5' : undefined}
              />
            </g>
          )}

          {/* Flush panoramic glass roof (when openable sunroof is not active) */}
          {hasPanoramicGlass && !hasOpenableSunroof && (
            <g>
              <path
                d={geom.panoPath}
                stroke="#1C2C30"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d={geom.panoPath}
                stroke="#9EC4CE"
                strokeOpacity="0.65"
                strokeWidth="1"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Optional roof rails for SUV / Stationcar */}
          {geom.roofRailPath && (
            <path
              d={geom.roofRailPath}
              stroke="#8B9994"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}

          {/* Wheel well dark inner arch recesses */}
          <circle
            cx={geom.rearWheel.cx}
            cy={geom.rearWheel.cy}
            r={geom.rearWheel.r + 3.2}
            fill="#151C1A"
          />
          <circle
            cx={geom.frontWheel.cx}
            cy={geom.frontWheel.cy}
            r={geom.frontWheel.r + 3.2}
            fill="#151C1A"
          />

          {/* Sculpted car body shell */}
          <path
            d={geom.bodyPath}
            fill={`url(#${bodyGradId})`}
            stroke={adjustHexBrightness(baseHex, -0.42)}
            strokeWidth="1"
            strokeLinejoin="round"
          />

          {/* Side glasshouse */}
          <path d={geom.glassPath} fill={`url(#${glassGradId})`} />
          <path
            d={geom.glassPath}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.16"
            strokeWidth="0.75"
          />

          {/* B & C Pillars */}
          {geom.pillarLines.map((pillar, idx) => (
            <line
              key={idx}
              x1={pillar.x1}
              y1={pillar.y1}
              x2={pillar.x2}
              y2={pillar.y2}
              stroke="#141B19"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ))}

          {/* Studio overhead key-light shoulder crease */}
          <path
            d={geom.creasePath}
            stroke="#FFFFFF"
            strokeOpacity="0.34"
            strokeWidth="1.15"
            strokeLinecap="round"
            fill="none"
          />

          {/* Subtle lower rocker sill trim */}
          <path
            d={geom.rockerPath}
            stroke="#141B19"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Front LED DRL blade */}
          <path d={geom.headlightPath} fill="#F5FAF8" fillOpacity="0.92" />
          <path
            d={geom.headlightPath}
            stroke={fuel.floorGlow}
            strokeOpacity="0.35"
            strokeWidth="0.6"
          />

          {/* Rear slim ruby LED taillight */}
          <path d={geom.taillightPath} fill="#B83B3B" fillOpacity="0.88" />

          {/* Precision 5-spoke turbine alloy wheels */}
          <AlloyWheel
            cx={geom.rearWheel.cx}
            cy={geom.rearWheel.cy}
            r={geom.rearWheel.r}
          />
          <AlloyWheel
            cx={geom.frontWheel.cx}
            cy={geom.frontWheel.cy}
            r={geom.frontWheel.r}
          />
        </g>
      </svg>
    </div>
  );
}
