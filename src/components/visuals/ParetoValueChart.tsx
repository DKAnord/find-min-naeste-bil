import { useId, useMemo, useState } from 'react';
import type { CompromiseSuggestion, MatchResult } from '../../types/criteria';
import {
  PAD,
  PLOT_H,
  PLOT_W,
  VIEW_H,
  VIEW_W,
  buildParetoChartModel,
  computeParetoConnector,
  formatDkkCompact,
} from './paretoChartModel';
import {
  ParetoChartHeader,
  ParetoChartTooltip,
  ParetoPointMarker,
} from './ParetoChartParts';
import './visuals.css';

export type ParetoValueChartTheme = 'obsidian' | 'light';

export interface ParetoValueChartProps {
  /** Ranked/filtered matches to visualize (typically passedMustHaves === true). */
  matches: MatchResult[];
  /** Pareto compromise suggestions from the compromise engine. */
  compromises?: CompromiseSuggestion[];
  /** Currently focused or active car ID (highlighted on the chart). */
  selectedCarId?: string | null;
  /** Callback invoked when the user clicks or activates a car dot on the chart. */
  onSelectCar?: (carId: string) => void;
  /** Minimum savings % threshold displayed on the compromise sweet-spot zone (default 10). */
  compromiseMinSavingsPct?: number;
  /** Maximum number of cars plotted to keep the chart scannable (default 24). */
  maxPoints?: number;
  /** Optional Danish heading override. */
  title?: string;
  /** Surface aesthetic: 'obsidian' (V2 Awwwards cockpit telemetry, default) or 'light'. */
  theme?: ParetoValueChartTheme;
  className?: string;
}

/**
 * V2 Awwwards Interactive "Pris vs. Kriterier" Pareto Value Frontier chart.
 * Plots top matches by Effective Price (DKK) vs. Fulfilled Criteria (X/N),
 * draws the electric-emerald Pareto efficiency frontier, highlights the glowing
 * ember-orange "Smart Kompromis" savings sweet spot, and supports hover tooltips
 * + click-to-jump-to-car with zero overlapping or clipped SVG labels.
 */
export function ParetoValueChart({
  matches,
  compromises = [],
  selectedCarId = null,
  onSelectCar,
  compromiseMinSavingsPct = 10,
  maxPoints = 24,
  title = 'Pris vs. opfyldte kriterier',
  theme = 'obsidian',
  className = '',
}: ParetoValueChartProps) {
  const uid = useId().replace(/:/g, '');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const isDark = theme === 'obsidian';

  const chartModel = useMemo(
    () =>
      buildParetoChartModel(
        matches,
        compromises,
        compromiseMinSavingsPct,
        maxPoints,
      ),
    [matches, compromises, compromiseMinSavingsPct, maxPoints],
  );

  if (!chartModel) {
    return null;
  }

  const activePoint = hoveredKey
    ? chartModel.points.find((p) => p.plotKey === hoveredKey) ?? null
    : selectedCarId
      ? chartModel.points.find((p) => p.match.car.id === selectedCarId) ?? null
      : null;

  const sweetZoneGradId = `pareto-sweet-${uid}`;
  const arrowMarkerId = `pareto-arrow-${uid}`;
  const { connectorPath, connectorMid } = computeParetoConnector(
    chartModel.basePoint,
    chartModel.altPoint,
  );

  return (
    <section
      aria-label={title}
      className={`rounded-[16px] border p-4 sm:p-5 ${
        isDark
          ? 'border-white/10 bg-[#0D1219] text-white shadow-[0_12px_36px_rgba(0,0,0,0.28)]'
          : 'border-border-subtle bg-surface text-ink shadow-[var(--shadow-card)]'
      } ${className}`.trim()}
    >
      <ParetoChartHeader
        title={title}
        isDark={isDark}
        hasTopCompromise={Boolean(chartModel.topCompromise)}
        compromiseMinSavingsPct={compromiseMinSavingsPct}
      />

      {/* Responsive SVG plot + non-clipped anchored tooltip overlay */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-auto w-full select-none overflow-visible"
          role="img"
          aria-label={`Diagram med ${chartModel.points.length} biler fordelt på pris i kroner og antal opfyldte kriterier ud af ${chartModel.totalCriteria}`}
        >
          <defs>
            <linearGradient id={sweetZoneGradId} x1="0" y1="0" x2="1" y2="0">
              <stop
                offset="0%"
                stopColor={isDark ? '#FF5A1F' : '#FBF3E2'}
                stopOpacity={isDark ? '0.06' : '0.2'}
              />
              <stop
                offset="100%"
                stopColor={isDark ? '#F59E0B' : '#FBF3E2'}
                stopOpacity={isDark ? '0.22' : '0.78'}
              />
            </linearGradient>
            <marker
              id={arrowMarkerId}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill={isDark ? '#FF7849' : '#C2410C'} />
            </marker>
          </defs>

          {/* Plot canvas frame */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={PLOT_W}
            height={PLOT_H}
            rx={10}
            fill={isDark ? '#121923' : '#F9FAF8'}
            stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E6EBE5'}
            strokeWidth="1"
          />

          {/* Smart Kompromis (-10 %) sweet-spot price band */}
          {chartModel.thresholdX !== null &&
            chartModel.thresholdX > PAD.left + 8 &&
            (() => {
              const labelNearLeftEdge = chartModel.thresholdX - PAD.left < 190;
              const labelX = labelNearLeftEdge ? PAD.left : chartModel.thresholdX - 4;
              const labelAnchor = labelNearLeftEdge ? 'start' : 'end';
              return (
                <g>
                  <rect
                    x={PAD.left + 1}
                    y={PAD.top + 1}
                    width={Math.max(0, chartModel.thresholdX - PAD.left - 1)}
                    height={PLOT_H - 2}
                    rx={9}
                    fill={`url(#${sweetZoneGradId})`}
                  />
                  <line
                    x1={chartModel.thresholdX}
                    y1={PAD.top}
                    x2={chartModel.thresholdX}
                    y2={PAD.top + PLOT_H}
                    stroke={isDark ? '#F59E0B' : '#D9B26F'}
                    strokeOpacity={isDark ? '0.65' : '1'}
                    strokeWidth="1.25"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={labelX}
                    y={PAD.top - 9}
                    textAnchor={labelAnchor}
                    fill={isDark ? '#FBBF24' : '#9A3412'}
                    fontSize="11"
                    fontWeight="600"
                  >
                    Smart kompromis (≥{compromiseMinSavingsPct} % billigere)
                  </text>
                </g>
              );
            })()}

          {/* Horizontal criteria gridlines & Y-axis labels */}
          {chartModel.yTicks.map((tick) => {
            const y = chartModel.toY(tick);
            return (
              <g key={`y-${tick}`}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={VIEW_W - PAD.right}
                  y2={y}
                  stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E7E1'}
                  strokeWidth="1"
                  strokeDasharray={tick === chartModel.totalCriteria ? undefined : '2 4'}
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill={isDark ? '#CBD5E1' : '#43524C'}
                  fontSize="12"
                  fontWeight="600"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {tick}/{chartModel.totalCriteria}
                </text>
              </g>
            );
          })}

          {/* Vertical price gridlines & X-axis labels */}
          {chartModel.xTicks.map((price) => {
            const x = chartModel.toX(price);
            if (x < PAD.left + 4 || x > VIEW_W - PAD.right - 4) return null;
            return (
              <g key={`x-${price}`}>
                <line
                  x1={x}
                  y1={PAD.top}
                  x2={x}
                  y2={PAD.top + PLOT_H}
                  stroke={isDark ? 'rgba(255,255,255,0.06)' : '#E6EBE5'}
                  strokeWidth="1"
                  strokeDasharray="2 4"
                />
                <text
                  x={x}
                  y={VIEW_H - 18}
                  textAnchor="middle"
                  fill={isDark ? '#CBD5E1' : '#43524C'}
                  fontSize="11.5"
                  fontWeight="500"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatDkkCompact(price)}
                </text>
              </g>
            );
          })}

          {/* Axis caption */}
          <text
            x={PAD.left + PLOT_W / 2}
            y={VIEW_H - 3}
            textAnchor="middle"
            fill={isDark ? '#94A3B8' : '#62726B'}
            fontSize="11"
            fontWeight="500"
          >
            Effektiv pris inkl. valgte tilvalg (DKK)
          </text>

          {/* Golden-value direction hint placed cleanly ABOVE the plot frame (never collides with 8/8 dots) */}
          {!chartModel.thresholdX && (
            <text
              x={PAD.left}
              y={PAD.top - 9}
              textAnchor="start"
              fill={isDark ? '#34D399' : '#0F766E'}
              fontSize="11"
              fontWeight="600"
            >
              ↖ Mest for pengene
            </text>
          )}

          {/* Pareto efficiency frontier line */}
          {chartModel.frontierPath && (
            <path
              d={chartModel.frontierPath}
              fill="none"
              stroke={isDark ? '#10B981' : '#14453D'}
              strokeOpacity={isDark ? '0.68' : '0.45'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Compromise connector arrow from base benchmark to top smart compromise */}
          {connectorPath && chartModel.topCompromise && (
            <g className="pointer-events-none">
              <path
                d={connectorPath}
                fill="none"
                stroke={isDark ? '#FF7849' : '#C2410C'}
                strokeWidth="1.65"
                strokeDasharray="4 3"
                markerEnd={`url(#${arrowMarkerId})`}
              />
              {connectorMid && (
                <g transform={`translate(${connectorMid.x.toFixed(1)}, ${connectorMid.y.toFixed(1)})`}>
                  <rect
                    x="-56"
                    y="-10"
                    width="112"
                    height="19"
                    rx="9.5"
                    fill={isDark ? '#271710' : '#FFF7ED'}
                    stroke={isDark ? '#FF5A1F' : '#FDBA74'}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill={isDark ? '#FDBA74' : '#C2410C'}
                    fontSize="10"
                    fontWeight="600"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    -{Math.round(chartModel.topCompromise.savingsPct)} % · -{formatDkkCompact(chartModel.topCompromise.savingsDkk)}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Interactive Car Points */}
          {chartModel.points.map((point) => (
            <ParetoPointMarker
              key={point.plotKey}
              point={point}
              isDark={isDark}
              selectedCarId={selectedCarId}
              hoveredKey={hoveredKey}
              setHoveredKey={setHoveredKey}
              onSelectCar={onSelectCar}
            />
          ))}
        </svg>

        {activePoint && (
          <ParetoChartTooltip
            activePoint={activePoint}
            isDark={isDark}
            hasSelectHandler={Boolean(onSelectCar)}
          />
        )}
      </div>
    </section>
  );
}
