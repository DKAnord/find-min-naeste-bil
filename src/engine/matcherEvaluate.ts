import { CRITERIA_BY_ID } from '../data/criteria';
import type { CarTrim } from '../types/car';
import type {
  CriterionResult,
  MatchResult,
  PriceBasis,
  SearchState,
} from '../types/criteria';
import { formatDkk } from './formatDa';
import {
  resolveBundleSelections,
  selectBudgetOptimalSoftOptions,
} from './matcherBundles';
import { evaluateEnumMultiCriterion, evaluateNumericCriterion } from './matcherCriteria';
import { evaluateBooleanFeatureCriterion } from './matcherFeatures';
import { isCriterionFulfilled, type PendingOptionalSelection } from './matcherTypes';

function evaluateCarForPriceBasis(
  car: CarTrim,
  state: SearchState,
  basePriceDkk: number,
  priceBasis: PriceBasis,
): MatchResult {
  const criterionResults: Array<CriterionResult | undefined> = new Array(state.criteria.length);
  const pendingOptionals: PendingOptionalSelection[] = [];

  const hasActiveSunroofCriteria = state.criteria.some(
    (c) => c.criterionId === 'sunroofOpenable' && c.value !== false,
  );
  const hasTowbarSelected = state.criteria.some(
    (c) => c.criterionId === 'towbarFactory' && c.value !== false,
  );

  // Pass 1: Evaluate all non-maxPriceDkk criteria; collect optional features for order-independent bundle resolution
  for (let i = 0; i < state.criteria.length; i += 1) {
    const selected = state.criteria[i];
    if (!selected || selected.criterionId === 'maxPriceDkk') continue;

    const def = CRITERIA_BY_ID[selected.criterionId];
    if (!def) continue;

    if (def.type === 'enumMulti') {
      criterionResults[i] = evaluateEnumMultiCriterion(car, selected);
      continue;
    }

    if (def.type === 'minNumber' || def.type === 'maxNumber') {
      criterionResults[i] = evaluateNumericCriterion(car, selected, def, basePriceDkk, 0, {
        hasTowbarSelected,
        priceBasis,
      });
      continue;
    }

    const outcome = evaluateBooleanFeatureCriterion(
      car,
      i,
      selected,
      def,
      priceBasis,
      hasActiveSunroofCriteria,
    );
    if (outcome.kind === 'immediate') {
      criterionResults[i] = outcome.result;
    } else {
      pendingOptionals.push(outcome.pending);
    }
  }

  // Resolve optional packages — with "Budget-fælden" protection when maxPriceDkk is mustHave: true!
  const hardBudgetCriterion = state.criteria.find(
    (c) => c.criterionId === 'maxPriceDkk' && c.mustHave,
  );
  const hardBudgetTarget =
    hardBudgetCriterion !== undefined
      ? typeof hardBudgetCriterion.value === 'number'
        ? hardBudgetCriterion.value
        : Number(hardBudgetCriterion.value)
      : null;

  let chosenOptionals: PendingOptionalSelection[] = pendingOptionals;
  const omittedForBudget = new Set<PendingOptionalSelection>();

  if (
    hardBudgetTarget !== null &&
    Number.isFinite(hardBudgetTarget) &&
    pendingOptionals.length > 0
  ) {
    const mandatoryOpts = pendingOptionals.filter((o) => o.mustHave);
    const softOpts = pendingOptionals.filter((o) => !o.mustHave);

    const mandatoryCost = resolveBundleSelections(mandatoryOpts, priceBasis).totalPriceDkk;
    if (basePriceDkk + mandatoryCost <= hardBudgetTarget && softOpts.length > 0) {
      const fullCost = resolveBundleSelections(pendingOptionals, priceBasis).totalPriceDkk;
      if (basePriceDkk + fullCost > hardBudgetTarget) {
        const optimalSoft = selectBudgetOptimalSoftOptions(
          mandatoryOpts,
          softOpts,
          basePriceDkk,
          hardBudgetTarget,
          priceBasis,
        );
        const optimalSet = new Set(optimalSoft);
        chosenOptionals = [...mandatoryOpts, ...optimalSoft];
        for (const opt of softOpts) {
          if (!optimalSet.has(opt)) {
            omittedForBudget.add(opt);
          }
        }
      }
    }
  }

  const resolvedBundles = resolveBundleSelections(chosenOptionals, priceBasis);
  for (const [idx, res] of resolvedBundles.resultsByIndex.entries()) {
    criterionResults[idx] = res;
  }

  // Mark soft optional features omitted to keep hard budget
  for (const omitted of omittedForBudget) {
    const pricePart =
      omitted.adjustedPriceDkk > 0 ? ` (+${formatDkk(omitted.adjustedPriceDkk)})` : '';
    criterionResults[omitted.criterionIndex] = {
      criterionId: omitted.selected.criterionId,
      status: 'missed',
      detailDa: `Tilvalg${pricePart} udeladt for at holde budgettet på ${formatDkk(hardBudgetTarget!)}`,
      mustHave: omitted.mustHave,
    };
  }

  const addedOptions = resolvedBundles.addedOptions;
  const effectivePriceDkk = basePriceDkk + resolvedBundles.totalPriceDkk;

  // Pass 2: Evaluate maxPriceDkk against final effectivePriceDkk
  for (let i = 0; i < state.criteria.length; i += 1) {
    const selected = state.criteria[i];
    if (!selected || selected.criterionId !== 'maxPriceDkk') continue;

    const def = CRITERIA_BY_ID[selected.criterionId];
    if (!def) continue;

    criterionResults[i] = evaluateNumericCriterion(
      car,
      selected,
      def,
      effectivePriceDkk,
      addedOptions.length,
    );
  }

  const finalResults = criterionResults.filter(
    (item): item is CriterionResult => item !== undefined,
  );

  let fulfilledCount = 0;
  let nearMissCount = 0;
  let passedMustHaves = true;

  for (const res of finalResults) {
    if (isCriterionFulfilled(res.status)) {
      fulfilledCount += 1;
    } else {
      if (res.status === 'near_miss') {
        nearMissCount += 1;
      }
      if (res.mustHave) {
        passedMustHaves = false;
      }
    }
  }

  return {
    car,
    fulfilledCount,
    totalCount: finalResults.length,
    basePriceDkk,
    priceBasis,
    effectivePriceDkk,
    addedOptions,
    criterionResults: finalResults,
    passedMustHaves,
    nearMissCount,
  };
}

/**
 * Evaluates a single CarTrim against a SearchState.
 * Returns null if the car is not eligible for state.marketMode.
 *
 * In 'both' mode, evaluates both 'new' and 'used' with full option pricing & budget
 * optimization and selects the superior / cheaper effective result (never showing a
 * used car with options at a higher price than the brand-new car).
 */
export function evaluateCar(car: CarTrim, state: SearchState): MatchResult | null {
  if (state.marketMode === 'new') {
    if (car.priceNewDkk === null) return null;
    return evaluateCarForPriceBasis(car, state, car.priceNewDkk, 'new');
  }

  if (state.marketMode === 'used') {
    if (car.priceUsed1To3YrDkk === null) return null;
    return evaluateCarForPriceBasis(car, state, car.priceUsed1To3YrDkk, 'used');
  }

  // 'both': evaluate every available basis and pick the best effective outcome
  const newEval =
    car.priceNewDkk !== null
      ? evaluateCarForPriceBasis(car, state, car.priceNewDkk, 'new')
      : null;
  const usedEval =
    car.priceUsed1To3YrDkk !== null
      ? evaluateCarForPriceBasis(car, state, car.priceUsed1To3YrDkk, 'used')
      : null;

  if (!newEval && !usedEval) return null;
  if (!newEval) return usedEval;
  if (!usedEval) return newEval;

  if (newEval.passedMustHaves !== usedEval.passedMustHaves) {
    return newEval.passedMustHaves ? newEval : usedEval;
  }
  if (newEval.fulfilledCount !== usedEval.fulfilledCount) {
    return newEval.fulfilledCount > usedEval.fulfilledCount ? newEval : usedEval;
  }
  // Pick strictly lower effectivePriceDkk (tie-break to 'new' for full warranty)
  return usedEval.effectivePriceDkk < newEval.effectivePriceDkk ? usedEval : newEval;
}
