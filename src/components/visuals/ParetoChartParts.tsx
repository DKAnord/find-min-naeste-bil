import type { Dispatch, SetStateAction } from 'react';
import { formatDkkFull, type PlottedPoint } from './paretoChartModel';

export function ParetoChartHeader({
  title,
  isDark,
  hasTopCompromise,
  compromiseMinSavingsPct,
}: {
  title: string;
  isDark: boolean;
  hasTopCompromise: boolean;
  compromiseMinSavingsPct: number;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2
          className={`text-[15px] font-semibold tracking-[-0.015em] ${
            isDark ? 'text-white' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-ink-muted'}`}>
          Øverst til venstre giver flest opfyldte kriterier til laveste pris — klik på en bil for at hoppe til den.
        </p>
      </div>

      <div
        className={`flex flex-wrap items-center gap-3 text-[11px] font-medium ${
          isDark ? 'text-slate-300' : 'text-ink-secondary'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isDark ? 'bg-[#10B981]' : 'bg-spruce-700'
            }`}
          />
          Bedste match
        </span>
        {hasTopCompromise && (
          <span
            className={`inline-flex items-center gap-1.5 ${
              isDark ? 'text-[#FF854F]' : 'text-[#C2410C]'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5A1F] ring-2 ring-[#F59E0B]/45" />
            Smart kompromis (-{compromiseMinSavingsPct} %)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-0.5 w-3.5 rounded-full ${
              isDark ? 'bg-[#10B981]/80' : 'bg-spruce-600/65'
            }`}
          />
          Værdi-front
        </span>
      </div>
    </div>
  );
}

export function ParetoPointMarker({
  point,
  isDark,
  selectedCarId,
  hoveredKey,
  setHoveredKey,
  onSelectCar,
}: {
  point: PlottedPoint;
  isDark: boolean;
  selectedCarId: string | null;
  hoveredKey: string | null;
  setHoveredKey: Dispatch<SetStateAction<string | null>>;
  onSelectCar?: (carId: string) => void;
}) {
  const car = point.match.car;
  const isSelected = selectedCarId === car.id && !hoveredKey;
  const isHovered = hoveredKey === point.plotKey;
  const isCompromise = Boolean(point.compromise);

  let fill = isDark ? '#64748B' : '#7C8E87';
  let stroke = isDark ? '#0D1219' : '#FFFFFF';
  let radius = 5.5;

  if (isCompromise) {
    fill = '#FF5A1F';
    stroke = isDark ? '#FFF7ED' : '#FFFFFF';
    radius = 7.2;
  } else if (point.isBase || point.isTopMatch) {
    fill = isDark ? '#10B981' : '#059669';
    stroke = isDark ? '#0D1219' : '#FFFFFF';
    radius = point.isBase ? 7.4 : 6.5;
  } else if (point.isPareto) {
    fill = isDark ? '#14B8A6' : '#0F766E';
    stroke = isDark ? '#0D1219' : '#FFFFFF';
    radius = 6;
  }

  const carLabel = `${car.brand} ${car.model} ${car.trim}, ${formatDkkFull(point.match.effectivePriceDkk)}, ${point.match.fulfilledCount} af ${point.match.totalCount} kriterier`;

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={carLabel}
      className="pareto-point-hit cursor-pointer outline-none"
      onMouseEnter={() => setHoveredKey(point.plotKey)}
      onMouseLeave={() =>
        setHoveredKey((prev) => (prev === point.plotKey ? null : prev))
      }
      onFocus={() => setHoveredKey(point.plotKey)}
      onBlur={() =>
        setHoveredKey((prev) => (prev === point.plotKey ? null : prev))
      }
      onClick={() => onSelectCar?.(car.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectCar?.(car.id);
        }
      }}
    >
      {/* Generous invisible hit area for effortless mobile touch & pointer targeting */}
      <circle cx={point.x} cy={point.y} r={18} fill="transparent" />

      {/* Subtle breathing ember halo on Smart Kompromis sweet-spot points */}
      {isCompromise && (
        <circle
          cx={point.x}
          cy={point.y}
          r={radius + 4.8}
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.6"
          className="pareto-sweet-halo"
        />
      )}

      {/* Focus / selected outer studio ring */}
      {(isSelected || isHovered) && (
        <circle
          cx={point.x}
          cy={point.y}
          r={radius + 3.6}
          fill="none"
          stroke={isCompromise ? '#FF7849' : isDark ? '#34D399' : '#059669'}
          strokeWidth="1.85"
        />
      )}

      {/* Core marker dot */}
      <circle
        cx={point.x}
        cy={point.y}
        r={radius}
        fill={fill}
        stroke={stroke}
        strokeWidth="1.75"
      />
    </g>
  );
}

export function ParetoChartTooltip({
  activePoint,
  isDark,
  hasSelectHandler,
}: {
  activePoint: PlottedPoint;
  isDark: boolean;
  hasSelectHandler: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none absolute z-20 w-60 rounded-[12px] border p-3 backdrop-blur-md transition-opacity duration-150 ${
        isDark
          ? 'border-white/15 bg-[#121923]/95 text-white shadow-[0_14px_34px_rgba(0,0,0,0.48)]'
          : 'border-border-strong bg-surface/95 text-ink shadow-[0_8px_24px_rgba(20,27,25,0.12)]'
      }`}
      style={{
        left: `${Math.min(72, Math.max(2, activePoint.xPct > 56 ? activePoint.xPct - 36 : activePoint.xPct + 2.5))}%`,
        top: `${Math.min(68, Math.max(4, activePoint.yPct < 34 ? activePoint.yPct + 8 : activePoint.yPct - 32))}%`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`truncate text-[13px] font-semibold ${isDark ? 'text-white' : 'text-ink'}`}>
            {activePoint.match.car.brand} {activePoint.match.car.model}
          </p>
          <p className={`truncate text-[11.5px] ${isDark ? 'text-slate-400' : 'text-ink-secondary'}`}>
            {activePoint.match.car.trim} ({activePoint.match.car.year})
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
            isDark
              ? 'bg-[#10B981]/20 text-[#34D399]'
              : 'bg-spruce-50 text-spruce-700'
          }`}
        >
          {activePoint.match.fulfilledCount}/{activePoint.match.totalCount}
        </span>
      </div>

      <div
        className={`mt-2 flex items-baseline justify-between border-t pt-1.5 tabular-nums ${
          isDark ? 'border-white/10' : 'border-border-subtle'
        }`}
      >
        <span className={`text-[13px] font-semibold ${isDark ? 'text-white' : 'text-ink'}`}>
          {formatDkkFull(activePoint.match.effectivePriceDkk)}
        </span>
        <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-ink-muted'}`}>
          {activePoint.match.priceBasis === 'used' ? 'Brugt 1–3 år' : 'Nypris'}
        </span>
      </div>

      {activePoint.compromise && (
        <p
          className={`mt-1.5 rounded-md px-2 py-1 text-[11px] font-medium leading-snug ${
            isDark
              ? 'bg-[#FF5A1F]/20 text-[#FDBA74]'
              : 'bg-[#FFF7ED] text-[#C2410C]'
          }`}
        >
          Spar {formatDkkFull(activePoint.compromise.savingsDkk)} (-
          {Math.round(activePoint.compromise.savingsPct)} %)
        </p>
      )}

      {hasSelectHandler && (
        <p
          className={`mt-1.5 text-[11px] font-medium ${
            isDark ? 'text-[#34D399]' : 'text-spruce-700'
          }`}
        >
          Klik for at gå til bilen →
        </p>
      )}
    </div>
  );
}
