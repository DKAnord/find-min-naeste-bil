import type { FeatureAvailability, FeatureKey } from '../types/car';
import type {
  AddedOption,
  CriterionDefinition,
  CriterionId,
  CriterionResult,
  CriterionStatus,
  MatchResult,
  PriceBasis,
  SelectedCriterion,
} from '../types/criteria';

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

export interface PendingOptionalSelection {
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

export interface ResolvedBundlesResult {
  totalPriceDkk: number;
  addedOptions: AddedOption[];
  resultsByIndex: Map<number, CriterionResult>;
}

/**
 * Returns true when a criterion status counts as fulfilled (either standard or via option package).
 */
export function isCriterionFulfilled(status: CriterionStatus): boolean {
  return status === 'met' || status === 'met_via_option';
}
