import type { SilhouetteGeometry } from './carSilhouetteData';

export function AlloyWheel({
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

export function CarRoofGlass({
  geom,
  hasOpenableSunroof,
  hasPanoramicGlass,
  sunroofOptional,
  sunroofGradId,
  panoGradId,
}: {
  geom: SilhouetteGeometry;
  hasOpenableSunroof: boolean;
  hasPanoramicGlass: boolean;
  sunroofOptional: boolean;
  sunroofGradId: string;
  panoGradId: string;
}) {
  return (
    <>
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
    </>
  );
}
