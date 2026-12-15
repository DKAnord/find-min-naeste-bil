import { useId, useMemo, useState } from 'react';
import type { CompromiseSuggestion, MatchResult } from '../../types/criteria';
import './visuals.css';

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
  className?: string;
}

interface PlottedPoint {
  plotKey: string;
  match: MatchResult;
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  isBase: boolean;
  isTopMatch: boolean;
  isPareto: boolean;
  compromise?: CompromiseSuggestion;
}

const VIEW_W = 680;
const VIEW_H = 274;
const PAD = { top: 30, right: 24, bottom: 42, left: 54 };
const PLOT_W = VIEW_W - PAD.left - PAD.right;
const PLOT_H = VIEW_H - PAD.top - PAD.bottom;

function formatDkkFull(amount: number): string {
  return `${new Intl.NumberFormat('da-DK', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))} kr.`;
}

function formatDkkCompact(amount: number): string {
  const thousands = Math.round(amount / 1000);
  return `${new Intl.NumberFormat('da-DK').format(thousands)} t.kr.`;
}

function computeNicePriceTicks(minPrice: number, maxPrice: number): number[] {
  const span = Math.max(1, maxPrice - minPrice);
  const rawStep = span / 4;
  const niceSteps = [10_000, 20_000, 25_000, 50_000, 75_000, 100_000, 150_000, 200_000];
  const step = niceSteps.find((s) => s >= rawStep) ?? 250_000;

  const start = Math.ceil(minPrice / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= maxPrice; v += step) {
    ticks.push(v);
  }
  if (ticks.length < 2) {
    return [minPrice, Math.round((minPrice + maxPrice) / 2), maxPrice];
  }
  return ticks;
}

/**
 * Interactive "Pris vs. Kriterier" Pareto Value Frontier chart.
 * Plots top matches by Effective Price (DKK) vs. Fulfilled Criteria (X/N),
 * draws the Pareto efficiency frontier, highlights the "Smart Kompromis"
 * savings sweet spot, and supports hover tooltips + click-to-jump-to-car.
 */
export function ParetoValueChart({
  matches,
  compromises = [],
  selectedCarId = null,
  onSelectCar,
  compromiseMinSavingsPct = 10,
  maxPoints = 24,
  title = 'Pris vs. opfyldte kriterier',
  className = '',
}: ParetoValueChartProps) {
  const uid = useId().replace(/:/g, '');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const chartModel = useMemo(() => {
    const validMatches = matches.filter(
      (m) => Number.isFinite(m.effectivePriceDkk) && m.totalCount > 0,
    );
    if (validMatches.length < 2) return null;

    const totalCriteria = validMatches[0]?.totalCount ?? 0;
    if (totalCriteria <= 0) return null;

    // Guarantee base benchmark & compromise alternatives are always included in the plotted set.
    // Key by plotKey so a same-car option-drop compromise gets its own point instead of overwriting baseMatch.
    interface PlotEntry {
      plotKey: string;
      match: MatchResult;
      isBase: boolean;
      compromise?: CompromiseSuggestion;
    }

    const entries = new Map<string, PlotEntry>();
    const topCompromise = compromises[0];
    const baseKey = topCompromise ? topCompromise.baseMatch.car.id : null;
    let topAltKey: string | null = null;

    if (topCompromise && baseKey) {
      entries.set(baseKey, {
        plotKey: baseKey,
        match: topCompromise.baseMatch,
        isBase: true,
      });
    }

    for (const c of compromises) {
      const sameCarAsBase = baseKey !== null && c.alternativeMatch.car.id === baseKey;
      const altKey = sameCarAsBase
        ? `${c.alternativeMatch.car.id}::optdrop::${c.alternativeMatch.fulfilledCount}::${Math.round(c.alternativeMatch.effectivePriceDkk)}`
        : c.alternativeMatch.car.id;

      if (c === topCompromise) {
        topAltKey = altKey;
      }

      if (!entries.has(altKey)) {
        entries.set(altKey, {
          plotKey: altKey,
          match: c.alternativeMatch,
          isBase: false,
          compromise: c,
        });
      }
    }

    for (const m of validMatches) {
      if (entries.size >= maxPoints) break;
      if (!entries.has(m.car.id)) {
        entries.set(m.car.id, {
          plotKey: m.car.id,
          match: m,
          isBase: false,
        });
      }
    }

    const subset = Array.from(entries.values());
    if (subset.length < 2) return null;

    const prices = subset.map((e) => e.match.effectivePriceDkk);
    const rawMinPrice = Math.min(...prices);
    const rawMaxPrice = Math.max(...prices);
    const priceSpan = rawMaxPrice - rawMinPrice;
    const padPrice = priceSpan > 0 ? Math.max(12_000, priceSpan * 0.08) : 25_000;
    const minPrice = Math.max(0, Math.floor((rawMinPrice - padPrice) / 5000) * 5000);
    const maxPrice = Math.ceil((rawMaxPrice + padPrice) / 5000) * 5000;

    const fulfilledValues = subset.map((e) => e.match.fulfilledCount);
    const maxFulfilled = Math.max(...fulfilledValues);
    const minFulfilledRaw = Math.min(...fulfilledValues);
    const minY = Math.max(0, Math.min(minFulfilledRaw, maxFulfilled - 2));
    const maxY = Math.max(totalCriteria, maxFulfilled);
    const ySpan = Math.max(1, maxY - minY);

    const toX = (price: number) =>
      PAD.left + ((price - minPrice) / Math.max(1, maxPrice - minPrice)) * PLOT_W;
    const toY = (fulfilled: number) =>
      PAD.top + PLOT_H - ((fulfilled - minY) / ySpan) * PLOT_H;

    // Compute true Pareto frontier (non-dominated points sweeping cheapest -> priciest)
    const sortedForPareto = [...subset].sort((a, b) => {
      if (a.match.effectivePriceDkk !== b.match.effectivePriceDkk) {
        return a.match.effectivePriceDkk - b.match.effectivePriceDkk;
      }
      return b.match.fulfilledCount - a.match.fulfilledCount;
    });

    const paretoEntries: PlotEntry[] = [];
    let bestFulfilledSoFar = -1;
    for (const entry of sortedForPareto) {
      if (entry.match.fulfilledCount > bestFulfilledSoFar) {
        paretoEntries.push(entry);
        bestFulfilledSoFar = entry.match.fulfilledCount;
      }
    }
    const paretoKeys = new Set(paretoEntries.map((e) => e.plotKey));

    // Deterministic gentle de-overlap for cars sharing identical (x, y) buckets
    const bucketCounts = new Map<string, number>();
    const points: PlottedPoint[] = subset.map((entry) => {
      const m = entry.match;
      const rawX = toX(m.effectivePriceDkk);
      const rawY = toY(m.fulfilledCount);
      const bucketKey = `${Math.round(rawX / 8)}:${m.fulfilledCount}`;
      const seen = bucketCounts.get(bucketKey) ?? 0;
      bucketCounts.set(bucketKey, seen + 1);

      const jitterOffsets: ReadonlyArray<readonly [number, number]> = [
        [0, 0],
        [4.5, -4],
        [-4.5, 4],
        [6, 3.5],
        [-6, -3.5],
      ];
      const offset = jitterOffsets[seen % jitterOffsets.length] ?? [0, 0];
      const x = Math.max(PAD.left + 6, Math.min(VIEW_W - PAD.right - 6, rawX + offset[0]));
      const y = Math.max(PAD.top + 6, Math.min(VIEW_H - PAD.bottom - 6, rawY + offset[1]));

      return {
        plotKey: entry.plotKey,
        match: m,
        x,
        y,
        xPct: (x / VIEW_W) * 100,
        yPct: (y / VIEW_H) * 100,
        isBase: entry.isBase,
        isTopMatch: m.fulfilledCount === maxFulfilled,
        isPareto: paretoKeys.has(entry.plotKey),
        compromise: entry.compromise,
      };
    });

    // Sort draw order so compromise & top points render cleanly on top
    points.sort((a, b) => {
      const rank = (p: PlottedPoint) =>
        p.compromise ? 3 : p.isBase ? 4 : p.isPareto ? 2 : 1;
      return rank(a) - rank(b);
    });

    const pointByKey = new Map(points.map((p) => [p.plotKey, p]));
    const frontierPoints = paretoEntries
      .map((e) => pointByKey.get(e.plotKey))
      .filter((p): p is PlottedPoint => p !== undefined);

    const frontierPath =
      frontierPoints.length >= 2
        ? frontierPoints
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ')
        : null;

    // Compromise sweet-spot threshold band & connector arrow
    const basePoint = baseKey ? pointByKey.get(baseKey) : undefined;
    const altPoint = topAltKey ? pointByKey.get(topAltKey) : undefined;

    const thresholdPrice = topCompromise
      ? topCompromise.baseMatch.effectivePriceDkk * (1 - compromiseMinSavingsPct / 100)
      : null;
    const thresholdX =
      thresholdPrice !== null
        ? Math.max(PAD.left, Math.min(VIEW_W - PAD.right, toX(thresholdPrice)))
        : null;

    // Y-axis ticks (integer criteria counts, capped to <= 6 clean ticks)
    const yTicks: number[] = [];
    const yStep = ySpan > 6 ? Math.ceil(ySpan / 5) : 1;
    for (let v = minY; v <= maxY; v += yStep) {
      yTicks.push(v);
    }
    if (yTicks[yTicks.length - 1] !== maxY) {
      yTicks.push(maxY);
    }

    const xTicks = computeNicePriceTicks(minPrice, maxPrice);

    return {
      points,
      totalCriteria,
      frontierPath,
      basePoint,
      altPoint,
      topCompromise,
      thresholdX,
      xTicks,
      yTicks,
      toX,
      toY,
    };
  }, [matches, compromises, compromiseMinSavingsPct, maxPoints]);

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

  // Curved connector from base match to top compromise alternative (guarded against self-pointing/tiny arrows)
  let connectorPath: string | null = null;
  let connectorMid: { x: number; y: number } | null = null;
  if (
    chartModel.basePoint &&
    chartModel.altPoint &&
    chartModel.basePoint.plotKey !== chartModel.altPoint.plotKey
  ) {
    const bx = chartModel.basePoint.x;
    const by = chartModel.basePoint.y;
    const ax = chartModel.altPoint.x;
    const ay = chartModel.altPoint.y;
    const dist = Math.hypot(bx - ax, by - ay);
    if (dist >= 12) {
      const cx = (bx + ax) / 2;
      const cy = Math.max(PAD.top + 8, Math.min(by, ay) - 22);
      connectorPath = `M ${bx.toFixed(1)} ${by.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`;
      const rawMidX = 0.25 * bx + 0.5 * cx + 0.25 * ax;
      const rawMidY = 0.25 * by + 0.5 * cy + 0.25 * ay - 8;
      connectorMid = {
        x: Math.max(PAD.left + 60, Math.min(VIEW_W - PAD.right - 60, rawMidX)),
        y: Math.max(PAD.top + 16, Math.min(VIEW_H - PAD.bottom - 14, rawMidY)),
      };
    }
  }

  return (
    <section
      aria-label={title}
      className={`rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5 ${className}`.trim()}
    >
      {/* Header & concise Scandinavian legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
            {title}
          </h2>
          <p className="text-xs text-ink-muted">
            Øverst til venstre giver flest opfyldte kriterier til laveste pris — klik på en bil for at hoppe til den.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-spruce-700" />
            Bedste match
          </span>
          {chartModel.topCompromise && (
            <span className="inline-flex items-center gap-1.5 text-amber-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-[#B4690E] ring-2 ring-amber-border" />
              Smart kompromis (-{compromiseMinSavingsPct} %)
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full bg-spruce-600/60" />
            Værdi-front
          </span>
        </div>
      </div>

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
              <stop offset="0%" stopColor="#FBF3E2" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#FBF3E2" stopOpacity="0.72" />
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
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#9E5E0E" />
            </marker>
          </defs>

          {/* Subtle plot backdrop */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={PLOT_W}
            height={PLOT_H}
            rx={10}
            fill="#F9FAF8"
            stroke="#E6EBE5"
            strokeWidth="1"
          />

          {/* Smart Kompromis (-10 %) sweet-spot price band */}
          {chartModel.thresholdX !== null && chartModel.thresholdX > PAD.left + 8 && (() => {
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
                  stroke="#D9B26F"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />
                <text
                  x={labelX}
                  y={PAD.top - 9}
                  textAnchor={labelAnchor}
                  fill="#844D0B"
                  fontSize="10"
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
                  stroke="#E2E7E1"
                  strokeWidth="1"
                  strokeDasharray={tick === chartModel.totalCriteria ? undefined : '2 4'}
                />
                <text
                  x={PAD.left - 10}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#62726B"
                  fontSize="11"
                  fontWeight="500"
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
                  stroke="#E6EBE5"
                  strokeWidth="1"
                  strokeDasharray="2 4"
                />
                <text
                  x={x}
                  y={VIEW_H - 18}
                  textAnchor="middle"
                  fill="#62726B"
                  fontSize="10.5"
                  fontWeight="500"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatDkkCompact(price)}
                </text>
              </g>
            );
          })}

          {/* Axis captions */}
          <text
            x={PAD.left + PLOT_W / 2}
            y={VIEW_H - 3}
            textAnchor="middle"
            fill="#43524C"
            fontSize="10.5"
            fontWeight="500"
          >
            Effektiv pris inkl. valgte tilvalg (DKK)
          </text>

          {/* Subtle golden-value direction hint in top-left */}
          {!chartModel.thresholdX && (
            <text
              x={PAD.left + 10}
              y={PAD.top + 15}
              fill="#1D5E53"
              fillOpacity="0.72"
              fontSize="10"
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
              stroke="#14453D"
              strokeOpacity="0.42"
              strokeWidth="1.75"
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
                stroke="#9E5E0E"
                strokeWidth="1.5"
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
                    fill="#FBF3E2"
                    stroke="#E8CF9C"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#844D0B"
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
          {chartModel.points.map((point) => {
            const car = point.match.car;
            const isSelected = selectedCarId === car.id && !hoveredKey;
            const isHovered = hoveredKey === point.plotKey;
            const isCompromise = Boolean(point.compromise);

            let fill = '#7C8E87';
            let stroke = '#FFFFFF';
            let radius = 5.5;

            if (isCompromise) {
              fill = '#B4690E';
              stroke = '#FFFDF8';
              radius = 7;
            } else if (point.isBase || point.isTopMatch) {
              fill = '#14453D';
              stroke = '#FFFFFF';
              radius = point.isBase ? 7.2 : 6.5;
            } else if (point.isPareto) {
              fill = '#1D5E53';
              stroke = '#FFFFFF';
              radius = 6;
            }

            const carLabel = `${car.brand} ${car.model} ${car.trim}, ${formatDkkFull(point.match.effectivePriceDkk)}, ${point.match.fulfilledCount} af ${point.match.totalCount} kriterier`;

            return (
              <g
                key={point.plotKey}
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
                {/* Generous invisible hit area for effortless touch & pointer targeting */}
                <circle cx={point.x} cy={point.y} r={14} fill="transparent" />

                {/* Subtle breathing halo on Smart Kompromis sweet-spot points */}
                {isCompromise && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius + 4.5}
                    fill="none"
                    stroke="#D99B38"
                    strokeWidth="1.5"
                    className="pareto-sweet-halo"
                  />
                )}

                {/* Focus / selected outer studio ring */}
                {(isSelected || isHovered) && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={radius + 3.5}
                    fill="none"
                    stroke={isCompromise ? '#844D0B' : '#14453D'}
                    strokeWidth="1.75"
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
          })}
        </svg>

        {/* Smart edge-aware floating tooltip */}
        {activePoint && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute z-20 w-60 rounded-[12px] border border-border-strong bg-surface/95 p-3 shadow-[0_8px_24px_rgba(20,27,25,0.12)] backdrop-blur-sm transition-opacity duration-150"
            style={{
              left: `${Math.min(72, Math.max(2, activePoint.xPct > 56 ? activePoint.xPct - 36 : activePoint.xPct + 2.5))}%`,
              top: `${Math.min(68, Math.max(4, activePoint.yPct < 34 ? activePoint.yPct + 8 : activePoint.yPct - 32))}%`,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {activePoint.match.car.brand} {activePoint.match.car.model}
                </p>
                <p className="truncate text-[11.5px] text-ink-secondary">
                  {activePoint.match.car.trim} ({activePoint.match.car.year})
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-spruce-50 px-2 py-0.5 text-[11px] font-semibold text-spruce-700 tabular-nums">
                {activePoint.match.fulfilledCount}/{activePoint.match.totalCount}
              </span>
            </div>

            <div className="mt-2 flex items-baseline justify-between border-t border-border-subtle pt-1.5 tabular-nums">
              <span className="text-[13px] font-semibold text-ink">
                {formatDkkFull(activePoint.match.effectivePriceDkk)}
              </span>
              <span className="text-[11px] text-ink-muted">
                {activePoint.match.priceBasis === 'used' ? 'Brugt 1–3 år' : 'Nypris'}
              </span>
            </div>

            {activePoint.compromise && (
              <p className="mt-1.5 rounded-md bg-amber-bg px-2 py-1 text-[11px] font-medium leading-snug text-amber-ink">
                Spar {formatDkkFull(activePoint.compromise.savingsDkk)} (-
                {Math.round(activePoint.compromise.savingsPct)} %)
              </p>
            )}

            {onSelectCar && (
              <p className="mt-1.5 text-[11px] font-medium text-spruce-700">
                Klik for at gå til bilen →
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
