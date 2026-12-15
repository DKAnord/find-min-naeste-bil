/**
 * Canonical domain model for Danish car trims ("Find Min Næste Bil").
 * All prices are in DKK including Danish registration tax (registreringsafgift) & delivery.
 */

export type FuelType = 'el' | 'phev' | 'hybrid' | 'benzin' | 'diesel';

export type BodyType =
  | 'bybil'
  | 'hatchback'
  | 'stationcar'
  | 'suv'
  | 'sedan'
  | 'mpv';

export type BodySilhouette = BodyType | 'fastback';

export type Drivetrain = 'fwd' | 'rwd' | 'awd';

export type SeatCount = 4 | 5 | 6 | 7;

export type FeatureStatus = 'standard' | 'optional' | 'unavailable';

export interface FeatureAvailability {
  status: FeatureStatus;
  /** Estimated Danish option/package price in DKK when status === 'optional'. */
  optionPriceDkk?: number;
  /** Optional Danish clarification, e.g. "Indgår i Plus-pakke" or "Kun fast glastag". */
  noteDa?: string;
  /**
   * Canonical package/bundle identifier on this trim (e.g. "advanced-pakke", "plus-pakke").
   * Two optional features sharing the same bundleId on a car are charged only once (max price).
   */
  bundleId?: string;
  /**
   * Optional list of lower-tier bundleIds strictly included inside this package
   * (e.g. "innovation-pakke" includes ["premium-pakke"]), preventing hierarchical double-charging.
   */
  includesBundles?: string[];
}

export type FeatureKey =
  | 'sunroofOpenable'
  | 'panoramicFixedGlass'
  | 'heatPump'
  | 'batteryPreconditioning'
  | 'v2l'
  | 'heatedSteeringWheel'
  | 'heatedSeatsFront'
  | 'heatedSeatsRear'
  | 'ventilatedSeats'
  | 'powerTailgate'
  | 'keylessEntry'
  | 'camera360'
  | 'rearCamera'
  | 'parkingSensors'
  | 'adaptiveCruiseControl'
  | 'laneCentering'
  | 'blindSpotMonitor'
  | 'matrixLed'
  | 'headUpDisplay'
  | 'wirelessCarPlayAndroidAuto'
  | 'memorySeats'
  | 'towbarFactory'
  | 'quietCabin'
  | 'threeZoneClimate'
  | 'appRemoteClimate'
  | 'highSeatingPosition'
  | 'automaticTransmission';

/**
 * Sparse feature map on a CarTrim.
 * Omitted keys are interpreted by the matching engine as `{ status: 'unavailable' }`.
 * Data authors should explicitly include all 'standard' and 'optional' features, plus
 * helpful 'unavailable' notes where buyers often confuse trims (e.g., fixed glass vs openable sunroof).
 */
export type CarFeatureMap = Partial<Record<FeatureKey, FeatureAvailability>>;

export interface SearchQueryOverrides {
  bilbasen?: string;
  biltorvet?: string;
  autouncle?: string;
}

export interface CarTrim {
  /** Unique deterministic slug, e.g. "skoda-elroq-85-2025". */
  id: string;
  brand: string;
  model: string;
  trim: string;
  /** Model year represented by this entry (e.g. 2025, 2026, or 2023 for used-only trims). */
  year: number;
  bodyType: BodyType;
  fuelType: FuelType;

  /** Danish new list/campaign price in DKK (inkl. registreringsafgift). Null if only sold used. */
  priceNewDkk: number | null;
  /** Realistic Danish 1–3 year used market price in DKK. Null if brand-new model with no used supply yet. */
  priceUsed1To3YrDkk: number | null;
  /** Green owner tax converted to monthly DKK (grøn ejerafgift / 6). */
  monthlyOwnerTaxDkk?: number;

  /** Danish factory warranty in years (e.g. 2, 3, 5, 6, 7). */
  warrantyYears: number;
  /** Optional high-voltage battery warranty in years (typically 8 for EV/PHEV). */
  batteryWarrantyYears?: number;
  /** Euro NCAP star rating (0–5) or null if untested. */
  euroNcapStars: number | null;

  /** Electric WLTP range in km (EV & PHEV). */
  wltpRangeKm?: number;
  /** Realistic Danish mixed/motorway electric range in km (EV & optionally PHEV). */
  realWorldRangeKm?: number;
  /** Usable net battery capacity in kWh (EV & PHEV). */
  batteryNetKwh?: number;
  /** Peak DC fast-charge power in kW. */
  dcChargeKw?: number;
  /** DC 10–80% charging time in minutes. */
  dc10to80Min?: number;
  /** On-board AC charging power in kW (e.g. 11, 22, 7.4, 3.7). */
  acChargeKw?: number;
  /** WLTP fuel economy in km/l (benzin, diesel, hybrid, optionally phev). */
  fuelConsumptionKmL?: number;

  powerHp: number;
  zeroToHundredSec: number;
  drivetrain: Drivetrain;

  seats: SeatCount;
  /** Standard luggage volume in liters (VDA behind 2nd row). */
  trunkLiters: number;
  /** Maximum luggage volume with rear seats folded (liters). */
  trunkMaxLiters?: number;
  /** Front trunk (frunk) volume in liters (0 or omitted if none). */
  frunkLiters?: number;
  /** Number of ISOFIX child seat anchor points (typically 2 or 3). */
  isofixCount: number;
  /** Max braked towing capacity in kg (0 if not approved for towing). */
  towWeightKg: number;
  /** Max roof load in kg (0 if roof rack/box is not approved). */
  roofLoadKg?: number;
  /** Exterior length in millimeters. */
  lengthMm?: number;

  features: CarFeatureMap;

  /** 2–4 concise Danish bullets highlighting this trim's strengths or trade-offs. */
  highlightsDa: string[];
  /** Muted hex paint color used sparingly on the car silhouette accent. */
  imageAccentColor: string;
  bodySilhouette: BodySilhouette;
  searchQueryOverrides?: SearchQueryOverrides;

  /** ISO date (YYYY-MM-DD) when pricing & specs were verified. */
  dataVerifiedDate: string;
  /** Short Danish price basis note (e.g. "Vejl. dansk nypris 2025/2026 inkl. lev."). */
  priceNoteDa: string;
}

export const FUEL_TYPE_LABELS_DA: Record<FuelType, string> = {
  el: 'Elbil',
  phev: 'Plug-in hybrid',
  hybrid: 'Hybrid',
  benzin: 'Benzin',
  diesel: 'Diesel',
};

export const BODY_TYPE_LABELS_DA: Record<BodyType, string> = {
  bybil: 'Bybil',
  hatchback: 'Hatchback',
  stationcar: 'Stationcar',
  suv: 'SUV / Crossover',
  sedan: 'Sedan',
  mpv: 'MPV / Familiebus',
};

export const DRIVETRAIN_LABELS_DA: Record<Drivetrain, string> = {
  fwd: 'Forhjulstræk',
  rwd: 'Baghjulstræk',
  awd: 'Firehjulstræk (AWD)',
};
