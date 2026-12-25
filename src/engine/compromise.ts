import type {
  CompromiseSuggestion,
  CriterionId,
  CriterionResult,
  MatchResult,
  SelectedCriterion,
} from '../types/criteria';
import {
  buildExplanationDa,
  buildSameCarOptionDropAlternatives,
  formatCriterionDropLabelDa,
  formatDroppedListDa,
} from './compromiseDrops';
import {
  estimateDroppedProximity,
  MIN_ACCEPTABLE_NUMERIC_PROXIMITY,
  type ScoredCompromise,
  selectParetoDiverseCompromises,
} from './compromiseRanking';
import { isCriterionFulfilled } from './matcherTypes';

export { formatCriterionDropLabelDa, formatDroppedListDa };

export interface CompromiseOptions {
  /** Minimum % savings required to surface a compromise (default 10). */
  compromiseMinSavingsPct?: number;
  /** Maximum number of criteria dropped compared to baseMatch (1 or 2, default 1). */
  maxCompromiseDrop?: 1 | 2;
  /** Maximum number of top compromise suggestions to return (default 3). */
  maxResults?: number;
  /** Optional active criteria list (SearchState is directly assignable to CompromiseOptions). */
  criteria?: readonly SelectedCriterion[];
}

const DEFAULT_MIN_SAVINGS_PCT = 10;
const DEFAULT_MAX_DROP: 1 | 2 = 1;
const DEFAULT_MAX_RESULTS = 3;

/**
 * Finds all Pareto-optimal, gap-aware, deduplicated compromise alternatives relative
 * to a specific `baseMatch` (comparing both competing cars/trims AND dropping an optional
 * equipment package on the same car model).
 */
export function findCompromisesForMatch(
  baseMatch: MatchResult,
  allMatches: readonly MatchResult[],
  options: CompromiseOptions = {},
): CompromiseSuggestion[] {
  const minSavingsPct = Math.max(0, options.compromiseMinSavingsPct ?? DEFAULT_MIN_SAVINGS_PCT);
  const maxDrop: 1 | 2 = options.maxCompromiseDrop === 2 ? 2 : DEFAULT_MAX_DROP;
  const maxResults = Math.max(1, options.maxResults ?? DEFAULT_MAX_RESULTS);

  if (!baseMatch.passedMustHaves) return [];
  if (baseMatch.totalCount < 2 || baseMatch.fulfilledCount < 2) return [];
  if (baseMatch.effectivePriceDkk <= 0) return [];

  const criteriaById = new Map<CriterionId, SelectedCriterion>(
    (options.criteria ?? []).map((c) => [c.criterionId, c]),
  );

  const baseFulfilledIds = new Set<CriterionId>();
  const mustHaveIds = new Set<CriterionId>();

  for (const cr of baseMatch.criterionResults) {
    if (isCriterionFulfilled(cr.status)) {
      baseFulfilledIds.add(cr.criterionId);
    }
    if (cr.mustHave) {
      mustHaveIds.add(cr.criterionId);
    }
  }

  interface RawCandidateInput {
    alt: MatchResult;
    budgetFlippedToMet: boolean;
    isSameCarDrop: boolean;
  }

  const candidatePool: RawCandidateInput[] = [
    ...allMatches
      .filter((m) => m.passedMustHaves && m.car.id !== baseMatch.car.id)
      .map((alt) => ({ alt, budgetFlippedToMet: false, isSameCarDrop: false })),
    ...buildSameCarOptionDropAlternatives(baseMatch, maxDrop, options.criteria).map((item) => ({
      alt: item.match,
      budgetFlippedToMet: item.budgetFlippedToMet,
      isSameCarDrop: true,
    })),
  ];

  const scoredCandidates: ScoredCompromise[] = [];

  for (const { alt, budgetFlippedToMet, isSameCarDrop } of candidatePool) {
    if (!alt.passedMustHaves) continue;
    if (alt.effectivePriceDkk >= baseMatch.effectivePriceDkk) continue;

    // Allow same-car drop with equal fulfilledCount ONLY when dropping an option flipped maxPriceDkk to 'met'
    const allowedEqualFulfilled = isSameCarDrop && budgetFlippedToMet;
    if (!allowedEqualFulfilled && alt.fulfilledCount >= baseMatch.fulfilledCount) continue;
    if (alt.fulfilledCount < baseMatch.fulfilledCount - maxDrop) continue;

    const savingsDkk = baseMatch.effectivePriceDkk - alt.effectivePriceDkk;
    const savingsPct = (savingsDkk / baseMatch.effectivePriceDkk) * 100;

    if (savingsPct < minSavingsPct - 1e-9) continue;

    const altResultsById = new Map<CriterionId, CriterionResult>(
      alt.criterionResults.map((cr) => [cr.criterionId, cr]),
    );

    const criteriaDropped: CriterionId[] = [];
    for (const id of baseFulfilledIds) {
      const altRes = altResultsById.get(id);
      if (!altRes || !isCriterionFulfilled(altRes.status)) {
        criteriaDropped.push(id);
      }
    }

    if (criteriaDropped.length < 1 || criteriaDropped.length > maxDrop) continue;
    if (criteriaDropped.some((id) => mustHaveIds.has(id))) continue;

    // Gap-awareness: measure near-misses and reject absurd numeric category mismatches (>35% below requirement)
    let droppedNearMissCount = 0;
    const numericProximities: number[] = [];
    let hasExtremeGap = false;

    for (const droppedId of criteriaDropped) {
      const altRes = altResultsById.get(droppedId);
      if (altRes?.status === 'near_miss') {
        droppedNearMissCount += 1;
      }

      const prox = estimateDroppedProximity(alt, droppedId, criteriaById);
      if (prox !== null) {
        numericProximities.push(prox);
        if (prox < MIN_ACCEPTABLE_NUMERIC_PROXIMITY) {
          hasExtremeGap = true;
        }
      }
    }

    if (hasExtremeGap) continue;

    const minNumericProximity =
      numericProximities.length > 0 ? Math.min(...numericProximities) : 1;
    const avgNumericProximity =
      numericProximities.length > 0
        ? numericProximities.reduce((sum, p) => sum + p, 0) / numericProximities.length
        : 1;

    scoredCandidates.push({
      suggestion: {
        baseMatch,
        alternativeMatch: alt,
        criteriaDropped,
        savingsDkk,
        savingsPct: Math.round(savingsPct * 10) / 10,
        explanationDa: buildExplanationDa(
          baseMatch,
          alt,
          criteriaDropped,
          savingsDkk,
          savingsPct,
          budgetFlippedToMet,
        ),
      },
      droppedNearMissCount,
      avgNumericProximity,
      minNumericProximity,
    });
  }

  return selectParetoDiverseCompromises(scoredCandidates, baseMatch.car.id, maxResults);
}

/**
 * Convenience helper for individual car cards: returns the single best smart compromise
 * alternative for `baseMatch`, or `null` if none meets the savings threshold.
 */
export function findCompromiseForMatch(
  baseMatch: MatchResult,
  allMatches: readonly MatchResult[],
  options: CompromiseOptions = {},
): CompromiseSuggestion | null {
  const results = findCompromisesForMatch(baseMatch, allMatches, {
    ...options,
    maxResults: 1,
  });
  return results[0] ?? null;
}

/**
 * Dedicated helper for same-car optional package savings (e.g. dropping a 15.000 kr.
 * sunroof or Advanced-pakke on a 350.000 kr. car saves ~4.3% — below a 10% cross-car
 * threshold, yet a highly actionable Danish buyer tip!).
 */
export function findOptionSavingsTip(
  baseMatch: MatchResult,
  options: { minSavingsDkk?: number; criteria?: readonly SelectedCriterion[] } = {},
): CompromiseSuggestion | null {
  const minSavingsDkk = options.minSavingsDkk ?? 10_000;
  if (!baseMatch.passedMustHaves || baseMatch.addedOptions.length === 0) return null;
  if (baseMatch.totalCount < 2 || baseMatch.fulfilledCount < 2) return null;
  if (baseMatch.effectivePriceDkk <= 0) return null;

  const drops = buildSameCarOptionDropAlternatives(baseMatch, 1, options.criteria);
  let best: CompromiseSuggestion | null = null;

  for (const drop of drops) {
    const savingsDkk = baseMatch.effectivePriceDkk - drop.match.effectivePriceDkk;
    if (savingsDkk < minSavingsDkk) continue;

    const savingsPct = (savingsDkk / baseMatch.effectivePriceDkk) * 100;
    const candidate: CompromiseSuggestion = {
      baseMatch,
      alternativeMatch: drop.match,
      criteriaDropped: drop.droppedOptionIds,
      savingsDkk,
      savingsPct: Math.round(savingsPct * 10) / 10,
      explanationDa: buildExplanationDa(
        baseMatch,
        drop.match,
        drop.droppedOptionIds,
        savingsDkk,
        savingsPct,
        drop.budgetFlippedToMet,
      ),
    };

    if (!best || candidate.savingsDkk > best.savingsDkk) {
      best = candidate;
    }
  }

  return best;
}

/**
 * Top-level Pareto Compromise Engine ("7 af 8" vs "6 af 8 til >=10 % lavere pris").
 *
 * Benchmarks against the CHEAPEST eligible car achieving the highest fulfilledCount
 * (`topFulfilled`), so every surfaced compromise represents a genuine saving over the
 * most affordable way to achieve top fulfillment.
 */
export function findTopCompromises(
  matches: readonly MatchResult[],
  options: CompromiseOptions = {},
): CompromiseSuggestion[] {
  const passed = matches.filter((m) => m.passedMustHaves);
  if (passed.length === 0) return [];

  const totalCount = passed[0]?.totalCount ?? 0;
  if (totalCount < 2) return [];

  let topFulfilled = 0;
  for (const m of passed) {
    if (m.fulfilledCount > topFulfilled) {
      topFulfilled = m.fulfilledCount;
    }
  }

  if (topFulfilled < 2) return [];

  // Pick the cheapest car at topFulfilled as the honest reference benchmark
  const topTier = passed.filter((m) => m.fulfilledCount === topFulfilled);
  topTier.sort((a, b) => {
    if (a.effectivePriceDkk !== b.effectivePriceDkk) {
      return a.effectivePriceDkk - b.effectivePriceDkk;
    }
    if (b.nearMissCount !== a.nearMissCount) {
      return b.nearMissCount - a.nearMissCount;
    }
    if (b.car.warrantyYears !== a.car.warrantyYears) {
      return b.car.warrantyYears - a.car.warrantyYears;
    }
    return a.car.id.localeCompare(b.car.id);
  });

  const baseMatch = topTier[0];
  if (!baseMatch) return [];

  return findCompromisesForMatch(baseMatch, passed, options);
}
