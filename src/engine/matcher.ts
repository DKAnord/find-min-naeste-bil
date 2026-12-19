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
import { normalizeDanishText } from './searchSynonyms';

export const BUNDLE_INCLUDED_SUFFIX = ' (inkl. i valgt pakke)';

export interface ResolvedMarketPrice {
  basePriceDkk: number;
  priceBasis: PriceBasis;
}

export interface OptionPackageSummary {
  /** Human-readable Danish package/option name (from noteDa or criterion shortLabelDa). */
  nameDa: string;
  /** Effective price charged for this package (already adjusted if used-car estimate). */
  priceDkk: number;
  /** All selected criteria fulfilled by this package. */
  criteriaIds: CriterionId[];
  /** Compact Danish labels for the criteria covered by this package. */
  criteriaLabelsDa: string[];
  /** True when priceDkk was estimated with 1-3 yr Danish used-car depreciation. */
  isUsedEstimate: boolean;
}

export interface OptionPricingBreakdown {
  /** True when the car requires one or more optional equipment packages to meet selected criteria. */
  hasRequiredOptions: boolean;
  basePriceDkk: number;
  addedOptionsTotalDkk: number;
  effectivePriceDkk: number;
  addedOptions: AddedOption[];
  /** Distinct number of paid option packages (never double-counts 0-kr. bundled criteria). */
  paidPackageCount: number;
  /** True when priceBasis === 'used' and addedOptions were estimated with used-car depreciation. */
  isUsedOptionEstimate: boolean;
  /** Grouped distinct packages showing which criteria each package covers. */
  packages: OptionPackageSummary[];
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
 * Adjusts a new-car factory option price for the selected market basis.
 * On 1-3 year Danish used cars, factory comfort/tech packages typically retain ~50%
 * residual value while towbars retain ~75%, rounded to nearest 500 kr.
 */
export function adjustOptionPriceForMarket(
  rawPriceDkk: number,
  featureKey: FeatureKey,
  priceBasis: PriceBasis,
): number {
  const clean = Math.max(0, rawPriceDkk);
  if (clean === 0 || priceBasis === 'new') {
    return clean;
  }
  const factor = featureKey === 'towbarFactory' ? 0.75 : 0.5;
  return Math.max(500, Math.round((clean * factor) / 500) * 500);
}

/**
 * Computes a transparent Danish option-pricing breakdown for a MatchResult
 * (`Basispris` + grouped packages -> `Samlet ca.-pris`), clearly distinguishing
 * distinct paid packages from criteria bundled at 0 kr. inside a shared package.
 */
export function getOptionPricingBreakdown(match: MatchResult): OptionPricingBreakdown {
  const addedOptionsTotalDkk = match.addedOptions.reduce(
    (sum, opt) => sum + opt.priceDkk,
    0,
  );
  const isUsedOptionEstimate =
    match.priceBasis === 'used' && match.addedOptions.length > 0;

  const packages: OptionPackageSummary[] = [];
  const packageByNormNote = new Map<string, OptionPackageSummary>();

  // First register paid packages
  for (const opt of match.addedOptions) {
    const isBundled = Boolean(opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX));
    if (!isBundled) {
      const cleanNote = opt.noteDa?.trim() ?? '';
      const pkg: OptionPackageSummary = {
        nameDa: cleanNote || opt.labelDa,
        priceDkk: opt.priceDkk,
        criteriaIds: [opt.criterionId],
        criteriaLabelsDa: [opt.labelDa],
        isUsedEstimate: isUsedOptionEstimate,
      };
      packages.push(pkg);
      if (cleanNote) {
        packageByNormNote.set(cleanNote.toLowerCase(), pkg);
      }
    }
  }

  // Attach 0-kr. bundled criteria onto their parent package
  for (const opt of match.addedOptions) {
    const isBundled = Boolean(opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX));
    if (!isBundled) continue;

    const baseNote = opt.noteDa!.slice(0, -BUNDLE_INCLUDED_SUFFIX.length).trim();
    const parent = packageByNormNote.get(baseNote.toLowerCase());
    if (parent) {
      if (!parent.criteriaIds.includes(opt.criterionId)) {
        parent.criteriaIds.push(opt.criterionId);
        parent.criteriaLabelsDa.push(opt.labelDa);
      }
    } else {
      packages.push({
        nameDa: baseNote || opt.labelDa,
        priceDkk: opt.priceDkk,
        criteriaIds: [opt.criterionId],
        criteriaLabelsDa: [opt.labelDa],
        isUsedEstimate: isUsedOptionEstimate,
      });
    }
  }

  const paidPackageCount = packages.filter((p) => p.priceDkk > 0).length;

  return {
    hasRequiredOptions: match.addedOptions.length > 0,
    basePriceDkk: match.basePriceDkk,
    addedOptionsTotalDkk,
    effectivePriceDkk: match.effectivePriceDkk,
    addedOptions: match.addedOptions,
    paidPackageCount: paidPackageCount || (match.addedOptions.length > 0 ? packages.length : 0),
    isUsedOptionEstimate,
    packages,
  };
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

  // 'both': pick the lowest available base price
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

export function getNumericMetric(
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
    case 'batteryWarrantyYears':
      return car.batteryWarrantyYears;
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

export function evaluateNumericCriterion(
  car: CarTrim,
  selected: SelectedCriterion,
  def: CriterionDefinition,
  effectivePriceDkk: number,
  addedOptionsCount: number,
  options?: { hasTowbarSelected?: boolean; priceBasis?: PriceBasis },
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
      // Coupled towWeightKg <-> towbarFactory transparency note
      if (
        selected.criterionId === 'towWeightKg' &&
        !options?.hasTowbarSelected &&
        target > 0
      ) {
        const towbar = car.features.towbarFactory;
        if (towbar?.status === 'optional') {
          const towPrice = adjustOptionPriceForMarket(
            towbar.optionPriceDkk ?? 0,
            'towbarFactory',
            options?.priceBasis ?? 'new',
          );
          const towSuffix =
            towPrice > 0
              ? ` (krog tilvalg: +${formatDkk(towPrice)})`
              : ' (krog som tilvalg)';
          return {
            criterionId: selected.criterionId,
            status: 'met',
            detailDa: `${actualLabel}${towSuffix}`,
            mustHave: selected.mustHave,
          };
        }
        if (towbar?.status === 'standard') {
          return {
            criterionId: selected.criterionId,
            status: 'met',
            detailDa: `${actualLabel} (krog inkl.)`,
            mustHave: selected.mustHave,
          };
        }
      }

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
    case 'brand':
      actualValue = car.brand;
      actualLabel = car.brand;
      break;
    default:
      return {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: 'Ukendt kriterium',
        mustHave: selected.mustHave,
      };
  }

  if (allowed.length === 0) {
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: actualLabel,
      mustHave: selected.mustHave,
    };
  }

  const isMatched =
    selected.criterionId === 'brand'
      ? allowed.some(
          (val) =>
            val === actualValue ||
            normalizeDanishText(val) === normalizeDanishText(actualValue),
        )
      : allowed.includes(actualValue);

  if (isMatched) {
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

interface PendingOptionalSelection {
  criterionIndex: number;
  selected: SelectedCriterion;
  def: CriterionDefinition;
  featureKey: FeatureKey;
  availability: FeatureAvailability;
  /** Canonical deduplication key (bundleId > noteDa > featureKey). */
  bundleKey: string;
  /** Explicit bundleId (lowercased) if provided on FeatureAvailability. */
  bundleId?: string;
  /** Lowercased bundleIds strictly subsumed by this package. */
  includesBundles: string[];
  /** Adjusted price in DKK for the active priceBasis. */
  adjustedPriceDkk: number;
  noteDa: string;
  mustHave: boolean;
}

interface ResolvedBundlesResult {
  totalPriceDkk: number;
  addedOptions: AddedOption[];
  resultsByIndex: Map<number, CriterionResult>;
}

function getCanonicalBundleKey(
  featureKey: FeatureKey,
  availability: FeatureAvailability,
): string {
  const explicitBundle = availability.bundleId?.trim().toLowerCase();
  if (explicitBundle) {
    return `bundle:${explicitBundle}`;
  }
  const rawNote = availability.noteDa?.trim().toLowerCase();
  if (rawNote) {
    return `note:${rawNote}`;
  }
  return `key:${featureKey}`;
}

/**
 * Resolves a set of optional feature selections into order-independent bundle prices:
 * - Groups by canonical bundleKey (`bundleId` > normalized `noteDa` > `featureKey`).
 * - Charges `Math.max(...prices)` per bundle so user click order NEVER changes the price.
 * - Resolves transitive `includesBundles` hierarchy so parent packages absorb sub-packages at 0 kr.
 */
function resolveBundleSelections(
  selections: readonly PendingOptionalSelection[],
  priceBasis: PriceBasis,
): ResolvedBundlesResult {
  if (selections.length === 0) {
    return {
      totalPriceDkk: 0,
      addedOptions: [],
      resultsByIndex: new Map(),
    };
  }

  interface BundleGroup {
    bundleKey: string;
    bundleIds: Set<string>;
    includesBundles: Set<string>;
    items: PendingOptionalSelection[];
    maxPriceDkk: number;
    repItem: PendingOptionalSelection;
    displayNote: string;
  }

  const groupMap = new Map<string, BundleGroup>();
  const groups: BundleGroup[] = [];

  for (const item of selections) {
    let group = groupMap.get(item.bundleKey);
    if (!group) {
      group = {
        bundleKey: item.bundleKey,
        bundleIds: new Set<string>(),
        includesBundles: new Set<string>(),
        items: [],
        maxPriceDkk: 0,
        repItem: item,
        displayNote: item.noteDa || item.def.shortLabelDa,
      };
      groupMap.set(item.bundleKey, group);
      groups.push(group);
    }

    group.items.push(item);
    if (item.bundleId) {
      group.bundleIds.add(item.bundleId);
    }
    for (const inc of item.includesBundles) {
      group.includesBundles.add(inc);
    }
    if (item.adjustedPriceDkk > group.maxPriceDkk) {
      group.maxPriceDkk = item.adjustedPriceDkk;
      group.repItem = item;
      if (item.noteDa) {
        group.displayNote = item.noteDa;
      }
    } else if (!group.repItem.noteDa && item.noteDa) {
      group.displayNote = item.noteDa;
    }
  }

  // Build map from explicit bundleId -> BundleGroup for hierarchical includesBundles lookup
  const groupByBundleId = new Map<string, BundleGroup>();
  for (const g of groups) {
    for (const bid of g.bundleIds) {
      groupByBundleId.set(bid, g);
    }
  }

  // Compute transitive subsumption: if Group A includes bundleId X, and X includes Y,
  // then both X and Y are subsumed by Group A (choosing highest-priced active ancestor).
  const subsumedBy = new Map<BundleGroup, BundleGroup>();
  for (const parent of groups) {
    const queue = Array.from(parent.includesBundles);
    const visited = new Set<string>(queue);

    while (queue.length > 0) {
      const childId = queue.shift()!;
      const childGroup = groupByBundleId.get(childId);
      if (!childGroup || childGroup === parent) continue;

      const existingParent = subsumedBy.get(childGroup);
      if (!existingParent || parent.maxPriceDkk > existingParent.maxPriceDkk) {
        subsumedBy.set(childGroup, parent);
      }

      for (const grandChildId of childGroup.includesBundles) {
        if (!visited.has(grandChildId)) {
          visited.add(grandChildId);
          queue.push(grandChildId);
        }
      }
    }
  }

  // Prevent cycles (if A includes B and B includes A, keep the higher-priced group paid)
  for (const [child, parent] of Array.from(subsumedBy.entries())) {
    if (subsumedBy.get(parent) === child) {
      if (parent.maxPriceDkk >= child.maxPriceDkk) {
        subsumedBy.delete(parent);
      } else {
        subsumedBy.delete(child);
      }
    }
  }

  const addedOptions: AddedOption[] = [];
  const resultsByIndex = new Map<number, CriterionResult>();
  let totalPriceDkk = 0;

  const estPrefix = priceBasis === 'used' ? 'ca. +' : '+';

  // Emit parent (non-subsumed) groups first so addedOptions always lists paid packages before bundled items
  const orderedGroups = [
    ...groups.filter((g) => !subsumedBy.has(g)),
    ...groups.filter((g) => subsumedBy.has(g)),
  ];

  for (const group of orderedGroups) {
    const parentGroup = subsumedBy.get(group);

    if (parentGroup) {
      const parentName = parentGroup.displayNote;
      for (const item of group.items) {
        addedOptions.push({
          criterionId: item.def.id,
          featureKey: item.featureKey,
          labelDa: item.def.shortLabelDa,
          priceDkk: 0,
          noteDa: `${parentName}${BUNDLE_INCLUDED_SUFFIX}`,
        });
        resultsByIndex.set(item.criterionIndex, {
          criterionId: item.selected.criterionId,
          status: 'met_via_option',
          detailDa: `Tilvalg (inkl. i ${parentName})`,
          optionPriceDkk: 0,
          mustHave: item.mustHave,
        });
      }
      continue;
    }

    // Active paid group: charge maxPriceDkk on repItem, 0 kr. on any co-bundled siblings
    totalPriceDkk += group.maxPriceDkk;

    for (const item of group.items) {
      const isPrimary = item === group.repItem;
      if (isPrimary) {
        const rawNote = group.displayNote !== item.def.shortLabelDa ? group.displayNote : item.noteDa;
        addedOptions.push({
          criterionId: item.def.id,
          featureKey: item.featureKey,
          labelDa: item.def.shortLabelDa,
          priceDkk: group.maxPriceDkk,
          noteDa: rawNote || undefined,
        });
        const detailDa =
          group.maxPriceDkk > 0
            ? rawNote
              ? `Tilvalg (${estPrefix}${formatDkk(group.maxPriceDkk)} · ${rawNote})`
              : `Tilvalg (${estPrefix}${formatDkk(group.maxPriceDkk)})`
            : rawNote
              ? `Tilvalg (${rawNote})`
              : 'Tilvalg';
        resultsByIndex.set(item.criterionIndex, {
          criterionId: item.selected.criterionId,
          status: 'met_via_option',
          detailDa,
          optionPriceDkk: group.maxPriceDkk,
          mustHave: item.mustHave,
        });
      } else {
        const parentName = group.displayNote;
        addedOptions.push({
          criterionId: item.def.id,
          featureKey: item.featureKey,
          labelDa: item.def.shortLabelDa,
          priceDkk: 0,
          noteDa: `${parentName}${BUNDLE_INCLUDED_SUFFIX}`,
        });
        resultsByIndex.set(item.criterionIndex, {
          criterionId: item.selected.criterionId,
          status: 'met_via_option',
          detailDa: `Tilvalg (inkl. i ${parentName})`,
          optionPriceDkk: 0,
          mustHave: item.mustHave,
        });
      }
    }
  }

  return {
    totalPriceDkk,
    addedOptions,
    resultsByIndex,
  };
}

/**
 * Exact 0/1 subset selection over distinct soft option bundles when maxPriceDkk is mustHave: true.
 * Maximizes the number of fulfilled soft criteria while staying <= budgetTarget,
 * breaking ties by lowest total price.
 */
function selectBudgetOptimalSoftOptions(
  mandatoryOpts: readonly PendingOptionalSelection[],
  softOpts: readonly PendingOptionalSelection[],
  basePriceDkk: number,
  budgetTarget: number,
  priceBasis: PriceBasis,
): PendingOptionalSelection[] {
  if (softOpts.length === 0) return [];

  // Group soft options by canonical bundleKey so co-bundled criteria toggle atomically
  const softGroupsMap = new Map<string, PendingOptionalSelection[]>();
  for (const opt of softOpts) {
    const existing = softGroupsMap.get(opt.bundleKey);
    if (existing) existing.push(opt);
    else softGroupsMap.set(opt.bundleKey, [opt]);
  }
  const allSoftGroups = Array.from(softGroupsMap.values());

  // First separate zero-marginal-cost soft groups (already covered by mandatoryOpts)
  const mandatoryCost = resolveBundleSelections(mandatoryOpts, priceBasis).totalPriceDkk;
  const freeSoft: PendingOptionalSelection[] = [];
  const paidSoftGroups: PendingOptionalSelection[][] = [];

  for (const grp of allSoftGroups) {
    const withGrpCost = resolveBundleSelections([...mandatoryOpts, ...grp], priceBasis).totalPriceDkk;
    if (withGrpCost <= mandatoryCost) {
      freeSoft.push(...grp);
    } else {
      paidSoftGroups.push(grp);
    }
  }

  if (paidSoftGroups.length === 0) {
    return freeSoft;
  }

  const fixedBaseOpts = [...mandatoryOpts, ...freeSoft];

  // Exact search for up to 14 distinct paid soft packages (2^14 = 16k max, real cars have 1-6)
  if (paidSoftGroups.length <= 14) {
    let bestCriteriaCount = freeSoft.length;
    let bestTotalPrice = basePriceDkk + mandatoryCost;
    let bestChosen: PendingOptionalSelection[] = freeSoft;

    const totalMasks = 1 << paidSoftGroups.length;
    for (let mask = 1; mask < totalMasks; mask += 1) {
      const candidateSoft: PendingOptionalSelection[] = [...freeSoft];
      for (let bit = 0; bit < paidSoftGroups.length; bit += 1) {
        if ((mask & (1 << bit)) !== 0) {
          candidateSoft.push(...paidSoftGroups[bit]!);
        }
      }

      // Quick prune: if this subset can't beat or tie bestCriteriaCount, skip resolution
      if (candidateSoft.length < bestCriteriaCount) continue;

      const resolved = resolveBundleSelections([...mandatoryOpts, ...candidateSoft], priceBasis);
      const totalPrice = basePriceDkk + resolved.totalPriceDkk;
      if (totalPrice > budgetTarget) continue;

      if (
        candidateSoft.length > bestCriteriaCount ||
        (candidateSoft.length === bestCriteriaCount && totalPrice < bestTotalPrice)
      ) {
        bestCriteriaCount = candidateSoft.length;
        bestTotalPrice = totalPrice;
        bestChosen = candidateSoft;
      }
    }

    return bestChosen;
  }

  // Greedy fallback if a synthetic test ever creates >14 independent soft bundles
  const sortedByValue = [...paidSoftGroups].sort((a, b) => {
    const costA = Math.max(...a.map((i) => i.adjustedPriceDkk));
    const costB = Math.max(...b.map((i) => i.adjustedPriceDkk));
    return costA / a.length - costB / b.length;
  });

  const chosen: PendingOptionalSelection[] = [...freeSoft];
  for (const grp of sortedByValue) {
    const trial = [...fixedBaseOpts, ...chosen.filter((c) => !freeSoft.includes(c)), ...grp];
    const resolved = resolveBundleSelections(trial, priceBasis);
    if (basePriceDkk + resolved.totalPriceDkk <= budgetTarget) {
      chosen.push(...grp);
    }
  }
  return chosen;
}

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

    // Boolean feature criterion
    const featureKey = def.featureKey;
    if (!featureKey) {
      criterionResults[i] = {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: 'Ikke tilgængelig',
        mustHave: selected.mustHave,
      };
      continue;
    }

    const desired = selected.value !== false;
    const availability = car.features[featureKey];

    if (!desired) {
      if (!availability || availability.status === 'unavailable') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: 'Ikke monteret',
          mustHave: selected.mustHave,
        };
      } else if (availability.status === 'optional') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: 'Fravalgt tilvalg',
          mustHave: selected.mustHave,
        };
      } else {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Standardudstyr (kan ikke fravælges)',
          mustHave: selected.mustHave,
        };
      }
      continue;
    }

    // Special Rule 1: panoramicFixedGlass ("Glastag / panorama") is also satisfied by an openable sunroof
    if (featureKey === 'panoramicFixedGlass') {
      const fixedGlass = car.features.panoramicFixedGlass;
      const openable = car.features.sunroofOpenable;

      if (fixedGlass?.status === 'standard') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: fixedGlass.noteDa ? `Standard (${fixedGlass.noteDa})` : 'Standard',
          mustHave: selected.mustHave,
        };
        continue;
      }
      if (openable?.status === 'standard') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: 'Standard (åbneligt soltag)',
          mustHave: selected.mustHave,
        };
        continue;
      }

      const fixedOptional = fixedGlass?.status === 'optional' ? fixedGlass : undefined;
      const openableOptional = openable?.status === 'optional' ? openable : undefined;

      if (fixedOptional || openableOptional) {
        let chosenKey: FeatureKey = 'panoramicFixedGlass';
        let chosenAvailability: FeatureAvailability;

        // If user ALSO asked for sunroofOpenable and it's optional, share that exact sunroof
        // so we NEVER double-charge glass roof + openable sunroof!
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

        pendingOptionals.push({
          criterionIndex: i,
          selected,
          def,
          featureKey: chosenKey,
          availability: chosenAvailability,
          bundleKey: getCanonicalBundleKey(chosenKey, chosenAvailability),
          bundleId: chosenAvailability.bundleId?.trim().toLowerCase() || undefined,
          includesBundles: (chosenAvailability.includesBundles ?? [])
            .map((b) => b.trim().toLowerCase())
            .filter(Boolean),
          adjustedPriceDkk: adjustOptionPriceForMarket(
            chosenAvailability.optionPriceDkk ?? 0,
            chosenKey,
            priceBasis,
          ),
          noteDa: chosenAvailability.noteDa?.trim() ?? '',
          mustHave: selected.mustHave,
        });
        continue;
      }

      criterionResults[i] = {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: fixedGlass?.noteDa ?? 'Ikke tilgængelig',
        mustHave: selected.mustHave,
      };
      continue;
    }

    // Special Rule 2: sunroofOpenable ("Soltag der kan åbnes")
    if (featureKey === 'sunroofOpenable') {
      if (availability?.status === 'standard') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'met',
          detailDa: availability.noteDa
            ? `Standard (${availability.noteDa})`
            : 'Standard',
          mustHave: selected.mustHave,
        };
        continue;
      }

      if (availability?.status === 'optional') {
        pendingOptionals.push({
          criterionIndex: i,
          selected,
          def,
          featureKey: 'sunroofOpenable',
          availability,
          bundleKey: getCanonicalBundleKey('sunroofOpenable', availability),
          bundleId: availability.bundleId?.trim().toLowerCase() || undefined,
          includesBundles: (availability.includesBundles ?? [])
            .map((b) => b.trim().toLowerCase())
            .filter(Boolean),
          adjustedPriceDkk: adjustOptionPriceForMarket(
            availability.optionPriceDkk ?? 0,
            'sunroofOpenable',
            priceBasis,
          ),
          noteDa: availability.noteDa?.trim() ?? '',
          mustHave: selected.mustHave,
        });
        continue;
      }

      const fixedGlass = car.features.panoramicFixedGlass;
      if (fixedGlass?.status === 'standard') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'near_miss',
          detailDa: 'Har fast panoramaglastag (kan ikke åbnes)',
          mustHave: selected.mustHave,
        };
      } else if (fixedGlass?.status === 'optional') {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa:
            availability?.noteDa ?? 'Kun fast panoramaglastag som tilvalg (kan ikke åbnes)',
          mustHave: selected.mustHave,
        };
      } else {
        criterionResults[i] = {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: availability?.noteDa ?? 'Ikke tilgængelig',
          mustHave: selected.mustHave,
        };
      }
      continue;
    }

    // Standard boolean feature evaluation
    if (availability?.status === 'standard') {
      criterionResults[i] = {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: availability.noteDa ? `Standard (${availability.noteDa})` : 'Standard',
        mustHave: selected.mustHave,
      };
    } else if (availability?.status === 'optional') {
      pendingOptionals.push({
        criterionIndex: i,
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
      });
    } else {
      criterionResults[i] = {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: availability?.noteDa ?? 'Ikke tilgængelig',
        mustHave: selected.mustHave,
      };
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
 * 3. effectivePriceDkk ASC
 * 4. nearMissCount DESC
 * 5. warrantyYears DESC
 */
function compareBestMatch(a: MatchResult, b: MatchResult): number {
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
