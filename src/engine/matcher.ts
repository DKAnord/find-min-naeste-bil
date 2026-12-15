import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
  type CarTrim,
  type FeatureAvailability,
  type FeatureKey,
} from '../types/car';
import { CRITERIA_BY_ID } from '../data/criteria';
import type {
  AddedOption,
  CriterionDefinition,
  CriterionId,
  CriterionResult,
  CriterionStatus,
  MarketMode,
  MatchResult,
  PriceBasis,
  SearchState,
  SelectedCriterion,
  SortOption,
} from '../types/criteria';
import { formatDkk, formatNumberDa } from './formatDa';

export interface ResolvedMarketPrice {
  basePriceDkk: number;
  priceBasis: PriceBasis;
}

export interface OptionPricingBreakdown {
  /** True when the car requires one or more optional equipment packages to meet selected criteria. */
  hasRequiredOptions: boolean;
  basePriceDkk: number;
  addedOptionsTotalDkk: number;
  effectivePriceDkk: number;
  addedOptions: AddedOption[];
}

/**
 * Computes a transparent Danish option-pricing breakdown for a MatchResult
 * (`Basispris` + line-by-line `addedOptions` -> `Samlet ca.-pris`).
 */
export function getOptionPricingBreakdown(match: MatchResult): OptionPricingBreakdown {
  const addedOptionsTotalDkk = match.addedOptions.reduce(
    (sum, opt) => sum + opt.priceDkk,
    0,
  );
  return {
    hasRequiredOptions: match.addedOptions.length > 0,
    basePriceDkk: match.basePriceDkk,
    addedOptionsTotalDkk,
    effectivePriceDkk: match.effectivePriceDkk,
    addedOptions: match.addedOptions,
  };
}

export interface BlockingCriterionSummary {
  criterionId: CriterionId;
  labelDa: string;
  failedCount: number;
}

export interface MatchCarsOutput {
  /** Eligible cars passing all mustHave criteria, sorted by state.sortBy. */
  matches: MatchResult[];
  /** All eligible cars for state.marketMode (including those failing mustHaves), sorted by best_match. */
  allEligible: MatchResult[];
  /** Eligible cars that failed at least one mustHave, sorted by fewest missed mustHaves then fulfilledCount desc. */
  blockedByMustHave: MatchResult[];
  /** Which mustHave criteria eliminated the most cars (useful when matches.length === 0). */
  blockingCriteria: BlockingCriterionSummary[];
  /** Total cars in input with a valid price for state.marketMode. */
  eligibleCount: number;
}

/**
 * Returns true when a criterion status counts as fulfilled (either standard or via option package).
 */
export function isCriterionFulfilled(status: CriterionStatus): boolean {
  return status === 'met' || status === 'met_via_option';
}

/**
 * Resolves the base price and price basis ('new' | 'used') for a car under the chosen MarketMode.
 * Returns null if the car is not eligible in the selected market mode.
 */
export function resolveMarketPrice(
  car: CarTrim,
  marketMode: MarketMode,
): ResolvedMarketPrice | null {
  if (marketMode === 'new') {
    return car.priceNewDkk !== null
      ? { basePriceDkk: car.priceNewDkk, priceBasis: 'new' }
      : null;
  }

  if (marketMode === 'used') {
    return car.priceUsed1To3YrDkk !== null
      ? { basePriceDkk: car.priceUsed1To3YrDkk, priceBasis: 'used' }
      : null;
  }

  // 'both': pick the lowest available price and tag priceBasis explicitly
  if (car.priceNewDkk !== null && car.priceUsed1To3YrDkk !== null) {
    if (car.priceUsed1To3YrDkk < car.priceNewDkk) {
      return { basePriceDkk: car.priceUsed1To3YrDkk, priceBasis: 'used' };
    }
    return { basePriceDkk: car.priceNewDkk, priceBasis: 'new' };
  }

  if (car.priceNewDkk !== null) {
    return { basePriceDkk: car.priceNewDkk, priceBasis: 'new' };
  }

  if (car.priceUsed1To3YrDkk !== null) {
    return { basePriceDkk: car.priceUsed1To3YrDkk, priceBasis: 'used' };
  }

  return null;
}

function getNumericMetric(
  car: CarTrim,
  criterionId: CriterionId,
  effectivePriceDkk: number,
): number | null | undefined {
  switch (criterionId) {
    case 'wltpRangeKm':
      return car.wltpRangeKm;
    case 'realWorldRangeKm':
      return car.realWorldRangeKm;
    case 'dcChargeKw':
      return car.dcChargeKw;
    case 'dc10to80Min':
      return car.dc10to80Min;
    case 'acChargeKw':
      return car.acChargeKw;
    case 'fuelConsumptionKmL':
      return car.fuelConsumptionKmL;
    case 'seats':
      return car.seats;
    case 'trunkLiters':
      return car.trunkLiters;
    case 'trunkMaxLiters':
      return car.trunkMaxLiters;
    case 'frunkLiters':
      return car.frunkLiters;
    case 'isofixCount':
      return car.isofixCount;
    case 'towWeightKg':
      return car.towWeightKg;
    case 'roofLoadKg':
      return car.roofLoadKg;
    case 'lengthMm':
      return car.lengthMm;
    case 'powerHp':
      return car.powerHp;
    case 'zeroToHundredSec':
      return car.zeroToHundredSec;
    case 'euroNcapStars':
      return car.euroNcapStars;
    case 'maxPriceDkk':
      return effectivePriceDkk;
    case 'warrantyYears':
      return car.warrantyYears;
    case 'monthlyOwnerTaxDkk':
      return car.monthlyOwnerTaxDkk;
    case 'minYear':
      return car.year;
    default:
      return undefined;
  }
}

function formatMetricValue(
  criterionId: CriterionId,
  value: number,
  unitDa?: string,
): string {
  switch (criterionId) {
    case 'maxPriceDkk':
      return formatDkk(value);
    case 'minYear':
      return `Årgang ${Math.round(value)}`;
    case 'wltpRangeKm':
      return `${formatNumberDa(value, 0)} km WLTP`;
    case 'realWorldRangeKm':
      return `${formatNumberDa(value, 0)} km realistisk`;
    case 'zeroToHundredSec':
      return `${formatNumberDa(value, 1)} sek.`;
    case 'fuelConsumptionKmL':
      return `${formatNumberDa(value, 1)} km/l`;
    case 'acChargeKw':
      return `${formatNumberDa(value, 1)} kW`;
    case 'monthlyOwnerTaxDkk':
      return `${formatNumberDa(value, 0)} kr./md.`;
    default:
      return unitDa
        ? `${formatNumberDa(value, 1)} ${unitDa}`
        : formatNumberDa(value, 1);
  }
}

function formatNumericGap(
  criterionId: CriterionId,
  diff: number,
  unitDa?: string,
): string {
  if (criterionId === 'maxPriceDkk') {
    return formatDkk(diff);
  }
  const decimals =
    criterionId === 'zeroToHundredSec' ||
    criterionId === 'fuelConsumptionKmL' ||
    criterionId === 'acChargeKw'
      ? 1
      : 0;
  const formatted = formatNumberDa(diff, decimals);
  return unitDa ? `${formatted} ${unitDa}` : formatted;
}

function registerOptionalFeature(
  criterionDef: CriterionDefinition,
  featureKey: FeatureKey,
  availability: FeatureAvailability,
  addedOptions: AddedOption[],
  seenPaidBundles: Set<string>,
): { optionPriceDkk: number; detailDa: string } {
  const rawPrice = Math.max(0, availability.optionPriceDkk ?? 0);
  const rawNote = availability.noteDa?.trim() ?? '';
  const normNote = rawNote.toLowerCase();

  // Deduplicate shared paid option packages (e.g. "Indgår i Plus-pakke" / "Vinterpakke")
  if (rawPrice > 0 && normNote.length > 0 && seenPaidBundles.has(normNote)) {
    addedOptions.push({
      criterionId: criterionDef.id,
      featureKey,
      labelDa: criterionDef.shortLabelDa,
      priceDkk: 0,
      noteDa: `${rawNote} (inkl. i valgt pakke)`,
    });
    return {
      optionPriceDkk: 0,
      detailDa: `Tilvalg (inkl. i ${rawNote})`,
    };
  }

  if (rawPrice > 0 && normNote.length > 0) {
    seenPaidBundles.add(normNote);
  }

  addedOptions.push({
    criterionId: criterionDef.id,
    featureKey,
    labelDa: criterionDef.shortLabelDa,
    priceDkk: rawPrice,
    noteDa: rawNote || undefined,
  });

  if (rawPrice > 0) {
    return {
      optionPriceDkk: rawPrice,
      detailDa: rawNote
        ? `Tilvalg (+${formatDkk(rawPrice)} · ${rawNote})`
        : `Tilvalg (+${formatDkk(rawPrice)})`,
    };
  }

  return {
    optionPriceDkk: 0,
    detailDa: rawNote ? `Tilvalg (${rawNote})` : 'Tilvalg',
  };
}

function evaluateBooleanCriterion(
  car: CarTrim,
  selected: SelectedCriterion,
  def: CriterionDefinition,
  addedOptions: AddedOption[],
  seenPaidBundles: Set<string>,
): CriterionResult {
  const featureKey = def.featureKey;
  if (!featureKey) {
    return {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: 'Ikke tilgængelig',
      mustHave: selected.mustHave,
    };
  }

  const desired = selected.value !== false;
  const availability = car.features[featureKey];

  // If a caller explicitly sets boolean criterion value to false ("ønsker ikke")
  if (!desired) {
    if (!availability || availability.status === 'unavailable') {
      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: 'Ikke monteret',
        mustHave: selected.mustHave,
      };
    }
    if (availability.status === 'optional') {
      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: 'Fravalgt tilvalg',
        mustHave: selected.mustHave,
      };
    }
    return {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: 'Standardudstyr (kan ikke fravælges)',
      mustHave: selected.mustHave,
    };
  }

  // Special Rule 1: panoramicFixedGlass ("Glastag / panorama") is also satisfied by an openable sunroof
  if (featureKey === 'panoramicFixedGlass') {
    const fixedGlass = car.features.panoramicFixedGlass;
    const openable = car.features.sunroofOpenable;

    if (fixedGlass?.status === 'standard') {
      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: fixedGlass.noteDa ? `Standard (${fixedGlass.noteDa})` : 'Standard',
        mustHave: selected.mustHave,
      };
    }
    if (openable?.status === 'standard') {
      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: 'Standard (åbneligt soltag)',
        mustHave: selected.mustHave,
      };
    }

    const fixedOptional = fixedGlass?.status === 'optional' ? fixedGlass : undefined;
    const openableOptional = openable?.status === 'optional' ? openable : undefined;

    if (fixedOptional || openableOptional) {
      let chosenKey: FeatureKey = 'panoramicFixedGlass';
      let chosenAvailability: FeatureAvailability;

      if (fixedOptional && openableOptional) {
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

      const { optionPriceDkk, detailDa } = registerOptionalFeature(
        def,
        chosenKey,
        chosenAvailability,
        addedOptions,
        seenPaidBundles,
      );

      return {
        criterionId: selected.criterionId,
        status: 'met_via_option',
        detailDa,
        optionPriceDkk,
        mustHave: selected.mustHave,
      };
    }

    return {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: fixedGlass?.noteDa ?? 'Ikke tilgængelig',
      mustHave: selected.mustHave,
    };
  }

  // Special Rule 2: sunroofOpenable ("Soltag der kan åbnes") — NEVER fulfilled by fixed glass,
  // but honestly surfaces a 'near_miss' when the car has standard panoramicFixedGlass.
  if (featureKey === 'sunroofOpenable') {
    if (availability?.status === 'standard') {
      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: availability.noteDa
          ? `Standard (${availability.noteDa})`
          : 'Standard',
        mustHave: selected.mustHave,
      };
    }

    if (availability?.status === 'optional') {
      const { optionPriceDkk, detailDa } = registerOptionalFeature(
        def,
        'sunroofOpenable',
        availability,
        addedOptions,
        seenPaidBundles,
      );
      return {
        criterionId: selected.criterionId,
        status: 'met_via_option',
        detailDa,
        optionPriceDkk,
        mustHave: selected.mustHave,
      };
    }

    const fixedGlass = car.features.panoramicFixedGlass;
    if (fixedGlass?.status === 'standard') {
      return {
        criterionId: selected.criterionId,
        status: 'near_miss',
        detailDa: 'Har fast panoramaglastag (kan ikke åbnes)',
        mustHave: selected.mustHave,
      };
    }

    if (fixedGlass?.status === 'optional') {
      return {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa:
          availability?.noteDa ?? 'Kun fast panoramaglastag som tilvalg (kan ikke åbnes)',
        mustHave: selected.mustHave,
      };
    }

    return {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: availability?.noteDa ?? 'Ikke tilgængelig',
      mustHave: selected.mustHave,
    };
  }

  // Standard boolean feature evaluation
  if (availability?.status === 'standard') {
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: availability.noteDa ? `Standard (${availability.noteDa})` : 'Standard',
      mustHave: selected.mustHave,
    };
  }

  if (availability?.status === 'optional') {
    const { optionPriceDkk, detailDa } = registerOptionalFeature(
      def,
      featureKey,
      availability,
      addedOptions,
      seenPaidBundles,
    );
    return {
      criterionId: selected.criterionId,
      status: 'met_via_option',
      detailDa,
      optionPriceDkk,
      mustHave: selected.mustHave,
    };
  }

  return {
    criterionId: selected.criterionId,
    status: 'missed',
    detailDa: availability?.noteDa ?? 'Ikke tilgængelig',
    mustHave: selected.mustHave,
  };
}

function evaluateNumericCriterion(
  car: CarTrim,
  selected: SelectedCriterion,
  def: CriterionDefinition,
  effectivePriceDkk: number,
  addedOptionsCount: number,
): CriterionResult {
  const target = typeof selected.value === 'number' ? selected.value : Number(selected.value);
  const actual = getNumericMetric(car, selected.criterionId, effectivePriceDkk);

  if (actual === undefined || actual === null || !Number.isFinite(actual) || !Number.isFinite(target)) {
    return {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: 'Ikke relevant / ej oplyst',
      mustHave: selected.mustHave,
    };
  }

  const config = def.numberConfig;
  const tol =
    config?.nearMissToleranceAbs !== undefined
      ? config.nearMissToleranceAbs
      : target * (config?.nearMissTolerancePct ?? 0);

  const actualLabel = formatMetricValue(selected.criterionId, actual, def.unitDa);

  if (def.type === 'minNumber') {
    if (actual >= target) {
      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: actualLabel,
        mustHave: selected.mustHave,
      };
    }

    const diff = target - actual;
    const isNearMiss = tol > 0 && actual >= target - tol - 1e-9;

    if (actual === 0) {
      if (selected.criterionId === 'towWeightKg') {
        return {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Ikke godkendt til anhængertræk (0 kg)',
          mustHave: selected.mustHave,
        };
      }
      if (selected.criterionId === 'frunkLiters') {
        return {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Ingen frunk (0 L)',
          mustHave: selected.mustHave,
        };
      }
      if (selected.criterionId === 'roofLoadKg') {
        return {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Ikke godkendt til taglast (0 kg)',
          mustHave: selected.mustHave,
        };
      }
    }

    let detailDa: string;
    if (
      selected.criterionId === 'minYear' ||
      selected.criterionId === 'seats' ||
      selected.criterionId === 'euroNcapStars' ||
      selected.criterionId === 'isofixCount'
    ) {
      detailDa = `${actualLabel} (krav: min. ${formatNumberDa(target, 0)})`;
    } else {
      const gap = formatNumericGap(selected.criterionId, diff, def.unitDa);
      detailDa = `${actualLabel} (${gap} under dit krav)`;
    }

    return {
      criterionId: selected.criterionId,
      status: isNearMiss ? 'near_miss' : 'missed',
      detailDa,
      mustHave: selected.mustHave,
    };
  }

  // maxNumber
  if (actual <= target) {
    const metDetail =
      selected.criterionId === 'maxPriceDkk' && addedOptionsCount > 0
        ? `${actualLabel} inkl. tilvalg`
        : actualLabel;
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: metDetail,
      mustHave: selected.mustHave,
    };
  }

  const diff = actual - target;
  const isNearMiss = tol > 0 && actual <= target + tol + 1e-9;
  const gap = formatNumericGap(selected.criterionId, diff, def.unitDa);

  const detailDa =
    selected.criterionId === 'maxPriceDkk'
      ? `${actualLabel} (+${gap} over budget)`
      : `${actualLabel} (+${gap} over dit krav)`;

  return {
    criterionId: selected.criterionId,
    status: isNearMiss ? 'near_miss' : 'missed',
    detailDa,
    mustHave: selected.mustHave,
  };
}

function evaluateEnumMultiCriterion(
  car: CarTrim,
  selected: SelectedCriterion,
): CriterionResult {
  const allowed = Array.isArray(selected.value) ? selected.value : [];

  let actualValue: string;
  let actualLabel: string;

  switch (selected.criterionId) {
    case 'fuelType':
      actualValue = car.fuelType;
      actualLabel = FUEL_TYPE_LABELS_DA[car.fuelType];
      break;
    case 'bodyType':
      actualValue = car.bodyType;
      actualLabel = BODY_TYPE_LABELS_DA[car.bodyType];
      break;
    case 'drivetrain':
      actualValue = car.drivetrain;
      actualLabel = DRIVETRAIN_LABELS_DA[car.drivetrain];
      break;
    default:
      return {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: 'Ukendt kriterium',
        mustHave: selected.mustHave,
      };
  }

  if (allowed.length === 0 || allowed.includes(actualValue)) {
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: actualLabel,
      mustHave: selected.mustHave,
    };
  }

  return {
    criterionId: selected.criterionId,
    status: 'missed',
    detailDa: `${actualLabel} (ikke blandt valgte)`,
    mustHave: selected.mustHave,
  };
}

/**
 * Evaluates a single CarTrim against a SearchState.
 * Returns null if the car is not eligible for state.marketMode.
 */
export function evaluateCar(car: CarTrim, state: SearchState): MatchResult | null {
  const resolved = resolveMarketPrice(car, state.marketMode);
  if (!resolved) {
    return null;
  }

  const { basePriceDkk, priceBasis } = resolved;
  const addedOptions: AddedOption[] = [];
  const seenPaidBundles = new Set<string>();
  const criterionResults: Array<CriterionResult | undefined> = new Array(state.criteria.length);

  // Pass 1: Evaluate all non-maxPriceDkk criteria first so option package pricing is settled
  for (let i = 0; i < state.criteria.length; i += 1) {
    const selected = state.criteria[i];
    if (!selected || selected.criterionId === 'maxPriceDkk') continue;

    const def = CRITERIA_BY_ID[selected.criterionId];
    if (!def) continue;

    if (def.type === 'boolean') {
      criterionResults[i] = evaluateBooleanCriterion(
        car,
        selected,
        def,
        addedOptions,
        seenPaidBundles,
      );
    } else if (def.type === 'enumMulti') {
      criterionResults[i] = evaluateEnumMultiCriterion(car, selected);
    } else {
      criterionResults[i] = evaluateNumericCriterion(car, selected, def, basePriceDkk, 0);
    }
  }

  const optionsTotalDkk = addedOptions.reduce((sum, opt) => sum + opt.priceDkk, 0);
  const effectivePriceDkk = basePriceDkk + optionsTotalDkk;

  // Pass 2: Evaluate maxPriceDkk against effectivePriceDkk (base price + added option packages)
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

function compareBestMatch(a: MatchResult, b: MatchResult): number {
  if (b.fulfilledCount !== a.fulfilledCount) {
    return b.fulfilledCount - a.fulfilledCount;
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
): MatchResult[] {
  const copy = [...results];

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
  return sortMatchResults(passed, state.sortBy);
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
    matches: sortMatchResults(passed, state.sortBy),
    allEligible: sortMatchResults(allEligible, 'best_match'),
    blockedByMustHave: blocked,
    blockingCriteria,
    eligibleCount: allEligible.length,
  };
}
