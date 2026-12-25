import type {
  CompromiseSuggestion,
  CriterionId,
  MatchResult,
  SelectedCriterion,
} from '../types/criteria';
import { parseDanishInt } from './compromiseDrops';
import { getNumericShortfallRatio } from './matcherScoring';

/** Numeric criteria where dropping >35% below target produces absurd category mismatches (e.g. Aygo X for 500 L family). */
const EXTREME_GAP_SENSITIVE_CRITERIA = new Set<CriterionId>([
  'trunkLiters',
  'trunkMaxLiters',
  'towWeightKg',
  'wltpRangeKm',
  'realWorldRangeKm',
  'seats',
  'isofixCount',
]);

export const MIN_ACCEPTABLE_NUMERIC_PROXIMITY = 0.65;

export interface ScoredCompromise {
  suggestion: CompromiseSuggestion;
  droppedNearMissCount: number;
  avgNumericProximity: number;
  minNumericProximity: number;
}

/**
 * Estimates proximity (0..1) of a dropped numeric criterion on `alt`.
 * Uses exact target from options.criteria when available, else infers cleanly from detailDa.
 */
export function estimateDroppedProximity(
  alt: MatchResult,
  criterionId: CriterionId,
  criteriaById: Map<CriterionId, SelectedCriterion>,
): number | null {
  if (!EXTREME_GAP_SENSITIVE_CRITERIA.has(criterionId)) return null;

  const selected = criteriaById.get(criterionId);
  if (selected && typeof selected.value === 'number') {
    return getNumericShortfallRatio(alt.car, criterionId, selected.value, alt.effectivePriceDkk);
  }

  // Fallback inference from alt's CriterionResult detailDa
  const res = alt.criterionResults.find((cr) => cr.criterionId === criterionId);
  if (!res) return null;

  if (/\(0\s*(?:kg|L)\)/i.test(res.detailDa) || /ikke relevant/i.test(res.detailDa)) {
    return 0;
  }

  // e.g. "231 L (269 L under dit krav)" or "475 km WLTP (25 km under dit krav)"
  const underMatch = res.detailDa.match(
    /^([\d.,]+)\s*[^\d(]*\(([\d.,]+)\s*[^)]*under dit krav\)/i,
  );
  if (underMatch) {
    const actual = parseDanishInt(underMatch[1]!);
    const diff = parseDanishInt(underMatch[2]!);
    if (actual !== null && diff !== null && actual + diff > 0) {
      return Math.max(0, Math.min(1, actual / (actual + diff)));
    }
  }

  // e.g. "5 sæder (krav: min. 7)"
  const minMatch = res.detailDa.match(/^([\d.,]+)\s*[^\d(]*\(krav:\s*min\.\s*([\d.,]+)\)/i);
  if (minMatch) {
    const actual = parseDanishInt(minMatch[1]!);
    const target = parseDanishInt(minMatch[2]!);
    if (actual !== null && target !== null && target > 0) {
      return Math.max(0, Math.min(1, actual / target));
    }
  }

  return null;
}

function isSubsetOf(subset: readonly CriterionId[], superset: readonly CriterionId[]): boolean {
  if (subset.length > superset.length) return false;
  const superSetLookup = new Set(superset);
  return subset.every((id) => superSetLookup.has(id));
}

function compareWithinDropSignature(a: ScoredCompromise, b: ScoredCompromise): number {
  // Within the same dropped criterion (e.g. both drop trunkLiters):
  // 1. Prefer candidates that are a near_miss on the dropped criterion (e.g. 470 L vs 500 L)
  if (b.droppedNearMissCount !== a.droppedNearMissCount) {
    return b.droppedNearMissCount - a.droppedNearMissCount;
  }
  // 2. Prefer higher fulfillment
  if (b.suggestion.alternativeMatch.fulfilledCount !== a.suggestion.alternativeMatch.fulfilledCount) {
    return b.suggestion.alternativeMatch.fulfilledCount - a.suggestion.alternativeMatch.fulfilledCount;
  }
  // 3. Higher percentage savings
  if (Math.abs(b.suggestion.savingsPct - a.suggestion.savingsPct) > 1e-6) {
    return b.suggestion.savingsPct - a.suggestion.savingsPct;
  }
  // 4. Closer proximity to requirement
  if (Math.abs(b.avgNumericProximity - a.avgNumericProximity) > 0.02) {
    return b.avgNumericProximity - a.avgNumericProximity;
  }
  return b.suggestion.alternativeMatch.car.warrantyYears - a.suggestion.alternativeMatch.car.warrantyYears;
}

function compareOverallCompromiseRank(a: ScoredCompromise, b: ScoredCompromise): number {
  // 1. Fewer dropped criteria first (prefer dropping 1 wish over 2)
  if (a.suggestion.criteriaDropped.length !== b.suggestion.criteriaDropped.length) {
    return a.suggestion.criteriaDropped.length - b.suggestion.criteriaDropped.length;
  }
  // 2. Higher percentage savings first
  if (Math.abs(b.suggestion.savingsPct - a.suggestion.savingsPct) > 1e-6) {
    return b.suggestion.savingsPct - a.suggestion.savingsPct;
  }
  // 3. Near-miss on dropped criterion (barely gave anything up)
  if (b.droppedNearMissCount !== a.droppedNearMissCount) {
    return b.droppedNearMissCount - a.droppedNearMissCount;
  }
  // 4. Higher fulfilled count
  if (b.suggestion.alternativeMatch.fulfilledCount !== a.suggestion.alternativeMatch.fulfilledCount) {
    return b.suggestion.alternativeMatch.fulfilledCount - a.suggestion.alternativeMatch.fulfilledCount;
  }
  // 5. Higher DKK savings
  if (b.suggestion.savingsDkk !== a.suggestion.savingsDkk) {
    return b.suggestion.savingsDkk - a.suggestion.savingsDkk;
  }
  // 6. Better warranty as quality tie-breaker
  if (b.suggestion.alternativeMatch.car.warrantyYears !== a.suggestion.alternativeMatch.car.warrantyYears) {
    return b.suggestion.alternativeMatch.car.warrantyYears - a.suggestion.alternativeMatch.car.warrantyYears;
  }
  return a.suggestion.alternativeMatch.car.id.localeCompare(b.suggestion.alternativeMatch.car.id);
}

/**
 * Pareto dominance pruning + drop-signature & car-ID deduplication, returning up to `maxResults`.
 */
export function selectParetoDiverseCompromises(
  scoredCandidates: readonly ScoredCompromise[],
  baseCarId: string,
  maxResults: number,
): CompromiseSuggestion[] {
  if (scoredCandidates.length === 0) return [];

  // Pareto dominance pruning (protecting near-miss quality on dropped criteria so
  // e.g. a 470 L near-miss family SUV is not dominated by a cheaper 350 L hatchback)
  const paretoOptimal = scoredCandidates.filter((candA, idxA) => {
    for (let idxB = 0; idxB < scoredCandidates.length; idxB += 1) {
      if (idxA === idxB) continue;
      const candB = scoredCandidates[idxB]!;

      const betterOrEqualFulfilled =
        candB.suggestion.alternativeMatch.fulfilledCount >=
        candA.suggestion.alternativeMatch.fulfilledCount;
      const betterOrEqualPrice =
        candB.suggestion.alternativeMatch.effectivePriceDkk <=
        candA.suggestion.alternativeMatch.effectivePriceDkk;
      const subsetDrops = isSubsetOf(
        candB.suggestion.criteriaDropped,
        candA.suggestion.criteriaDropped,
      );
      const betterOrEqualNearMiss = candB.droppedNearMissCount >= candA.droppedNearMissCount;

      if (
        !betterOrEqualFulfilled ||
        !betterOrEqualPrice ||
        !subsetDrops ||
        !betterOrEqualNearMiss
      ) {
        continue;
      }

      const strictlyBetter =
        candB.suggestion.alternativeMatch.fulfilledCount >
          candA.suggestion.alternativeMatch.fulfilledCount ||
        candB.suggestion.alternativeMatch.effectivePriceDkk <
          candA.suggestion.alternativeMatch.effectivePriceDkk ||
        candB.suggestion.criteriaDropped.length < candA.suggestion.criteriaDropped.length ||
        candB.droppedNearMissCount > candA.droppedNearMissCount;

      if (strictlyBetter) {
        return false;
      }
    }
    return true;
  });

  // Deduplicate by unique dropped-criteria signature so each suggestion offers a distinct trade-off
  const bestByDropSignature = new Map<string, ScoredCompromise>();
  for (const scored of paretoOptimal) {
    const signature = [...scored.suggestion.criteriaDropped].sort().join('|');
    const existing = bestByDropSignature.get(signature);
    if (!existing || compareWithinDropSignature(scored, existing) < 0) {
      bestByDropSignature.set(signature, scored);
    }
  }

  const deduped = Array.from(bestByDropSignature.values()).sort(compareOverallCompromiseRank);

  // Deduplicate by alternative car ID so the same car isn't repeated with multiple drop sets
  const seenCarIds = new Set<string>();
  const diverse: CompromiseSuggestion[] = [];
  for (const item of deduped) {
    const alt = item.suggestion.alternativeMatch;
    const key =
      alt.car.id === baseCarId
        ? `same-car:${alt.car.id}:${item.suggestion.criteriaDropped.join(',')}`
        : alt.car.id;
    if (seenCarIds.has(key)) continue;
    seenCarIds.add(key);
    diverse.push(item.suggestion);
    if (diverse.length >= maxResults) break;
  }

  return diverse;
}
