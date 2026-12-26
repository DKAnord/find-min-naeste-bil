import type { CarTrim, FeatureKey, FuelType } from './car';

export type CriterionCategory =
  | 'drivmiddel'
  | 'plads'
  | 'komfort'
  | 'koersel'
  | 'oekonomi';

export type CriterionType = 'boolean' | 'minNumber' | 'maxNumber' | 'enumMulti';

export type CriterionId =
  // Drivmiddel & Energi
  | 'fuelType'
  | 'wltpRangeKm'
  | 'realWorldRangeKm'
  | 'dcChargeKw'
  | 'dc10to80Min'
  | 'acChargeKw'
  | 'heatPump'
  | 'batteryPreconditioning'
  | 'v2l'
  | 'fuelConsumptionKmL'
  // Plads & Praktik
  | 'bodyType'
  | 'seats'
  | 'trunkLiters'
  | 'trunkMaxLiters'
  | 'frunkLiters'
  | 'isofixCount'
  | 'towWeightKg'
  | 'towbarFactory'
  | 'roofLoadKg'
  | 'lengthMm'
  // Komfort & Udstyr
  | 'sunroofOpenable'
  | 'panoramicFixedGlass'
  | 'heatedSeatsFront'
  | 'heatedSeatsRear'
  | 'heatedSteeringWheel'
  | 'ventilatedSeats'
  | 'powerTailgate'
  | 'keylessEntry'
  | 'wirelessCarPlayAndroidAuto'
  | 'memorySeats'
  | 'threeZoneClimate'
  | 'appRemoteClimate'
  | 'quietCabin'
  | 'highSeatingPosition'
  // Kørsel & Sikkerhed
  | 'drivetrain'
  | 'automaticTransmission'
  | 'powerHp'
  | 'zeroToHundredSec'
  | 'euroNcapStars'
  | 'adaptiveCruiseControl'
  | 'laneCentering'
  | 'blindSpotMonitor'
  | 'rearCamera'
  | 'camera360'
  | 'parkingSensors'
  | 'matrixLed'
  | 'headUpDisplay'
  // Økonomi & Tryghed
  | 'brand'
  | 'maxPriceDkk'
  | 'warrantyYears'
  | 'batteryWarrantyYears'
  | 'monthlyOwnerTaxDkk'
  | 'minYear';

export type CriterionValue = boolean | number | string[];

export interface NumberCriterionConfig {
  min: number;
  max: number;
  step: number;
  quickPicks?: number[];
  /** Relative near-miss band (e.g. 0.08 = within 8% of target). */
  nearMissTolerancePct?: number;
  /** Absolute near-miss band (e.g. 15 = within 15 liters or 3 min). */
  nearMissToleranceAbs?: number;
}

export interface EnumOption {
  value: string;
  labelDa: string;
}

export interface CriterionDefinition {
  id: CriterionId;
  category: CriterionCategory;
  type: CriterionType;
  labelDa: string;
  /** Compact Danish label for pills, summary chips, and compromise badges. */
  shortLabelDa: string;
  descriptionDa: string;
  unitDa?: string;
  /** Everyday Danish search terms & user phrases that match this criterion. */
  synonymsDa: string[];
  defaultValue: CriterionValue;
  numberConfig?: NumberCriterionConfig;
  enumOptions?: EnumOption[];
  /** Feature key evaluated on CarTrim.features when type === 'boolean'. */
  featureKey?: FeatureKey;
  /** Highlighted in quick-add / empty-state discovery. */
  popular?: boolean;
  /** Optional hint indicating which fuel types this criterion primarily applies to. */
  relevantFuels?: FuelType[];
}

export interface SelectedCriterion {
  criterionId: CriterionId;
  value: CriterionValue;
  mustHave: boolean;
}

export type MarketMode = 'new' | 'used' | 'both';

export type PriceBasis = 'new' | 'used';

export type SortOption =
  | 'best_match'
  | 'lowest_price'
  | 'best_value'
  | 'highest_range'
  | 'largest_trunk'
  | 'highest_tow';

export interface SearchState {
  marketMode: MarketMode;
  criteria: SelectedCriterion[];
  /** Minimum % savings required to surface a compromise suggestion (default 10). */
  compromiseMinSavingsPct: number;
  /** Maximum number of non-mustHave criteria dropped per compromise (1 or 2). */
  maxCompromiseDrop: 1 | 2;
  sortBy: SortOption;
}

export interface AddedOption {
  criterionId: CriterionId;
  featureKey: FeatureKey;
  labelDa: string;
  priceDkk: number;
  noteDa?: string;
  bundleKey?: string;
}

export type CriterionStatus = 'met' | 'met_via_option' | 'near_miss' | 'missed';

export interface CriterionResult {
  criterionId: CriterionId;
  status: CriterionStatus;
  detailDa: string;
  optionPriceDkk?: number;
  mustHave: boolean;
}

export interface MatchResult {
  car: CarTrim;
  /** Number of selected criteria with status 'met' or 'met_via_option'. */
  fulfilledCount: number;
  /** Total number of selected criteria. */
  totalCount: number;
  /** Market base price (new or used) before optional equipment packages. */
  basePriceDkk: number;
  /** Whether basePriceDkk comes from priceNewDkk ('new') or priceUsed1To3YrDkk ('used'). */
  priceBasis: PriceBasis;
  /** basePriceDkk + sum of addedOptions.priceDkk. */
  effectivePriceDkk: number;
  addedOptions: AddedOption[];
  criterionResults: CriterionResult[];
  /** True when every criterion marked mustHave === true is 'met' or 'met_via_option'. */
  passedMustHaves: boolean;
  /** Count of criteria with status 'near_miss' (used as tie-breaker and badge). */
  nearMissCount: number;
}

export interface CompromiseSuggestion {
  baseMatch: MatchResult;
  alternativeMatch: MatchResult;
  criteriaDropped: CriterionId[];
  savingsDkk: number;
  savingsPct: number;
  explanationDa: string;
}

export interface PresetDefinition {
  id: string;
  titleDa: string;
  subtitleDa: string;
  marketMode: MarketMode;
  criteria: SelectedCriterion[];
}

export interface CategoryMeta {
  id: CriterionCategory;
  labelDa: string;
  descriptionDa: string;
}
