import { CRITERIA_BY_ID } from '../data/criteria';
import type { CarTrim } from '../types/car';
import type {
  CriterionId,
  MatchResult,
  SelectedCriterion,
  SortOption,
} from '../types/criteria';
import { getNumericMetric } from './matcherCriteria';
import { isCriterionFulfilled } from './matcherTypes';

const GAP_SENSITIVE_MIN_CRITERIA = new Set<CriterionId>([
  'trunkLiters',
  'trunkMaxLiters',
  'towWeightKg',
  'wltpRangeKm',
  'realWorldRangeKm',
  'seats',
  'isofixCount',
]);

/**
 * Computes a proximity ratio (0..1) for a missed numeric criterion, or null if not applicable.
 * Used to penalize absurdly huge shortfalls (e.g. 231 L microcar vs 500 L requirement = 0.46).
 */
export function getNumericShortfallRatio(
  car: CarTrim,
  criterionId: CriterionId,
  target: number,
  effectivePriceDkk: number,
): number | null {
  if (!Number.isFinite(target) || target <= 0) return null;
  const def = CRITERIA_BY_ID[criterionId];
  if (!def) return null;
  const actual = getNumericMetric(car, criterionId, effectivePriceDkk);
  if (actual === undefined || actual === null || !Number.isFinite(actual)) {
    return 0;
  }

  if (def.type === 'minNumber') {
    return Math.max(0, Math.min(1, actual / target));
  }
  if (def.type === 'maxNumber') {
    if (actual <= target) return 1;
    return Math.max(0, Math.min(1, target / actual));
  }
  return null;
}

/**
 * Hardened "Mest værdi for pengene" score:
 * - Rewards fulfillment ratio quadratically (so 7/8 strongly beats cheap 3/8 microcars).
 * - Heavily penalizes severe numeric shortfalls (< 65% of target on trunk, tow, range, seats, ISOFIX).
 * - Normalizes cleanly against effectivePriceDkk.
 */
export function computeValueScore(
  match: MatchResult,
  criteria?: readonly SelectedCriterion[],
): number {
  const safePrice = Math.max(match.effectivePriceDkk, 100_000);
  if (match.totalCount === 0) {
    return 1_000_000 / safePrice;
  }

  const ratio = (match.fulfilledCount + match.nearMissCount * 0.25) / match.totalCount;
  let penaltyMultiplier = 1;

  if (criteria && criteria.length > 0) {
    const criteriaById = new Map(criteria.map((c) => [c.criterionId, c]));
    for (const cr of match.criterionResults) {
      if (isCriterionFulfilled(cr.status) || cr.status === 'near_miss') continue;
      if (!GAP_SENSITIVE_MIN_CRITERIA.has(cr.criterionId)) continue;

      const sel = criteriaById.get(cr.criterionId);
      if (!sel || typeof sel.value !== 'number') continue;

      const prox = getNumericShortfallRatio(
        match.car,
        cr.criterionId,
        sel.value,
        match.effectivePriceDkk,
      );
      if (prox !== null && prox < 0.65) {
        // Severe mismatch (e.g. 231 L vs 500 L or 0 kg vs 1500 kg)
        penaltyMultiplier *= Math.max(0.2, prox * 0.65);
      }
    }
  }

  return ((ratio * ratio * penaltyMultiplier) * 1_000_000) / safePrice;
}

/**
 * Transitive best_match comparator:
 * 1. fulfilledCount DESC
 * 2. effectivePriceDkk ASC with a gentle capped near-miss tie-break bonus (max 15.000 kr.
 *    equivalent, 10.000 kr. per near_miss) — prevents 200.000 kr. price inversions while
 *    still letting a near-miss car within ~10-15k beat an otherwise equal car.
 * 3. nearMissCount DESC
 * 4. effectivePriceDkk ASC
 * 5. warrantyYears DESC
 */
export function compareBestMatch(a: MatchResult, b: MatchResult): number {
  if (b.fulfilledCount !== a.fulfilledCount) {
    return b.fulfilledCount - a.fulfilledCount;
  }

  const rankPriceA = a.effectivePriceDkk - Math.min(a.nearMissCount * 10_000, 15_000);
  const rankPriceB = b.effectivePriceDkk - Math.min(b.nearMissCount * 10_000, 15_000);
  if (rankPriceA !== rankPriceB) {
    return rankPriceA - rankPriceB;
  }

  if (b.nearMissCount !== a.nearMissCount) {
    return b.nearMissCount - a.nearMissCount;
  }
  if (a.effectivePriceDkk !== b.effectivePriceDkk) {
    return a.effectivePriceDkk - b.effectivePriceDkk;
  }
  if (b.car.warrantyYears !== a.car.warrantyYears) {
    return b.car.warrantyYears - a.car.warrantyYears;
  }
  return a.car.id.localeCompare(b.car.id);
}

/**
 * Returns a new array of MatchResults sorted by the requested SortOption.
 */
export function sortMatchResults(
  results: readonly MatchResult[],
  sortBy: SortOption,
  criteria?: readonly SelectedCriterion[],
): MatchResult[] {
  const copy = [...results];

  if (sortBy === 'best_value') {
    const scores = new Map<MatchResult, number>(
      copy.map((item) => [item, computeValueScore(item, criteria)]),
    );
    copy.sort((a, b) => {
      const scoreA = scores.get(a) ?? 0;
      const scoreB = scores.get(b) ?? 0;
      if (Math.abs(scoreB - scoreA) > 1e-6) {
        return scoreB - scoreA;
      }
      return compareBestMatch(a, b);
    });
    return copy;
  }

  copy.sort((a, b) => {
    switch (sortBy) {
      case 'lowest_price': {
        if (a.effectivePriceDkk !== b.effectivePriceDkk) {
          return a.effectivePriceDkk - b.effectivePriceDkk;
        }
        return compareBestMatch(a, b);
      }
      case 'highest_range': {
        const rangeA = a.car.wltpRangeKm ?? -1;
        const rangeB = b.car.wltpRangeKm ?? -1;
        if (rangeB !== rangeA) return rangeB - rangeA;
        return compareBestMatch(a, b);
      }
      case 'largest_trunk': {
        if (b.car.trunkLiters !== a.car.trunkLiters) {
          return b.car.trunkLiters - a.car.trunkLiters;
        }
        return compareBestMatch(a, b);
      }
      case 'highest_tow': {
        if (b.car.towWeightKg !== a.car.towWeightKg) {
          return b.car.towWeightKg - a.car.towWeightKg;
        }
        return compareBestMatch(a, b);
      }
      case 'best_match':
      default:
        return compareBestMatch(a, b);
    }
  });

  return copy;
}
