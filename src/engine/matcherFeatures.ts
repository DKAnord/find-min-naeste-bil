import type { CarTrim, FeatureAvailability, FeatureKey } from '../types/car';
import type {
  CriterionDefinition,
  CriterionResult,
  PriceBasis,
  SelectedCriterion,
} from '../types/criteria';
import { getCanonicalBundleKey } from './matcherBundles';
import { adjustOptionPriceForMarket } from './matcherPricing';
import type { PendingOptionalSelection } from './matcherTypes';

function buildPendingOptional(
  criterionIndex: number,
  selected: SelectedCriterion,
  def: CriterionDefinition,
  featureKey: FeatureKey,
  availability: FeatureAvailability,
  priceBasis: PriceBasis,
): PendingOptionalSelection {
  return {
    criterionIndex,
    selected,
    def,
    featureKey,
    availability,
    bundleKey: getCanonicalBundleKey(featureKey, availability),
    bundleId: availability.bundleId?.trim().toLowerCase() || undefined,
    includesBundles: (availability.includesBundles ?? [])
      .map((b) => b.trim().toLowerCase())
      .filter(Boolean),
    adjustedPriceDkk: adjustOptionPriceForMarket(
      availability.optionPriceDkk ?? 0,
      featureKey,
      priceBasis,
    ),
    noteDa: availability.noteDa?.trim() ?? '',
    mustHave: selected.mustHave,
  };
}

export type BooleanFeatureOutcome =
  | { kind: 'immediate'; result: CriterionResult }
  | { kind: 'optional'; pending: PendingOptionalSelection };

/**
 * Evaluates a boolean equipment feature criterion, including coupled Danish roof rules:
 * - `panoramicFixedGlass` ("Glastag / panorama") is also satisfied by an openable sunroof,
 *   sharing the optional sunroof package without double-charging when both are selected.
 * - `sunroofOpenable` ("Soltag der kan åbnes") treats a standard fixed panoramic glass roof
 *   as a `near_miss` with explicit Danish explanation.
 */
export function evaluateBooleanFeatureCriterion(
  car: CarTrim,
  criterionIndex: number,
  selected: SelectedCriterion,
  def: CriterionDefinition,
  priceBasis: PriceBasis,
  hasActiveSunroofCriteria: boolean,
): BooleanFeatureOutcome {
  const featureKey = def.featureKey;
  if (!featureKey) {
    return {
      kind: 'immediate',
      result: {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: 'Ikke tilgængelig',
        mustHave: selected.mustHave,
      },
    };
  }

  const desired = selected.value !== false;
  const availability = car.features[featureKey];

  if (!desired) {
    if (!availability || availability.status === 'unavailable') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: 'Ikke monteret',
          mustHave: selected.mustHave,
        },
      };
    }
    if (availability.status === 'optional') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: 'Fravalgt tilvalg',
          mustHave: selected.mustHave,
        },
      };
    }
    return {
      kind: 'immediate',
      result: {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: 'Standardudstyr (kan ikke fravælges)',
        mustHave: selected.mustHave,
      },
    };
  }

  // Special Rule 1: panoramicFixedGlass ("Glastag / panorama") is also satisfied by an openable sunroof
  if (featureKey === 'panoramicFixedGlass') {
    const fixedGlass = car.features.panoramicFixedGlass;
    const openable = car.features.sunroofOpenable;

    if (fixedGlass?.status === 'standard') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: fixedGlass.noteDa ? `Standard (${fixedGlass.noteDa})` : 'Standard',
          mustHave: selected.mustHave,
        },
      };
    }
    if (openable?.status === 'standard') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: 'Standard (åbneligt soltag)',
          mustHave: selected.mustHave,
        },
      };
    }

    const fixedOptional = fixedGlass?.status === 'optional' ? fixedGlass : undefined;
    const openableOptional = openable?.status === 'optional' ? openable : undefined;

    if (fixedOptional || openableOptional) {
      let chosenKey: FeatureKey = 'panoramicFixedGlass';
      let chosenAvailability: FeatureAvailability;

      if (hasActiveSunroofCriteria && openableOptional) {
        chosenKey = 'sunroofOpenable';
        chosenAvailability = openableOptional;
      } else if (fixedOptional && openableOptional) {
        const fixedPrice = fixedOptional.optionPriceDkk ?? 0;
        const openablePrice = openableOptional.optionPriceDkk ?? 0;
        if (openablePrice < fixedPrice) {
          chosenKey = 'sunroofOpenable';
          chosenAvailability = openableOptional;
        } else {
          chosenKey = 'panoramicFixedGlass';
          chosenAvailability = fixedOptional;
        }
      } else if (fixedOptional) {
        chosenKey = 'panoramicFixedGlass';
        chosenAvailability = fixedOptional;
      } else {
        chosenKey = 'sunroofOpenable';
        chosenAvailability = openableOptional!;
      }

      return {
        kind: 'optional',
        pending: buildPendingOptional(
          criterionIndex,
          selected,
          def,
          chosenKey,
          chosenAvailability,
          priceBasis,
        ),
      };
    }

    return {
      kind: 'immediate',
      result: {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: fixedGlass?.noteDa ?? 'Ikke tilgængelig',
        mustHave: selected.mustHave,
      },
    };
  }

  // Special Rule 2: sunroofOpenable ("Soltag der kan åbnes")
  if (featureKey === 'sunroofOpenable') {
    if (availability?.status === 'standard') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: availability.noteDa ? `Standard (${availability.noteDa})` : 'Standard',
          mustHave: selected.mustHave,
        },
      };
    }

    if (availability?.status === 'optional') {
      return {
        kind: 'optional',
        pending: buildPendingOptional(
          criterionIndex,
          selected,
          def,
          'sunroofOpenable',
          availability,
          priceBasis,
        ),
      };
    }

    const fixedGlass = car.features.panoramicFixedGlass;
    if (fixedGlass?.status === 'standard') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'near_miss',
          detailDa: 'Har fast panoramaglastag (kan ikke åbnes)',
          mustHave: selected.mustHave,
        },
      };
    }
    if (fixedGlass?.status === 'optional') {
      return {
        kind: 'immediate',
        result: {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa:
            availability?.noteDa ?? 'Kun fast panoramaglastag som tilvalg (kan ikke åbnes)',
          mustHave: selected.mustHave,
        },
      };
    }
    return {
      kind: 'immediate',
      result: {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: availability?.noteDa ?? 'Ikke tilgængelig',
        mustHave: selected.mustHave,
      },
    };
  }

  // Standard boolean feature evaluation
  if (availability?.status === 'standard') {
    return {
      kind: 'immediate',
      result: {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: availability.noteDa ? `Standard (${availability.noteDa})` : 'Standard',
        mustHave: selected.mustHave,
      },
    };
  }

  if (availability?.status === 'optional') {
    return {
      kind: 'optional',
      pending: buildPendingOptional(
        criterionIndex,
        selected,
        def,
        featureKey,
        availability,
        priceBasis,
      ),
    };
  }

  return {
    kind: 'immediate',
    result: {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: availability?.noteDa ?? 'Ikke tilgængelig',
      mustHave: selected.mustHave,
    },
  };
}
