import { CRITERIA_BY_ID } from '../data/criteria';
import type { CarTrim } from '../types/car';
import type { CriterionId, MatchResult, SearchState } from '../types/criteria';
import { evaluateCar } from './matcherEvaluate';
import { compareBestMatch, sortMatchResults } from './matcherScoring';
import {
  type BlockingCriterionSummary,
  isCriterionFulfilled,
  type MatchCarsOutput,
} from './matcherTypes';

export {
  BUNDLE_INCLUDED_SUFFIX,
  isCriterionFulfilled,
  type BlockingCriterionSummary,
  type MatchCarsOutput,
  type OptionPackageSummary,
  type OptionPricingBreakdown,
  type ResolvedMarketPrice,
} from './matcherTypes';

export {
  adjustOptionPriceForMarket,
  getOptionPricingBreakdown,
  resolveMarketPrice,
} from './matcherPricing';

export {
  evaluateEnumMultiCriterion,
  evaluateNumericCriterion,
  getNumericMetric,
} from './matcherCriteria';

export {
  getCanonicalBundleKey,
  resolveBundleSelections,
  selectBudgetOptimalSoftOptions,
} from './matcherBundles';

export {
  evaluateBooleanFeatureCriterion,
  type BooleanFeatureOutcome,
} from './matcherFeatures';

export { evaluateCar } from './matcherEvaluate';

export {
  compareBestMatch,
  computeValueScore,
  getNumericShortfallRatio,
  sortMatchResults,
} from './matcherScoring';

/**
 * Evaluates all cars against SearchState, filters to cars passing all mustHave rules,
 * and sorts according to state.sortBy.
 */
export function matchCars(cars: readonly CarTrim[], state: SearchState): MatchResult[] {
  const passed: MatchResult[] = [];
  for (const car of cars) {
    const result = evaluateCar(car, state);
    if (result && result.passedMustHaves) {
      passed.push(result);
    }
  }
  return sortMatchResults(passed, state.sortBy, state.criteria);
}

/**
 * Richer version of matchCars that also returns blocked cars and which mustHave
 * criteria blocked the most candidates (ideal for helpful Danish empty-state UI).
 */
export function matchCarsDetailed(
  cars: readonly CarTrim[],
  state: SearchState,
): MatchCarsOutput {
  const allEligible: MatchResult[] = [];
  const passed: MatchResult[] = [];
  const blocked: MatchResult[] = [];
  const blockCounts = new Map<CriterionId, number>();

  for (const car of cars) {
    const result = evaluateCar(car, state);
    if (!result) continue;
    allEligible.push(result);

    if (result.passedMustHaves) {
      passed.push(result);
    } else {
      blocked.push(result);
      for (const cr of result.criterionResults) {
        if (cr.mustHave && !isCriterionFulfilled(cr.status)) {
          blockCounts.set(cr.criterionId, (blockCounts.get(cr.criterionId) ?? 0) + 1);
        }
      }
    }
  }

  const countMissedMustHaves = (m: MatchResult): number =>
    m.criterionResults.reduce(
      (acc, cr) => acc + (cr.mustHave && !isCriterionFulfilled(cr.status) ? 1 : 0),
      0,
    );

  blocked.sort((a, b) => {
    const missDiff = countMissedMustHaves(a) - countMissedMustHaves(b);
    if (missDiff !== 0) return missDiff;
    return compareBestMatch(a, b);
  });

  const blockingCriteria: BlockingCriterionSummary[] = Array.from(blockCounts.entries())
    .map(([criterionId, failedCount]) => ({
      criterionId,
      labelDa: CRITERIA_BY_ID[criterionId]?.shortLabelDa ?? criterionId,
      failedCount,
    }))
    .sort((a, b) => b.failedCount - a.failedCount);

  return {
    matches: sortMatchResults(passed, state.sortBy, state.criteria),
    allEligible: sortMatchResults(allEligible, 'best_match'),
    blockedByMustHave: blocked,
    blockingCriteria,
    eligibleCount: allEligible.length,
  };
}
