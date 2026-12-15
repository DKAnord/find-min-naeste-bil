import { useId } from 'react';
import type { BodySilhouette, CarTrim, FuelType } from '../../types/car';
import './visuals.css';

export type CarSilhouetteSize = 'sm' | 'md' | 'lg' | 'fluid';
export type CarSilhouetteTheme = 'light' | 'dark';

export interface CarSilhouetteProps {
  /** Vehicle body profile silhouette (supports all BodyType values + 'fastback'). */
  silhouette: BodySilhouette;
  /** Drives luminous studio floor light & powertrain accent color. */
  fuelType: FuelType;
  /** Muted hex paint color (e.g. car.imageAccentColor). Defaults to metallic slate. */
  accentColor?: string;
  /** Renders a visibly tilted openable glass sunroof above the roofline. */
  hasOpenableSunroof?: boolean;
  /** Renders a flush tinted panoramic glass roof when openable sunroof is not shown. */
  hasPanoramicGlass?: boolean;
  /** Subtle indicator tint when openable sunroof is an optional upgrade rather than standard. */
  sunroofOptional?: boolean;
  /** Preset size or 'fluid' to fill parent width responsively. */
  size?: CarSilhouetteSize;
  /** Surface context: 'light' (cards, default) or 'dark' (obsidian showcase/hero). */
  theme?: CarSilhouetteTheme;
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
      'M 18 75 C 14 74 14 68 16 61 L 20 46 C 23 38 29 31 38 29.5 L 148 29 C 156 29 162 32 169 37 L 190 47.5 L 248 52.5 C 256 53.5 260 60 260 67 L 258 74 C 257 77 254 78 249 78 L 232 78 C 231 66 223 58 212 58 C 201 58 193 66 192 78 L 94 78 C 93 66 85 58 74 58 C 63 58 55 66 54 78 L 24 78 C 20 78 18 77 18 75 Z',
    glassPath:
      'M 38 33.5 L 146 33 C 152 33 158 35.5 163 39.5 L 180 48.5 L 28 48 C 30 41.5 33 36 38 33.5 Z',
    pillarLines: [
      { x1: 118, y1: 33, x2: 115, y2: 48.5 },
      { x1: 76, y1: 33.2, x2: 72, y2: 48.5 },
    ],
    creasePath: 'M 21 53.5 Q 140 49.5 252 56.5',
    rockerPath: 'M 96 75.5 L 190 75.5',
    headlightPath: 'M 242 56 L 257 58 L 255 61.5 L 241 59.5 Z',
    taillightPath: 'M 16 51.5 L 30 52 L 28.5 55.5 L 15.5 55 Z',
    roofRailPath: 'M 40 27.6 L 144 27.6',
    sunroof: { x1: 88, y1: 29, x2: 142, y2: 29 },
    panoPath: 'M 46 29.4 L 144 29.4',
    rearWheel: { cx: 74, cy: 76.5, r: 15.5 },
    frontWheel: { cx: 212, cy: 76.5, r: 15.5 },
    shadow: { cx: 138, rx: 124 },
  },
  hatchback: {
    bodyPath:
      'M 52 75 C 48 74 47 69 49 62 L 54 47 C 57 39 64 32 72 30 L 146 30 C 154 30 160 33 166 38 L 184 48 L 228 53 C 235 54 240 60 240 67 L 238 74 C 237 77 234 78 229 78 L 218 78 C 217 66 209 58 198 58 C 187 58 179 66 178 78 L 108 78 C 107 66 99 58 88 58 C 77 58 69 66 68 78 L 57 78 C 54 78 52 77 52 75 Z',
    glassPath:
      'M 72 34 L 143 33.5 C 149 33.5 155 36 160 40 L 175 49 L 64 48.5 C 66 42 68 36.5 72 34 Z',
    pillarLines: [{ x1: 120, y1: 33.5, x2: 117, y2: 49 }],
    creasePath: 'M 54 54 Q 144 50 232 57',
    rockerPath: 'M 110 75.5 L 176 75.5',
    headlightPath: 'M 222 56.5 L 237 58.5 L 235 62 L 221 60 Z',
    taillightPath: 'M 49.5 51.5 L 61 52.5 L 59.5 56 L 49 55 Z',
    sunroof: { x1: 94, y1: 30, x2: 140, y2: 30 },
    panoPath: 'M 78 30.4 L 142 30.4',
    rearWheel: { cx: 88, cy: 76.5, r: 15.5 },
    frontWheel: { cx: 198, cy: 76.5, r: 15.5 },
    shadow: { cx: 144, rx: 98 },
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
  caliper: string;
}

const FUEL_PALETTES: Record<FuelType, FuelPalette> = {
  el: {
    floorGlow: '#10B981',
    floorLine: '#059669',
    caliper: '#10B981',
  },
  phev: {
    floorGlow: '#F59E0B',
    floorLine: '#D97706',
    caliper: '#F59E0B',
  },
  hybrid: {
    floorGlow: '#F59E0B',
    floorLine: '#D97706',
    caliper: '#F59E0B',
  },
  benzin: {
    floorGlow: '#38BDF8',
    floorLine: '#0284C7',
    caliper: '#FF5A1F',
  },
  diesel: {
    floorGlow: '#64748B',
    floorLine: '#475569',
    caliper: '#94A3B8',
  },
};

const SIZE_CLASSES: Record<CarSilhouetteSize, string> = {
  sm: 'w-28 h-[46px]',
  md: 'w-44 h-[72px]',
  lg: 'w-64 h-[104px]',
  fluid: 'w-full h-auto',
};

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

function AlloyWheel({
  cx,
  cy,
  r,
  caliperColor,
}: {
  cx: number;
  cy: number;
  r: number;
  caliperColor: string;
}) {
  const rimR = r * 0.65;
  const hubR = r * 0.22;
  const spokeAngles = [0, 72, 144, 216, 288];

  return (
    <g>
      {/* Tire sidewall */}
      <circle cx={cx} cy={cy} r={r} fill="#12171D" />
      <circle
        cx={cx}
        cy={cy}
        r={r - 1.1}
        fill="none"
        stroke="#2C3643"
        strokeWidth="0.9"
      />
      {/* Brake rotor recess */}
      <circle cx={cx} cy={cy} r={rimR} fill="#1E2732" />
      <circle
        cx={cx}
        cy={cy}
        r={rimR * 0.72}
        fill="none"
        stroke="#475569"
        strokeWidth="1.2"
        opacity="0.7"
      />
      {/* Subtle performance brake caliper */}
      <path
        d={`M ${(cx - rimR * 0.62).toFixed(1)} ${(cy - rimR * 0.25).toFixed(1)} A ${(rimR * 0.7).toFixed(1)} ${(rimR * 0.7).toFixed(1)} 0 0 0 ${(cx - rimR * 0.56).toFixed(1)} ${(cy + rimR * 0.35).toFixed(1)}`}
        stroke={caliperColor}
        strokeOpacity="0.85"
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
      />
      {/* Outer diamond-cut alloy rim lip */}
      <circle
        cx={cx}
        cy={cy}
        r={rimR}
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="1.8"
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
            stroke="#CBD5E1"
            strokeWidth="1.55"
            strokeLinecap="round"
          />
        );
      })}
      {/* Center hub cap */}
      <circle cx={cx} cy={cy} r={hubR} fill="#0F141A" stroke="#F1F5F9" strokeWidth="0.95" />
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
  theme = 'light',
  selected = false,
  interactive = false,
  label,
  className = '',
}: CarSilhouetteProps) {
  const uid = useId().replace(/:/g, '');
  const geom = SILHOUETTES[silhouette] ?? SILHOUETTES.suv;
  const fuel = FUEL_PALETTES[fuelType] ?? FUEL_PALETTES.el;
  const isDark = theme === 'dark';

  const baseHex = sanitizePaintHex(accentColor);
  const paintLight = adjustHexBrightness(baseHex, isDark ? 0.42 : 0.32);
  const paintMid = isDark ? adjustHexBrightness(baseHex, 0.1) : baseHex;
  const paintDark = adjustHexBrightness(baseHex, -0.32);

  const bodyGradId = `car-body-${uid}`;
  const glassGradId = `car-glass-${uid}`;
  const floorGlowId = `car-glow-${uid}`;
  const shadowGradId = `car-shadow-${uid}`;
  const sunroofGradId = `car-sunroof-${uid}`;
  const panoGradId = `car-pano-${uid}`;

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
          {/* Showroom metallic studio paint gradient */}
          <linearGradient id={bodyGradId} x1="0" y1="20" x2="0" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={paintLight} />
            <stop offset="34%" stopColor={paintMid} />
            <stop offset="72%" stopColor={paintDark} />
            <stop offset="100%" stopColor={adjustHexBrightness(baseHex, -0.46)} />
          </linearGradient>

          {/* Cabin acoustic dark-tinted glazing */}
          <linearGradient id={glassGradId} x1="55" y1="24" x2="185" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#121A22" />
            <stop offset="46%" stopColor="#243542" />
            <stop offset="56%" stopColor="#3B5364" />
            <stop offset="100%" stopColor="#10171E" />
          </linearGradient>

          {/* Luminous showroom floor fuel spotlight reflection */}
          <radialGradient id={floorGlowId} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={fuel.floorGlow}
              stopOpacity={isDark ? (selected ? '0.45' : '0.3') : selected ? '0.3' : '0.2'}
            />
            <stop
              offset="62%"
              stopColor={fuel.floorGlow}
              stopOpacity={isDark ? '0.12' : '0.06'}
            />
            <stop offset="100%" stopColor={fuel.floorGlow} stopOpacity="0" />
          </radialGradient>

          {/* Ground contact ambient occlusion */}
          <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#090D12" stopOpacity={isDark ? '0.68' : '0.32'} />
            <stop offset="72%" stopColor="#090D12" stopOpacity={isDark ? '0.26' : '0.1'} />
            <stop offset="100%" stopColor="#090D12" stopOpacity="0" />
          </radialGradient>

          {/* Openable sunroof sky specular sheen */}
          <linearGradient id={sunroofGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#F0FDF4" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.9" />
          </linearGradient>

          {/* Flush panoramic fixed-glass roof sky-reflection gradient */}
          <linearGradient id={panoGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.72" />
            <stop offset="35%" stopColor="#E0F2FE" stopOpacity="0.95" />
            <stop offset="68%" stopColor="#7DD3FC" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.68" />
          </linearGradient>
        </defs>

        {/* Showroom floor studio spotlight pool */}
        <ellipse
          cx={geom.shadow.cx}
          cy={95}
          rx={geom.shadow.rx + 18}
          ry={12}
          fill={`url(#${floorGlowId})`}
        />

        {/* Crisp showroom pedestal horizon line */}
        <line
          x1={Math.max(10, geom.shadow.cx - geom.shadow.rx - 10)}
          y1={92.5}
          x2={Math.min(270, geom.shadow.cx + geom.shadow.rx + 10)}
          y2={92.5}
          stroke={fuel.floorLine}
          strokeOpacity={isDark ? (selected ? '0.65' : '0.42') : selected ? '0.42' : '0.24'}
          strokeWidth="1.15"
          strokeLinecap="round"
        />

        {/* Ground contact shadow */}
        <ellipse
          cx={geom.shadow.cx}
          cy={92.5}
          rx={geom.shadow.rx}
          ry={5.2}
          fill={`url(#${shadowGradId})`}
        />

        {/* Car elevation group (carries smooth studio hover lift) */}
        <g className="showroom-car-stage">
          {/* Openable sunroof — visibly tilted glass vent panel */}
          {hasOpenableSunroof && (
            <g>
              <path
                d={`M ${geom.sunroof.x1 + 3} ${geom.sunroof.y1} L ${geom.sunroof.x2 - 2} ${geom.sunroof.y2} L ${geom.sunroof.x2 - 4} ${geom.sunroof.y2 - 4} Z`}
                fill="#0B0F14"
                fillOpacity="0.45"
              />
              <line
                x1={geom.sunroof.x1}
                y1={geom.sunroof.y1 - 0.5}
                x2={geom.sunroof.x2}
                y2={geom.sunroof.y2 - 5.4}
                stroke="#0F172A"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <line
                x1={geom.sunroof.x1 + 1}
                y1={geom.sunroof.y1 - 1.3}
                x2={geom.sunroof.x2 - 0.5}
                y2={geom.sunroof.y2 - 6}
                stroke={`url(#${sunroofGradId})`}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray={sunroofOptional ? '4 2.5' : undefined}
              />
            </g>
          )}

          {/* Flush panoramic glass roof — clearly distinguishable dark-tinted canopy + sky-glass sheen */}
          {hasPanoramicGlass && !hasOpenableSunroof && (
            <g>
              <path
                d={geom.panoPath}
                stroke="#0B1319"
                strokeWidth="4.6"
                strokeLinecap="round"
              />
              <path
                d={geom.panoPath}
                stroke={`url(#${panoGradId})`}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d={geom.panoPath}
                stroke="#FFFFFF"
                strokeOpacity="0.6"
                strokeWidth="0.85"
                strokeDasharray="10 14"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Optional roof rails for SUV / Stationcar */}
          {geom.roofRailPath && (
            <path
              d={geom.roofRailPath}
              stroke={isDark ? '#CBD5E1' : '#8B9994'}
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity={isDark ? '0.65' : '0.75'}
            />
          )}

          {/* Wheel well dark inner arch recesses */}
          <circle
            cx={geom.rearWheel.cx}
            cy={geom.rearWheel.cy}
            r={geom.rearWheel.r + 3.2}
            fill="#0D1217"
          />
          <circle
            cx={geom.frontWheel.cx}
            cy={geom.frontWheel.cy}
            r={geom.frontWheel.r + 3.2}
            fill="#0D1217"
          />

          {/* Sculpted car body shell */}
          <path
            d={geom.bodyPath}
            fill={`url(#${bodyGradId})`}
            stroke={isDark ? 'rgba(255,255,255,0.22)' : adjustHexBrightness(baseHex, -0.42)}
            strokeWidth="1.05"
            strokeLinejoin="round"
          />

          {/* Side glasshouse */}
          <path d={geom.glassPath} fill={`url(#${glassGradId})`} />
          <path
            d={geom.glassPath}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="0.8"
          />

          {/* B & C Pillars */}
          {geom.pillarLines.map((pillar, idx) => (
            <line
              key={idx}
              x1={pillar.x1}
              y1={pillar.y1}
              x2={pillar.x2}
              y2={pillar.y2}
              stroke="#0D1217"
              strokeWidth="2.25"
              strokeLinecap="round"
            />
          ))}

          {/* Studio overhead key-light shoulder crease */}
          <path
            d={geom.creasePath}
            stroke="#FFFFFF"
            strokeOpacity={isDark ? '0.45' : '0.38'}
            strokeWidth="1.25"
            strokeLinecap="round"
            fill="none"
          />

          {/* Lower aerodynamic sill trim */}
          <path
            d={geom.rockerPath}
            stroke="#0B0F14"
            strokeOpacity="0.5"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Front LED DRL blade */}
          <path d={geom.headlightPath} fill="#F8FAFC" fillOpacity="0.96" />
          <path
            d={geom.headlightPath}
            stroke={fuel.floorGlow}
            strokeOpacity="0.55"
            strokeWidth="0.7"
          />

          {/* Rear slim ember-ruby LED taillight */}
          <path d={geom.taillightPath} fill="#EF4444" fillOpacity="0.94" />

          {/* Precision 5-spoke turbine alloy wheels with caliper */}
          <AlloyWheel
            cx={geom.rearWheel.cx}
            cy={geom.rearWheel.cy}
            r={geom.rearWheel.r}
            caliperColor={fuel.caliper}
          />
          <AlloyWheel
            cx={geom.frontWheel.cx}
            cy={geom.frontWheel.cy}
            r={geom.frontWheel.r}
            caliperColor={fuel.caliper}
          />
        </g>
      </svg>
    </div>
  );
}
