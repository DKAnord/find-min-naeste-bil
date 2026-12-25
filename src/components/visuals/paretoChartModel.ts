import type { CompromiseSuggestion, MatchResult } from '../../types/criteria';

export interface PlottedPoint {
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

export interface ParetoChartModel {
  points: PlottedPoint[];
  totalCriteria: number;
  frontierPath: string | null;
  basePoint?: PlottedPoint;
  altPoint?: PlottedPoint;
  topCompromise?: CompromiseSuggestion;
  thresholdX: number | null;
  xTicks: number[];
  yTicks: number[];
  toX: (price: number) => number;
  toY: (fulfilled: number) => number;
}

export const VIEW_W = 580;
export const VIEW_H = 248;
export const PAD = { top: 30, right: 20, bottom: 42, left: 48 };
export const PLOT_W = VIEW_W - PAD.left - PAD.right;
export const PLOT_H = VIEW_H - PAD.top - PAD.bottom;
const PLOT_INNER_Y_PAD = 16;

export function formatDkkFull(amount: number): string {
  return `${new Intl.NumberFormat('da-DK', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))} kr.`;
}

export function formatDkkCompact(amount: number): string {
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

export function buildParetoChartModel(
  matches: MatchResult[],
  compromises: CompromiseSuggestion[],
  compromiseMinSavingsPct: number,
  maxPoints: number,
): ParetoChartModel | null {
  const validMatches = matches.filter(
    (m) => Number.isFinite(m.effectivePriceDkk) && m.totalCount > 0,
  );
  if (validMatches.length < 2) return null;

  const totalCriteria = validMatches[0]?.totalCount ?? 0;
  if (totalCriteria <= 0) return null;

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

  // Always include true global Pareto-optimal frontier cars across ALL matches
  // (so cheaper 4/5 cars below PAGE_SIZE=24 are never omitted from the value frontier!)
  const globalPriceSorted = [...validMatches].sort((a, b) => {
    if (a.effectivePriceDkk !== b.effectivePriceDkk) {
      return a.effectivePriceDkk - b.effectivePriceDkk;
    }
    return b.fulfilledCount - a.fulfilledCount;
  });
  let globalBestFulfilled = -1;
  for (const m of globalPriceSorted) {
    if (m.fulfilledCount > globalBestFulfilled) {
      globalBestFulfilled = m.fulfilledCount;
      if (!entries.has(m.car.id)) {
        entries.set(m.car.id, {
          plotKey: m.car.id,
          match: m,
          isBase: false,
        });
      }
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
  // Skip empty bottom rows so charts with only 7/8 & 8/8 cars don't waste 50% vertical space
  const minY =
    minFulfilledRaw === maxFulfilled
      ? Math.max(0, minFulfilledRaw - 1)
      : minFulfilledRaw;
  const maxY = maxFulfilled;
  const ySpan = Math.max(1, maxY - minY);

  const usablePlotH = Math.max(40, PLOT_H - PLOT_INNER_Y_PAD * 2);
  const toX = (price: number) =>
    PAD.left + ((price - minPrice) / Math.max(1, maxPrice - minPrice)) * PLOT_W;
  const toY = (fulfilled: number) =>
    PAD.top +
    PLOT_INNER_Y_PAD +
    usablePlotH -
    ((fulfilled - minY) / ySpan) * usablePlotH;

  // True Pareto frontier (non-dominated points sweeping cheapest -> priciest)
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

  const basePoint = baseKey ? pointByKey.get(baseKey) : undefined;
  const altPoint = topAltKey ? pointByKey.get(topAltKey) : undefined;

  const thresholdPrice = topCompromise
    ? topCompromise.baseMatch.effectivePriceDkk * (1 - compromiseMinSavingsPct / 100)
    : null;
  const thresholdX =
    thresholdPrice !== null
      ? Math.max(PAD.left, Math.min(VIEW_W - PAD.right, toX(thresholdPrice)))
      : null;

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
}

export function computeParetoConnector(
  basePoint?: PlottedPoint,
  altPoint?: PlottedPoint,
): { connectorPath: string | null; connectorMid: { x: number; y: number } | null } {
  if (!basePoint || !altPoint || basePoint.plotKey === altPoint.plotKey) {
    return { connectorPath: null, connectorMid: null };
  }

  const bx = basePoint.x;
  const by = basePoint.y;
  const ax = altPoint.x;
  const ay = altPoint.y;
  const dist = Math.hypot(bx - ax, by - ay);
  if (dist < 12) {
    return { connectorPath: null, connectorMid: null };
  }

  const cx = (bx + ax) / 2;
  const cy = Math.max(PAD.top + 8, Math.min(by, ay) - 22);
  const connectorPath = `M ${bx.toFixed(1)} ${by.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`;
  const rawMidX = 0.25 * bx + 0.5 * cx + 0.25 * ax;
  const rawMidY = 0.25 * by + 0.5 * cy + 0.25 * ay - 8;
  const connectorMid = {
    x: Math.max(PAD.left + 60, Math.min(VIEW_W - PAD.right - 60, rawMidX)),
    y: Math.max(PAD.top + 16, Math.min(VIEW_H - PAD.bottom - 14, rawMidY)),
  };

  return { connectorPath, connectorMid };
}
