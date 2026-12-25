import { ALL_CARS, EV_CARS, ICE_HYBRID_CARS } from '../src/data/cars/index';
import { CRITERIA_BY_ID } from '../src/data/criteria';
import type {
  BodySilhouette,
  BodyType,
  CarTrim,
  Drivetrain,
  FeatureKey,
  FeatureStatus,
  FuelType,
  SeatCount,
} from '../src/types/car';

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationIssue {
  severity: ValidationSeverity;
  code: string;
  carId?: string;
  message: string;
}

export interface CatalogSummary {
  total: number;
  evCount: number;
  iceHybridCount: number;
  byFuelType: Record<FuelType, number>;
  byBodyType: Record<BodyType, number>;
  sevenSeaters: number;
  highTowCount: number;
  openableSunroofCount: number;
  multiTrimFamilies: number;
  newAvailableCount: number;
  usedAvailableCount: number;
}

export interface ValidationReport {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  summary: CatalogSummary;
}

export const VALID_FUEL_TYPES: readonly FuelType[] = [
  'el',
  'phev',
  'hybrid',
  'benzin',
  'diesel',
];

export const VALID_BODY_TYPES: readonly BodyType[] = [
  'bybil',
  'hatchback',
  'stationcar',
  'suv',
  'sedan',
  'mpv',
];

export const VALID_SILHOUETTES: readonly BodySilhouette[] = [
  ...VALID_BODY_TYPES,
  'fastback',
];

export const VALID_DRIVETRAINS: readonly Drivetrain[] = ['fwd', 'rwd', 'awd'];
export const VALID_SEAT_COUNTS: readonly SeatCount[] = [4, 5, 6, 7];
export const VALID_FEATURE_STATUSES: readonly FeatureStatus[] = [
  'standard',
  'optional',
  'unavailable',
];

export const VALID_FEATURE_KEYS: readonly FeatureKey[] = [
  'sunroofOpenable',
  'panoramicFixedGlass',
  'heatPump',
  'batteryPreconditioning',
  'v2l',
  'heatedSteeringWheel',
  'heatedSeatsFront',
  'heatedSeatsRear',
  'ventilatedSeats',
  'powerTailgate',
  'keylessEntry',
  'camera360',
  'rearCamera',
  'parkingSensors',
  'adaptiveCruiseControl',
  'laneCentering',
  'blindSpotMonitor',
  'matrixLed',
  'headUpDisplay',
  'wirelessCarPlayAndroidAuto',
  'memorySeats',
  'towbarFactory',
  'quietCabin',
  'threeZoneClimate',
  'appRemoteClimate',
  'highSeatingPosition',
  'automaticTransmission',
];

const FEATURE_KEY_SET = new Set<string>(VALID_FEATURE_KEYS);
const CRITERIA_BRAND_SET = new Set<string>(
  (CRITERIA_BY_ID.brand?.enumOptions ?? []).map((opt) => opt.value),
);

/**
 * Models well-known to have ONLY a fixed panoramic glass roof (no factory openable sunroof).
 * Strictly forbidden from having sunroofOpenable === 'standard' or 'optional'.
 */
const STRICT_FIXED_GLASS_MODELS: ReadonlyArray<{
  label: string;
  matches: (brand: string, model: string) => boolean;
}> = [
  {
    label: 'Tesla Model 3',
    matches: (b, m) => b.includes('tesla') && m.includes('model 3'),
  },
  {
    label: 'Tesla Model Y',
    matches: (b, m) => b.includes('tesla') && m.includes('model y'),
  },
  {
    label: 'Polestar 2',
    matches: (b, m) => b.includes('polestar') && /\b2\b/.test(m),
  },
  {
    label: 'Volvo EX30',
    matches: (b, m) => b.includes('volvo') && m.includes('ex30'),
  },
  {
    label: 'VW ID.3',
    matches: (b, m) =>
      (b.includes('vw') || b.includes('volkswagen')) && m.includes('id.3'),
  },
];

/**
 * Additional models commonly confused in Danish listings (fixed glass roof only).
 * Checked as warnings so the human/agent auditor verifies trim specs carefully.
 */
const LIKELY_FIXED_GLASS_MODELS: ReadonlyArray<{
  label: string;
  matches: (brand: string, model: string) => boolean;
}> = [
  {
    label: 'Cupra Born',
    matches: (b, m) => b.includes('cupra') && m.includes('born'),
  },
  {
    label: 'Ford Mustang Mach-E',
    matches: (b, m) => b.includes('ford') && m.includes('mach-e'),
  },
  {
    label: 'Toyota bZ4X',
    matches: (b, m) => b.includes('toyota') && m.includes('bz4x'),
  },
  {
    label: 'Renault Scenic E-Tech',
    matches: (b, m) => b.includes('renault') && m.includes('scenic'),
  },
  {
    label: 'XPENG G6',
    matches: (b, m) => b.includes('xpeng') && m.includes('g6'),
  },
  {
    label: 'BYD Seal',
    matches: (b, m) =>
      b.includes('byd') && /\bseal\b/.test(m) && !m.includes('seal u') && !m.includes('sealion'),
  },
  {
    label: 'Polestar 4',
    matches: (b, m) => b.includes('polestar') && /\b4\b/.test(m),
  },
  {
    label: 'VW ID.7',
    matches: (b, m) =>
      (b.includes('vw') || b.includes('volkswagen')) && m.includes('id.7'),
  },
];

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const FOREIGN_CURRENCY_RE = /(\b(?:EUR|USD|SEK|NOK|GBP)\b|€|\$|£)/;

const KEY_TRANSPARENT_OPTIONS: ReadonlySet<string> = new Set([
  'sunroofOpenable',
  'towbarFactory',
  'heatPump',
  'camera360',
  'headUpDisplay',
]);

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeBrandKey(brand: string): string {
  return brand
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export interface ValidateOptions {
  evCars?: CarTrim[];
  iceHybridCars?: CarTrim[];
}

export function validateCatalog(
  cars: CarTrim[] = ALL_CARS,
  options: ValidateOptions = { evCars: EV_CARS, iceHybridCars: ICE_HYBRID_CARS },
): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const addError = (code: string, message: string, carId?: string) => {
    errors.push({ severity: 'error', code, carId, message });
  };

  const addWarning = (code: string, message: string, carId?: string) => {
    warnings.push({ severity: 'warning', code, carId, message });
  };

  const evCars = options.evCars ?? cars.filter((c) => c.fuelType === 'el');
  const iceHybridCars =
    options.iceHybridCars ?? cars.filter((c) => c.fuelType !== 'el');

  // 1. Catalog counts & partition checks
  if (cars.length < 80) {
    addError(
      'CATALOG_MIN_TOTAL',
      `Total catalog has ${cars.length} trims; expected at least 80.`,
    );
  }
  if (evCars.length < 42) {
    addError(
      'CATALOG_MIN_EV',
      `EV catalog has ${evCars.length} trims; expected at least 42.`,
    );
  }
  if (iceHybridCars.length < 35) {
    addError(
      'CATALOG_MIN_ICE_HYBRID',
      `ICE/Hybrid/PHEV/Diesel catalog has ${iceHybridCars.length} trims; expected at least 35.`,
    );
  }

  for (const car of evCars) {
    if (car.fuelType !== 'el') {
      addError(
        'EV_PARTITION_FUEL',
        `Car in EV_CARS has fuelType="${car.fuelType}", expected "el".`,
        car.id,
      );
    }
  }
  for (const car of iceHybridCars) {
    if (car.fuelType === 'el') {
      addError(
        'ICE_PARTITION_FUEL',
        `Car in ICE_HYBRID_CARS has fuelType="el", expected non-EV fuel type.`,
        car.id,
      );
    }
  }

  const seenIds = new Set<string>();
  const seenTrimSignature = new Set<string>();
  const brandSpellings = new Map<string, Set<string>>();
  const byFuelType: Record<FuelType, number> = {
    el: 0,
    phev: 0,
    hybrid: 0,
    benzin: 0,
    diesel: 0,
  };
  const byBodyType: Record<BodyType, number> = {
    bybil: 0,
    hatchback: 0,
    stationcar: 0,
    suv: 0,
    sedan: 0,
    mpv: 0,
  };
  const familyCounts = new Map<string, number>();

  let sevenSeaters = 0;
  let highTowCount = 0;
  let openableSunroofCount = 0;
  let newAvailableCount = 0;
  let usedAvailableCount = 0;

  // 2. Per-car validation
  for (const car of cars) {
    const cid = isNonEmptyString(car.id) ? car.id : '<missing-id>';

    // Required strings & ID uniqueness
    if (!isNonEmptyString(car.id)) {
      addError('REQUIRED_STRING', 'Missing or empty id.', cid);
    } else {
      if (!SLUG_RE.test(car.id)) {
        addError(
          'INVALID_ID_SLUG',
          `ID "${car.id}" is not a clean lowercase kebab-case slug.`,
          cid,
        );
      }
      if (seenIds.has(car.id)) {
        addError('DUPLICATE_ID', `Duplicate car ID "${car.id}".`, cid);
      }
      seenIds.add(car.id);
    }

    for (const field of [
      'brand',
      'model',
      'trim',
      'priceNoteDa',
      'dataVerifiedDate',
    ] as const) {
      if (!isNonEmptyString(car[field])) {
        addError('REQUIRED_STRING', `Field "${field}" must be a non-empty string.`, cid);
      }
    }

    if (isNonEmptyString(car.dataVerifiedDate) && !ISO_DATE_RE.test(car.dataVerifiedDate)) {
      addError(
        'INVALID_DATE',
        `dataVerifiedDate "${car.dataVerifiedDate}" must match YYYY-MM-DD.`,
        cid,
      );
    }

    if (!isNonEmptyString(car.imageAccentColor) || !HEX_COLOR_RE.test(car.imageAccentColor)) {
      addError(
        'INVALID_COLOR',
        `imageAccentColor "${car.imageAccentColor}" must be a 6-digit hex color.`,
        cid,
      );
    }

    if (isNonEmptyString(car.priceNoteDa) && FOREIGN_CURRENCY_RE.test(car.priceNoteDa)) {
      addError(
        'FOREIGN_CURRENCY_MENTION',
        `priceNoteDa mentions foreign currency ("${car.priceNoteDa}"); catalog must be 100% Danish DKK only.`,
        cid,
      );
    }

    if (
      !Array.isArray(car.highlightsDa) ||
      car.highlightsDa.length < 2 ||
      car.highlightsDa.length > 4 ||
      car.highlightsDa.some((h) => !isNonEmptyString(h))
    ) {
      addError(
        'INVALID_HIGHLIGHTS',
        `highlightsDa must contain 2–4 non-empty Danish strings (got ${Array.isArray(car.highlightsDa) ? car.highlightsDa.length : 'non-array'}).`,
        cid,
      );
    } else {
      for (const h of car.highlightsDa) {
        if (FOREIGN_CURRENCY_RE.test(h)) {
          addError(
            'FOREIGN_CURRENCY_MENTION',
            `highlightsDa mentions foreign currency ("${h}"); catalog must be 100% Danish DKK only.`,
            cid,
          );
        }
      }
    }

    const maxModelYear = Math.max(2027, new Date().getUTCFullYear() + 1);
    if (!Number.isInteger(car.year) || car.year < 2020 || car.year > maxModelYear) {
      addError('INVALID_YEAR', `year=${car.year} must be an integer between 2020 and ${maxModelYear}.`, cid);
    }

    if (!VALID_FUEL_TYPES.includes(car.fuelType)) {
      addError('INVALID_FUEL_TYPE', `Invalid fuelType "${car.fuelType}".`, cid);
    } else {
      byFuelType[car.fuelType] += 1;
    }

    if (!VALID_BODY_TYPES.includes(car.bodyType)) {
      addError('INVALID_BODY_TYPE', `Invalid bodyType "${car.bodyType}".`, cid);
    } else {
      byBodyType[car.bodyType] += 1;
    }

    if (!VALID_SILHOUETTES.includes(car.bodySilhouette)) {
      addError('INVALID_SILHOUETTE', `Invalid bodySilhouette "${car.bodySilhouette}".`, cid);
    }

    if (!VALID_DRIVETRAINS.includes(car.drivetrain)) {
      addError('INVALID_DRIVETRAIN', `Invalid drivetrain "${car.drivetrain}".`, cid);
    }

    if (!VALID_SEAT_COUNTS.includes(car.seats)) {
      addError('INVALID_SEATS', `Invalid seats=${car.seats}; expected 4, 5, 6, or 7.`, cid);
    }

    // Track brand spelling consistency & duplicate brand prefix in model
    if (isNonEmptyString(car.brand) && isNonEmptyString(car.model)) {
      const bKey = normalizeBrandKey(car.brand);
      const set = brandSpellings.get(bKey) ?? new Set<string>();
      set.add(car.brand.trim());
      brandSpellings.set(bKey, set);

      if (CRITERIA_BRAND_SET.size > 0 && !CRITERIA_BRAND_SET.has(car.brand.trim())) {
        addError(
          'BRAND_NOT_IN_CRITERIA',
          `Brand "${car.brand}" is missing from CRITERIA_BY_ID.brand.enumOptions.`,
          cid,
        );
      }

      const brandTrim = car.brand.trim().toLowerCase();
      const modelTrim = car.model.trim().toLowerCase();
      if (
        modelTrim === brandTrim ||
        modelTrim.startsWith(`${brandTrim} `) ||
        (brandTrim.length >= 2 && modelTrim.startsWith(brandTrim) && /^\d/.test(modelTrim.slice(brandTrim.length)))
      ) {
        addError(
          'DUPLICATE_BRAND_PREFIX_IN_MODEL',
          `Model "${car.model}" redundantly repeats brand "${car.brand}" (renders as "${car.brand} ${car.model}").`,
          cid,
        );
      }
    }

    // Track model families & duplicate trim/year combinations
    const familyKey = `${car.brand.trim().toLowerCase()}::${car.model.trim().toLowerCase()}`;
    familyCounts.set(familyKey, (familyCounts.get(familyKey) ?? 0) + 1);
    const trimSig = `${familyKey}::${car.trim.trim().toLowerCase()}::${car.year}`;
    if (seenTrimSignature.has(trimSig)) {
      addError(
        'DUPLICATE_TRIM_SIGNATURE',
        `Duplicate brand/model/trim/year combination: ${car.brand} ${car.model} ${car.trim} (${car.year}).`,
        cid,
      );
    }
    seenTrimSignature.add(trimSig);

    // 3. Pricing & Depreciation checks
    const hasNew = car.priceNewDkk !== null;
    const hasUsed = car.priceUsed1To3YrDkk !== null;

    if (!hasNew && !hasUsed) {
      addError(
        'PRICE_MISSING_BOTH',
        'At least one of priceNewDkk or priceUsed1To3YrDkk must be non-null.',
        cid,
      );
    }

    if (hasNew) {
      newAvailableCount += 1;
      const p = car.priceNewDkk!;
      const minNew = car.fuelType === 'el' ? 120_000 : 115_000;
      const maxNew = 1_500_000;
      if (!isFiniteNumber(p) || p < minNew || p > maxNew) {
        addError(
          'PRICE_NEW_OUT_OF_BOUNDS',
          `priceNewDkk=${p} out of realistic Danish range [${minNew}, ${maxNew}] for fuelType="${car.fuelType}".`,
          cid,
        );
      }
    }

    if (hasUsed) {
      usedAvailableCount += 1;
      const u = car.priceUsed1To3YrDkk!;
      const minUsed = car.fuelType === 'el' ? 85_000 : 75_000;
      const maxUsed = 1_300_000;
      if (!isFiniteNumber(u) || u < minUsed || u > maxUsed) {
        addError(
          'PRICE_USED_OUT_OF_BOUNDS',
          `priceUsed1To3YrDkk=${u} out of realistic Danish range [${minUsed}, ${maxUsed}] for fuelType="${car.fuelType}".`,
          cid,
        );
      }
    }

    if (hasNew && hasUsed) {
      const pNew = car.priceNewDkk!;
      const pUsed = car.priceUsed1To3YrDkk!;
      if (pUsed >= pNew) {
        addError(
          'PRICE_USED_NOT_LOWER',
          `priceUsed1To3YrDkk (${pUsed}) must be strictly lower than priceNewDkk (${pNew}).`,
          cid,
        );
      } else {
        const depPct = ((pNew - pUsed) / pNew) * 100;
        if (depPct < 15 || depPct > 50) {
          addError(
            'DEPRECIATION_OUT_OF_RANGE',
            `Depreciation ${depPct.toFixed(1)}% (new ${pNew} -> used ${pUsed}) outside realistic 15%–50% range.`,
            cid,
          );
        }
      }
    }

    if (car.monthlyOwnerTaxDkk !== undefined) {
      if (!isFiniteNumber(car.monthlyOwnerTaxDkk) || car.monthlyOwnerTaxDkk < 50 || car.monthlyOwnerTaxDkk > 1500) {
        addError(
          'OWNER_TAX_OUT_OF_RANGE',
          `monthlyOwnerTaxDkk=${car.monthlyOwnerTaxDkk} outside [50, 1500] kr./md.`,
          cid,
        );
      } else if (car.fuelType === 'el' && car.monthlyOwnerTaxDkk > 120) {
        addWarning(
          'EV_HIGH_OWNER_TAX',
          `EV monthlyOwnerTaxDkk=${car.monthlyOwnerTaxDkk} kr./md. looks high (Danish 2026 EV grøn ejerafgift is ~77 kr./md.).`,
          cid,
        );
      } else if ((car.fuelType === 'el' || car.fuelType === 'phev') && car.monthlyOwnerTaxDkk < 75) {
        addError(
          'STALE_2025_OWNER_TAX',
          `${car.fuelType} monthlyOwnerTaxDkk=${car.monthlyOwnerTaxDkk} kr./md. is below Danish 2026 minimum (77 kr./md. = 460 kr./halvår).`,
          cid,
        );
      }
    }

    // Warranty & Safety
    if (!isFiniteNumber(car.warrantyYears) || car.warrantyYears < 2 || car.warrantyYears > 10) {
      addError(
        'WARRANTY_OUT_OF_RANGE',
        `warrantyYears=${car.warrantyYears} outside realistic Danish range [2, 10].`,
        cid,
      );
    }
    if (car.batteryWarrantyYears !== undefined) {
      if (!isFiniteNumber(car.batteryWarrantyYears) || car.batteryWarrantyYears < 6 || car.batteryWarrantyYears > 12) {
        addError(
          'BATTERY_WARRANTY_OUT_OF_RANGE',
          `batteryWarrantyYears=${car.batteryWarrantyYears} outside [6, 12].`,
          cid,
        );
      }
    }
    if (
      car.euroNcapStars !== null &&
      (!Number.isInteger(car.euroNcapStars) || car.euroNcapStars < 0 || car.euroNcapStars > 5)
    ) {
      addError(
        'NCAP_OUT_OF_RANGE',
        `euroNcapStars=${car.euroNcapStars} must be null or integer 0–5.`,
        cid,
      );
    }

    // 4. Fuel-specific physics & domain rules
    if (car.fuelType === 'el') {
      if (!isFiniteNumber(car.wltpRangeKm) || car.wltpRangeKm < 180 || car.wltpRangeKm > 850) {
        addError(
          'EV_WLTP_RANGE',
          `EV must have wltpRangeKm in [180, 850] (got ${car.wltpRangeKm}).`,
          cid,
        );
      }
      if (!isFiniteNumber(car.realWorldRangeKm) || car.realWorldRangeKm <= 0) {
        addError(
          'EV_REAL_WORLD_RANGE_MISSING',
          `EV must have positive realWorldRangeKm (got ${car.realWorldRangeKm}).`,
          cid,
        );
      } else if (isFiniteNumber(car.wltpRangeKm)) {
        if (car.realWorldRangeKm >= car.wltpRangeKm) {
          addError(
            'EV_REAL_WORLD_GE_WLTP',
            `EV realWorldRangeKm (${car.realWorldRangeKm}) must be strictly less than wltpRangeKm (${car.wltpRangeKm}).`,
            cid,
          );
        } else {
          const ratio = car.realWorldRangeKm / car.wltpRangeKm;
          if (ratio < 0.6 || ratio > 0.94) {
            addWarning(
              'EV_REAL_WORLD_RATIO',
              `EV realWorldRangeKm/wltpRangeKm ratio ${(ratio * 100).toFixed(1)}% (${car.realWorldRangeKm}/${car.wltpRangeKm}) looks unusual (expected 60%–94%).`,
              cid,
            );
          }
        }
      }

      if (!isFiniteNumber(car.batteryNetKwh) || car.batteryNetKwh < 20 || car.batteryNetKwh > 130) {
        addError(
          'EV_BATTERY_KWH',
          `EV must have batteryNetKwh in [20, 130] (got ${car.batteryNetKwh}).`,
          cid,
        );
      } else if (isFiniteNumber(car.wltpRangeKm)) {
        const kmPerKwh = car.wltpRangeKm / car.batteryNetKwh;
        if (kmPerKwh < 3.2 || kmPerKwh > 9.5) {
          addError(
            'EV_PHYSICS_EFFICIENCY',
            `EV WLTP/battery ratio ${kmPerKwh.toFixed(2)} km/kWh (${car.wltpRangeKm} km / ${car.batteryNetKwh} kWh) is physically implausible.`,
            cid,
          );
        }
      }

      if (!isFiniteNumber(car.dcChargeKw) || car.dcChargeKw < 30 || car.dcChargeKw > 550) {
        addError(
          'EV_DC_CHARGE',
          `EV must have dcChargeKw in [30, 550] (got ${car.dcChargeKw}).`,
          cid,
        );
      }
      if (car.dc10to80Min !== undefined) {
        if (!isFiniteNumber(car.dc10to80Min) || car.dc10to80Min < 10 || car.dc10to80Min > 65) {
          addError(
            'EV_DC_TIME',
            `EV dc10to80Min=${car.dc10to80Min} outside realistic [10, 65] min.`,
            cid,
          );
        }
      }
      if (!isFiniteNumber(car.acChargeKw) || car.acChargeKw < 3.7 || car.acChargeKw > 22) {
        addError(
          'EV_AC_CHARGE',
          `EV must have acChargeKw in [3.7, 22] (got ${car.acChargeKw}).`,
          cid,
        );
      }
      if (car.fuelConsumptionKmL !== undefined) {
        addError(
          'EV_HAS_FUEL_CONSUMPTION',
          `EV must NOT define fuelConsumptionKmL (got ${car.fuelConsumptionKmL}).`,
          cid,
        );
      }
      if (car.features?.automaticTransmission?.status !== 'standard') {
        addError(
          'EV_AUTOMATIC_STANDARD',
          'EV must have features.automaticTransmission.status === "standard".',
          cid,
        );
      }
    } else if (car.fuelType === 'phev') {
      if (!isFiniteNumber(car.wltpRangeKm) || car.wltpRangeKm < 35 || car.wltpRangeKm > 160) {
        addError(
          'PHEV_WLTP_RANGE',
          `PHEV must have electric wltpRangeKm in [35, 160] (got ${car.wltpRangeKm}).`,
          cid,
        );
      }
      if (!isFiniteNumber(car.batteryNetKwh) || car.batteryNetKwh < 8 || car.batteryNetKwh > 40) {
        addError(
          'PHEV_BATTERY_KWH',
          `PHEV must have batteryNetKwh in [8, 40] (got ${car.batteryNetKwh}).`,
          cid,
        );
      }
      if (
        car.realWorldRangeKm !== undefined &&
        isFiniteNumber(car.wltpRangeKm) &&
        car.realWorldRangeKm >= car.wltpRangeKm
      ) {
        addError(
          'PHEV_REAL_WORLD_GE_WLTP',
          `PHEV realWorldRangeKm (${car.realWorldRangeKm}) must be less than wltpRangeKm (${car.wltpRangeKm}).`,
          cid,
        );
      }
      if (car.features?.automaticTransmission?.status !== 'standard') {
        addError(
          'PHEV_AUTOMATIC_STANDARD',
          'PHEV must have features.automaticTransmission.status === "standard".',
          cid,
        );
      }
    } else {
      // benzin | hybrid | diesel
      if (
        !isFiniteNumber(car.fuelConsumptionKmL) ||
        car.fuelConsumptionKmL < 8 ||
        car.fuelConsumptionKmL > 35
      ) {
        addError(
          'ICE_FUEL_CONSUMPTION',
          `${car.fuelType} car must have fuelConsumptionKmL in [8, 35] (got ${car.fuelConsumptionKmL}).`,
          cid,
        );
      }
      if (car.wltpRangeKm !== undefined) {
        addError(
          'ICE_HAS_EV_RANGE',
          `${car.fuelType} car must NOT define electric wltpRangeKm (got ${car.wltpRangeKm}).`,
          cid,
        );
      }
      if (car.batteryNetKwh !== undefined) {
        addError(
          'ICE_HAS_EV_BATTERY',
          `${car.fuelType} car must NOT define plug-in batteryNetKwh (got ${car.batteryNetKwh}).`,
          cid,
        );
      }
      if (car.dcChargeKw !== undefined) {
        addError(
          'ICE_HAS_DC_CHARGE',
          `${car.fuelType} car must NOT define dcChargeKw (got ${car.dcChargeKw}).`,
          cid,
        );
      }
      if (car.fuelType === 'hybrid' && car.features?.automaticTransmission?.status !== 'standard') {
        addError(
          'HYBRID_AUTOMATIC_STANDARD',
          'Full hybrid must have automaticTransmission.status === "standard" (manual mild-hybrids should use fuelType="benzin").',
          cid,
        );
      }
    }

    // General vehicle physics & dimensions
    if (!isFiniteNumber(car.powerHp) || car.powerHp < 55 || car.powerHp > 1050) {
      addError('POWER_OUT_OF_RANGE', `powerHp=${car.powerHp} outside [55, 1050].`, cid);
    }
    if (!isFiniteNumber(car.zeroToHundredSec) || car.zeroToHundredSec < 2 || car.zeroToHundredSec > 18) {
      addError(
        'ACCEL_OUT_OF_RANGE',
        `zeroToHundredSec=${car.zeroToHundredSec} outside [2.0, 18.0].`,
        cid,
      );
    }
    if (!isFiniteNumber(car.trunkLiters) || car.trunkLiters < 150 || car.trunkLiters > 1600) {
      addError('TRUNK_OUT_OF_RANGE', `trunkLiters=${car.trunkLiters} outside [150, 1600].`, cid);
    }
    if (car.seats >= 7 && isFiniteNumber(car.trunkLiters) && car.trunkLiters < 450) {
      addError(
        'SEVEN_SEATER_TRUNK_BEHIND_2ND_ROW',
        `7-seater trunkLiters=${car.trunkLiters} L looks like 3rd-row-up volume; CarTrim contract requires VDA volume behind 2nd row (>= 450 L).`,
        cid,
      );
    }
    if (car.trunkMaxLiters !== undefined) {
      if (!isFiniteNumber(car.trunkMaxLiters) || car.trunkMaxLiters <= car.trunkLiters || car.trunkMaxLiters > 4500) {
        addError(
          'TRUNK_MAX_INVALID',
          `trunkMaxLiters=${car.trunkMaxLiters} must be > trunkLiters (${car.trunkLiters}) and <= 4500.`,
          cid,
        );
      }
    }
    if (car.frunkLiters !== undefined) {
      if (!isFiniteNumber(car.frunkLiters) || car.frunkLiters < 0 || car.frunkLiters > 200) {
        addError('FRUNK_OUT_OF_RANGE', `frunkLiters=${car.frunkLiters} outside [0, 200].`, cid);
      } else if (car.fuelType !== 'el' && car.frunkLiters > 0) {
        addWarning(
          'NON_EV_FRUNK',
          `Non-EV car has frunkLiters=${car.frunkLiters}; verify this is intentional.`,
          cid,
        );
      }
    }
    if (!Number.isInteger(car.isofixCount) || car.isofixCount < 0 || car.isofixCount > 5) {
      addError('ISOFIX_INVALID', `isofixCount=${car.isofixCount} must be integer 0–5.`, cid);
    }
    if (!isFiniteNumber(car.towWeightKg) || car.towWeightKg < 0 || car.towWeightKg > 3500) {
      addError('TOW_WEIGHT_INVALID', `towWeightKg=${car.towWeightKg} outside [0, 3500].`, cid);
    }
    if (car.roofLoadKg !== undefined && (!isFiniteNumber(car.roofLoadKg) || car.roofLoadKg < 0 || car.roofLoadKg > 150)) {
      addError('ROOF_LOAD_INVALID', `roofLoadKg=${car.roofLoadKg} outside [0, 150].`, cid);
    }
    if (car.lengthMm !== undefined && (!isFiniteNumber(car.lengthMm) || car.lengthMm < 3300 || car.lengthMm > 5400)) {
      addError('LENGTH_INVALID', `lengthMm=${car.lengthMm} outside [3300, 5400].`, cid);
    }

    // 5. Sunroof & Fixed-glass accuracy check
    const brandLower = car.brand.toLowerCase();
    const modelLower = car.model.toLowerCase();
    const sunroof = car.features?.sunroofOpenable;

    for (const rule of STRICT_FIXED_GLASS_MODELS) {
      if (rule.matches(brandLower, modelLower)) {
        if (sunroof?.status === 'standard' || sunroof?.status === 'optional') {
          addError(
            'SUNROOF_FIXED_GLASS_VIOLATION',
            `${rule.label} has a fixed panoramic glass roof — sunroofOpenable must be "unavailable" (got "${sunroof.status}").`,
            cid,
          );
        }
      }
    }
    for (const rule of LIKELY_FIXED_GLASS_MODELS) {
      if (rule.matches(brandLower, modelLower)) {
        if (sunroof?.status === 'standard' || sunroof?.status === 'optional') {
          addWarning(
            'SUNROOF_LIKELY_FIXED_GLASS',
            `${rule.label} typically has a fixed glass roof in DK — verify sunroofOpenable="${sunroof.status}".`,
            cid,
          );
        }
      }
    }

    // 6. Features, bundles & option pricing sanity
    if (!car.features || typeof car.features !== 'object') {
      addError('FEATURES_MISSING', 'features map is missing.', cid);
    } else {
      const bundlePrices = new Map<string, number>();

      for (const [key, avail] of Object.entries(car.features)) {
        if (!FEATURE_KEY_SET.has(key)) {
          addError('UNKNOWN_FEATURE_KEY', `Unknown feature key "${key}".`, cid);
          continue;
        }
        if (!avail) continue;
        if (!VALID_FEATURE_STATUSES.includes(avail.status)) {
          addError(
            'INVALID_FEATURE_STATUS',
            `Feature "${key}" has invalid status "${String(avail.status)}".`,
            cid,
          );
          continue;
        }
        if (avail.noteDa && FOREIGN_CURRENCY_RE.test(avail.noteDa)) {
          addError(
            'FOREIGN_CURRENCY_MENTION',
            `Feature "${key}" noteDa mentions foreign currency ("${avail.noteDa}"); must be DKK only.`,
            cid,
          );
        }
        if (avail.bundleId !== undefined) {
          if (avail.status !== 'optional') {
            addError(
              'NON_OPTIONAL_HAS_BUNDLE',
              `Feature "${key}" has status="${avail.status}" and must NOT specify bundleId ("${avail.bundleId}").`,
              cid,
            );
          } else if (!isNonEmptyString(avail.bundleId) || !SLUG_RE.test(avail.bundleId)) {
            addError(
              'INVALID_BUNDLE_ID',
              `Feature "${key}" bundleId "${avail.bundleId}" must be a lowercase kebab-case slug.`,
              cid,
            );
          }
        }
        if (avail.includesBundles !== undefined) {
          if (avail.status !== 'optional') {
            addError(
              'NON_OPTIONAL_HAS_BUNDLE',
              `Feature "${key}" has status="${avail.status}" and must NOT specify includesBundles.`,
              cid,
            );
          } else if (
            !Array.isArray(avail.includesBundles) ||
            avail.includesBundles.length === 0 ||
            avail.includesBundles.some((b) => !isNonEmptyString(b) || !SLUG_RE.test(b))
          ) {
            addError(
              'INVALID_INCLUDES_BUNDLES',
              `Feature "${key}" includesBundles must be a non-empty array of kebab-case slugs.`,
              cid,
            );
          } else if (avail.bundleId && avail.includesBundles.includes(avail.bundleId)) {
            addError(
              'BUNDLE_SELF_INCLUDE',
              `Feature "${key}" includesBundles cannot include its own bundleId "${avail.bundleId}".`,
              cid,
            );
          }
        }
        if (avail.status === 'optional') {
          if (
            !isFiniteNumber(avail.optionPriceDkk) ||
            avail.optionPriceDkk < 2_000 ||
            avail.optionPriceDkk > 80_000
          ) {
            addError(
              'OPTION_PRICE_OUT_OF_RANGE',
              `Optional feature "${key}" must have optionPriceDkk in [2000, 80000] (got ${avail.optionPriceDkk}).`,
              cid,
            );
          } else {
            if (avail.bundleId) {
              const prevPrice = bundlePrices.get(avail.bundleId);
              if (prevPrice !== undefined && prevPrice !== avail.optionPriceDkk) {
                addWarning(
                  'BUNDLE_PRICE_MISMATCH',
                  `Bundle "${avail.bundleId}" has differing prices (${prevPrice} vs ${avail.optionPriceDkk} kr.) on feature "${key}".`,
                  cid,
                );
              } else {
                bundlePrices.set(avail.bundleId, avail.optionPriceDkk);
              }
            }
            if (KEY_TRANSPARENT_OPTIONS.has(key) && !isNonEmptyString(avail.noteDa)) {
              addWarning(
                'OPTION_NOTE_MISSING',
                `Optional feature "${key}" (+${avail.optionPriceDkk} kr.) lacks a Danish noteDa explaining the package/option.`,
                cid,
              );
            }
            if (key === 'towbarFactory' && (avail.optionPriceDkk < 5_000 || avail.optionPriceDkk > 28_000)) {
              addWarning(
                'OPTION_PRICE_SUSPECT',
                `towbarFactory optionPriceDkk=${avail.optionPriceDkk} kr. looks unusual for DK (typically 6.000–22.000 kr.).`,
                cid,
              );
            }
            if (key === 'heatPump' && (avail.optionPriceDkk < 5_000 || avail.optionPriceDkk > 24_000)) {
              addWarning(
                'OPTION_PRICE_SUSPECT',
                `heatPump optionPriceDkk=${avail.optionPriceDkk} kr. looks unusual for DK (typically 7.000–16.000 kr.).`,
                cid,
              );
            }
          }
        } else if (avail.optionPriceDkk !== undefined) {
          addError(
            'NON_OPTIONAL_HAS_PRICE',
            `Feature "${key}" has status="${avail.status}" and must NOT specify optionPriceDkk (${avail.optionPriceDkk}).`,
            cid,
          );
        }
      }

      if (car.towWeightKg === 0 && car.features.towbarFactory?.status === 'standard') {
        addError(
          'TOWBAR_STANDARD_ZERO_TOW',
          'towWeightKg is 0 but features.towbarFactory is "standard".',
          cid,
        );
      }
      if (
        car.towWeightKg > 0 &&
        car.features.towbarFactory?.status !== 'standard' &&
        car.features.towbarFactory?.status !== 'optional'
      ) {
        addError(
          'TOWBAR_MISSING_FOR_TOWABLE_CAR',
          `Car approves towWeightKg=${car.towWeightKg} kg but features.towbarFactory is "${car.features.towbarFactory?.status ?? 'omitted'}"; must be "standard" or "optional".`,
          cid,
        );
      }

      const srOpt = car.features.sunroofOpenable;
      const glOpt = car.features.panoramicFixedGlass;
      if (srOpt?.status === 'optional' && glOpt?.status === 'optional') {
        const sharesBundle = Boolean(srOpt.bundleId && srOpt.bundleId === glOpt.bundleId);
        const sharesExactNote = Boolean(
          isNonEmptyString(srOpt.noteDa) &&
            srOpt.noteDa === glOpt.noteDa &&
            srOpt.optionPriceDkk === glOpt.optionPriceDkk,
        );
        if (!sharesBundle && !sharesExactNote) {
          addError(
            'SUNROOF_GLASS_MISSING_BUNDLE',
            'Both sunroofOpenable and panoramicFixedGlass are optional without a shared bundleId (risks double-charging).',
            cid,
          );
        }
      }
    }

    // Coverage tallies
    if (car.seats >= 7) sevenSeaters += 1;
    if (car.towWeightKg >= 1500) highTowCount += 1;
    if (sunroof?.status === 'standard' || sunroof?.status === 'optional') {
      openableSunroofCount += 1;
    }
  }

  // Cross-catalog brand spelling consistency check (e.g. "Skoda" vs "Škoda")
  for (const spellings of brandSpellings.values()) {
    if (spellings.size > 1) {
      addError(
        'BRAND_CASING_INCONSISTENCY',
        `Inconsistent brand spellings across catalog: ${[...spellings].sort().join(' vs ')}.`,
      );
    }
  }

  // 7. Coverage checks across catalog
  for (const bt of VALID_BODY_TYPES) {
    if (byBodyType[bt] < 2) {
      addError(
        'COVERAGE_BODY_TYPE',
        `Body type "${bt}" has only ${byBodyType[bt]} trim(s); expected at least 2.`,
      );
    }
  }
  for (const ft of VALID_FUEL_TYPES) {
    if (byFuelType[ft] < 2) {
      addError(
        'COVERAGE_FUEL_TYPE',
        `Fuel type "${ft}" has only ${byFuelType[ft]} trim(s); expected at least 2.`,
      );
    }
  }

  if (sevenSeaters < 4) {
    addError(
      'COVERAGE_SEVEN_SEATERS',
      `Only ${sevenSeaters} 7-seater trims found; expected at least 4.`,
    );
  }
  if (highTowCount < 12) {
    addError(
      'COVERAGE_HIGH_TOW',
      `Only ${highTowCount} trims with towWeightKg >= 1500 kg found; expected at least 12.`,
    );
  }
  if (openableSunroofCount < 12) {
    addError(
      'COVERAGE_OPENABLE_SUNROOF',
      `Only ${openableSunroofCount} trims with openable sunroof (standard or optional) found; expected at least 12.`,
    );
  }

  let multiTrimFamilies = 0;
  for (const count of familyCounts.values()) {
    if (count >= 2) multiTrimFamilies += 1;
  }
  if (multiTrimFamilies < 12) {
    addError(
      'COVERAGE_MULTI_TRIM',
      `Only ${multiTrimFamilies} multi-trim model families found; expected at least 12 for rich Pareto compromise matching.`,
    );
  }

  if (newAvailableCount < 50) {
    addError(
      'COVERAGE_NEW_CARS',
      `Only ${newAvailableCount} trims have priceNewDkk; expected at least 50.`,
    );
  }
  if (usedAvailableCount < 45) {
    addError(
      'COVERAGE_USED_CARS',
      `Only ${usedAvailableCount} trims have priceUsed1To3YrDkk; expected at least 45.`,
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      total: cars.length,
      evCount: evCars.length,
      iceHybridCount: iceHybridCars.length,
      byFuelType,
      byBodyType,
      sevenSeaters,
      highTowCount,
      openableSunroofCount,
      multiTrimFamilies,
      newAvailableCount,
      usedAvailableCount,
    },
  };
}

function formatReport(report: ValidationReport): string {
  const { summary, errors, warnings } = report;
  const lines: string[] = [
    '=== Find Min Næste Bil — Catalog Validation Report ===',
    `Total trims: ${summary.total} (EV: ${summary.evCount}, ICE/Hybrid/PHEV/Diesel: ${summary.iceHybridCount})`,
    `Fuel types:  ${Object.entries(summary.byFuelType)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ')}`,
    `Body types:  ${Object.entries(summary.byBodyType)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ')}`,
    `Coverage:    7-seaters=${summary.sevenSeaters}, tow>=1500kg=${summary.highTowCount}, openableSunroof=${summary.openableSunroofCount}, multiTrimFamilies=${summary.multiTrimFamilies}`,
    `Markets:     new=${summary.newAvailableCount}, used(1-3yr)=${summary.usedAvailableCount}`,
    `Result:      ${report.ok ? 'PASS' : 'FAIL'} (${errors.length} error(s), ${warnings.length} warning(s))`,
  ];

  if (errors.length > 0) {
    lines.push('', '--- ERRORS ---');
    for (const err of errors) {
      lines.push(`  [ERROR] ${err.code}${err.carId ? ` (${err.carId})` : ''}: ${err.message}`);
    }
  }
  if (warnings.length > 0) {
    lines.push('', '--- WARNINGS ---');
    for (const warn of warnings) {
      lines.push(`  [WARN]  ${warn.code}${warn.carId ? ` (${warn.carId})` : ''}: ${warn.message}`);
    }
  }

  return lines.join('\n');
}

interface MinimalProcess {
  argv?: string[];
  env?: Record<string, string | undefined>;
  exitCode?: number;
}

const proc = (globalThis as { process?: MinimalProcess }).process;
const argv = proc?.argv ?? [];
const isDirectRun =
  !proc?.env?.VITEST &&
  (Boolean(argv[1]?.includes('vite-node')) ||
    argv.slice(1).some((arg) => arg.replace(/\\/g, '/').endsWith('validate-catalog.ts')));

if (isDirectRun) {
  const report = validateCatalog(ALL_CARS, {
    evCars: EV_CARS,
    iceHybridCars: ICE_HYBRID_CARS,
  });
  console.log(formatReport(report));
  if (argv.includes('--audit-dump')) {
    console.log('\n--- AUDIT DUMP (108+ TRIMS) ---');
    for (const c of ALL_CARS) {
      const dep =
        c.priceNewDkk && c.priceUsed1To3YrDkk
          ? `${(((c.priceNewDkk - c.priceUsed1To3YrDkk) / c.priceNewDkk) * 100).toFixed(1)}%`
          : 'n/a';
      const sr = c.features.sunroofOpenable
        ? `${c.features.sunroofOpenable.status}${c.features.sunroofOpenable.optionPriceDkk ? `(+${c.features.sunroofOpenable.optionPriceDkk})` : ''}`
        : 'omit';
      const gl = c.features.panoramicFixedGlass?.status ?? 'omit';
      const opts = Object.entries(c.features)
        .filter(([, v]) => v?.status === 'optional')
        .map(([k, v]) => `${k}:${v?.optionPriceDkk}(${v?.noteDa ?? ''})`)
        .join('; ');
      console.log(
        [
          c.id,
          `${c.brand} ${c.model} ${c.trim} (${c.year})`,
          `${c.fuelType}/${c.bodyType}/${c.drivetrain}/${c.seats}s`,
          `new=${c.priceNewDkk ?? '-'} used=${c.priceUsed1To3YrDkk ?? '-'} dep=${dep}`,
          c.fuelType === 'el'
            ? `wltp=${c.wltpRangeKm} real=${c.realWorldRangeKm} bat=${c.batteryNetKwh}kWh dc=${c.dcChargeKw}kW/${c.dc10to80Min}m ac=${c.acChargeKw}kW`
            : c.fuelType === 'phev'
              ? `wltp=${c.wltpRangeKm} bat=${c.batteryNetKwh}kWh kmL=${c.fuelConsumptionKmL ?? '-'}`
              : `kmL=${c.fuelConsumptionKmL}`,
          `hp=${c.powerHp} trunk=${c.trunkLiters}L tow=${c.towWeightKg}kg war=${c.warrantyYears}y ncap=${c.euroNcapStars}`,
          `sr=${sr} glass=${gl}`,
          opts ? `OPTS=[${opts}]` : '',
        ]
          .filter(Boolean)
          .join(' | '),
      );
    }
  }
  if (!report.ok && proc) {
    proc.exitCode = 1;
  }
}
