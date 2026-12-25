import { useId } from 'react';
import type { BodySilhouette, CarTrim, FuelType } from '../../types/car';
import {
  FUEL_PALETTES,
  SILHOUETTES,
  SIZE_CLASSES,
  adjustHexBrightness,
  sanitizePaintHex,
  type CarSilhouetteSize,
} from './carSilhouetteData';
import { AlloyWheel, CarRoofGlass } from './CarSilhouetteParts';
import './visuals.css';

export type { CarSilhouetteSize };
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
          <CarRoofGlass
            geom={geom}
            hasOpenableSunroof={hasOpenableSunroof}
            hasPanoramicGlass={hasPanoramicGlass}
            sunroofOptional={sunroofOptional}
            sunroofGradId={sunroofGradId}
            panoGradId={panoGradId}
          />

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
