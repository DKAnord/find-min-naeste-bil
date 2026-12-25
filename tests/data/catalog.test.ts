// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ALL_CARS,
  EV_CARS,
  ICE_HYBRID_CARS,
} from '../../src/data/cars/index';
import type { CarTrim } from '../../src/types/car';
import {
  VALID_BODY_TYPES,
  VALID_FUEL_TYPES,
  validateCatalog,
  type ValidationIssue,
} from '../../scripts/validate-catalog';

function formatIssues(issues: ValidationIssue[]): string {
  return issues
    .map((i) => `${i.code}${i.carId ? ` [${i.carId}]` : ''}: ${i.message}`)
    .join('\n');
}

describe('Danish Car Catalog — Automated Data Integrity Suite', () => {
  const report = validateCatalog(ALL_CARS, {
    evCars: EV_CARS,
    iceHybridCars: ICE_HYBRID_CARS,
  });

  const errorsByCodes = (codes: string[]) =>
    report.errors.filter((e) => codes.includes(e.code));

  it('meets minimum catalog size & partition requirements (>=80 total, >=42 EV, >=35 ICE/Hybrid)', () => {
    expect(ALL_CARS.length).toBeGreaterThanOrEqual(80);
    expect(EV_CARS.length).toBeGreaterThanOrEqual(42);
    expect(ICE_HYBRID_CARS.length).toBeGreaterThanOrEqual(35);
    expect(ALL_CARS.length).toBe(EV_CARS.length + ICE_HYBRID_CARS.length);

    const partitionErrors = errorsByCodes([
      'EV_PARTITION_FUEL',
      'ICE_PARTITION_FUEL',
    ]);
    expect(partitionErrors, formatIssues(partitionErrors)).toEqual([]);
  });

  it('has zero duplicate IDs, valid slugs, and complete required metadata', () => {
    const idAndMetaErrors = errorsByCodes([
      'REQUIRED_STRING',
      'INVALID_ID_SLUG',
      'DUPLICATE_ID',
      'DUPLICATE_TRIM_SIGNATURE',
      'BRAND_CASING_INCONSISTENCY',
      'BRAND_NOT_IN_CRITERIA',
      'DUPLICATE_BRAND_PREFIX_IN_MODEL',
      'INVALID_DATE',
      'INVALID_COLOR',
      'INVALID_HIGHLIGHTS',
      'INVALID_YEAR',
      'INVALID_FUEL_TYPE',
      'INVALID_BODY_TYPE',
      'INVALID_SILHOUETTE',
      'INVALID_DRIVETRAIN',
      'INVALID_SEATS',
      'WARRANTY_OUT_OF_RANGE',
      'BATTERY_WARRANTY_OUT_OF_RANGE',
      'NCAP_OUT_OF_RANGE',
    ]);
    expect(idAndMetaErrors, formatIssues(idAndMetaErrors)).toEqual([]);
  });

  it('enforces realistic Danish pricing bounds, DKK-only copy & 15–50% used depreciation', () => {
    const pricingErrors = errorsByCodes([
      'PRICE_MISSING_BOTH',
      'PRICE_NEW_OUT_OF_BOUNDS',
      'PRICE_USED_OUT_OF_BOUNDS',
      'PRICE_USED_NOT_LOWER',
      'DEPRECIATION_OUT_OF_RANGE',
      'OWNER_TAX_OUT_OF_RANGE',
      'STALE_2025_OWNER_TAX',
      'FOREIGN_CURRENCY_MENTION',
    ]);
    expect(pricingErrors, formatIssues(pricingErrors)).toEqual([]);
  });

  it('enforces strict EV, PHEV, and ICE/Hybrid physics & domain sanity', () => {
    const physicsErrors = errorsByCodes([
      'EV_WLTP_RANGE',
      'EV_REAL_WORLD_RANGE_MISSING',
      'EV_REAL_WORLD_GE_WLTP',
      'EV_BATTERY_KWH',
      'EV_PHYSICS_EFFICIENCY',
      'EV_DC_CHARGE',
      'EV_DC_TIME',
      'EV_AC_CHARGE',
      'EV_HAS_FUEL_CONSUMPTION',
      'EV_AUTOMATIC_STANDARD',
      'PHEV_WLTP_RANGE',
      'PHEV_BATTERY_KWH',
      'PHEV_REAL_WORLD_GE_WLTP',
      'PHEV_AUTOMATIC_STANDARD',
      'ICE_FUEL_CONSUMPTION',
      'ICE_HAS_EV_RANGE',
      'ICE_HAS_EV_BATTERY',
      'ICE_HAS_DC_CHARGE',
      'HYBRID_AUTOMATIC_STANDARD',
      'POWER_OUT_OF_RANGE',
      'ACCEL_OUT_OF_RANGE',
      'TRUNK_OUT_OF_RANGE',
      'SEVEN_SEATER_TRUNK_BEHIND_2ND_ROW',
      'TRUNK_MAX_INVALID',
      'FRUNK_OUT_OF_RANGE',
      'ISOFIX_INVALID',
      'TOW_WEIGHT_INVALID',
      'ROOF_LOAD_INVALID',
      'LENGTH_INVALID',
    ]);
    expect(physicsErrors, formatIssues(physicsErrors)).toEqual([]);
  });

  it('does NOT mislabel known fixed-glass-roof models as openable sunroofs', () => {
    const sunroofErrors = errorsByCodes(['SUNROOF_FIXED_GLASS_VIOLATION']);
    expect(sunroofErrors, formatIssues(sunroofErrors)).toEqual([]);
  });

  it('enforces valid feature keys & sensible optional package pricing (2.000–80.000 kr.)', () => {
    const featureErrors = errorsByCodes([
      'FEATURES_MISSING',
      'UNKNOWN_FEATURE_KEY',
      'INVALID_FEATURE_STATUS',
      'OPTION_PRICE_OUT_OF_RANGE',
      'NON_OPTIONAL_HAS_PRICE',
      'NON_OPTIONAL_HAS_BUNDLE',
      'INVALID_BUNDLE_ID',
      'INVALID_INCLUDES_BUNDLES',
      'BUNDLE_SELF_INCLUDE',
      'TOWBAR_STANDARD_ZERO_TOW',
      'TOWBAR_MISSING_FOR_TOWABLE_CAR',
      'SUNROOF_GLASS_MISSING_BUNDLE',
    ]);
    expect(featureErrors, formatIssues(featureErrors)).toEqual([]);
  });

  it('provides rich market coverage across all 6 body types, 5 fuel types, 7-seaters, high-tow, sunroofs, and multi-trim pairs', () => {
    for (const bt of VALID_BODY_TYPES) {
      expect(
        report.summary.byBodyType[bt],
        `Expected >= 2 trims for bodyType="${bt}"`,
      ).toBeGreaterThanOrEqual(2);
    }
    for (const ft of VALID_FUEL_TYPES) {
      expect(
        report.summary.byFuelType[ft],
        `Expected >= 2 trims for fuelType="${ft}"`,
      ).toBeGreaterThanOrEqual(2);
    }

    const coverageErrors = errorsByCodes([
      'COVERAGE_BODY_TYPE',
      'COVERAGE_FUEL_TYPE',
      'COVERAGE_SEVEN_SEATERS',
      'COVERAGE_HIGH_TOW',
      'COVERAGE_OPENABLE_SUNROOF',
      'COVERAGE_MULTI_TRIM',
      'COVERAGE_NEW_CARS',
      'COVERAGE_USED_CARS',
    ]);
    expect(coverageErrors, formatIssues(coverageErrors)).toEqual([]);
  });

  it('passes overall catalog validation with zero errors', () => {
    expect(report.errors, formatIssues(report.errors)).toEqual([]);
    expect(report.ok).toBe(true);
  });
});

describe('Catalog Validator Guardrails (Self-Test)', () => {
  const sampleValidEv: CarTrim = {
    id: 'tesla-model-y-lr-rwd-2025',
    brand: 'Tesla',
    model: 'Model Y',
    trim: 'Long Range RWD',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 349990,
    priceUsed1To3YrDkk: 265000,
    monthlyOwnerTaxDkk: 77,
    warrantyYears: 4,
    batteryWarrantyYears: 8,
    euroNcapStars: 5,
    wltpRangeKm: 600,
    realWorldRangeKm: 475,
    batteryNetKwh: 75,
    dcChargeKw: 250,
    dc10to80Min: 27,
    acChargeKw: 11,
    powerHp: 299,
    zeroToHundredSec: 5.9,
    drivetrain: 'rwd',
    seats: 5,
    trunkLiters: 854,
    trunkMaxLiters: 2158,
    frunkLiters: 117,
    isofixCount: 2,
    towWeightKg: 1600,
    roofLoadKg: 75,
    lengthMm: 4790,
    features: {
      automaticTransmission: { status: 'standard' },
      panoramicFixedGlass: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable', noteDa: 'Kun fast glastag' },
      towbarFactory: { status: 'optional', optionPriceDkk: 10500, noteDa: 'Aftageligt anhængertræk' },
    },
    highlightsDa: ['Lang rækkevidde', 'Stort bagagerum'],
    imageAccentColor: '#334155',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2025-05-01',
    priceNoteDa: 'Vejl. dansk nypris 2025.',
  };

  it('catches fixed-glass Tesla Model Y mislabeled with openable sunroof', () => {
    const broken: CarTrim = {
      ...sampleValidEv,
      features: {
        ...sampleValidEv.features,
        sunroofOpenable: { status: 'standard' },
      },
    };
    const res = validateCatalog([broken], { evCars: [broken], iceHybridCars: [] });
    expect(res.errors.some((e) => e.code === 'SUNROOF_FIXED_GLASS_VIOLATION')).toBe(true);
  });

  it('catches EV with realWorldRangeKm >= wltpRangeKm and fuelConsumptionKmL set', () => {
    const broken: CarTrim = {
      ...sampleValidEv,
      realWorldRangeKm: 610,
      fuelConsumptionKmL: 18,
    };
    const res = validateCatalog([broken], { evCars: [broken], iceHybridCars: [] });
    expect(res.errors.some((e) => e.code === 'EV_REAL_WORLD_GE_WLTP')).toBe(true);
    expect(res.errors.some((e) => e.code === 'EV_HAS_FUEL_CONSUMPTION')).toBe(true);
  });

  it('catches unrealistic depreciation and out-of-range optional feature pricing', () => {
    const broken: CarTrim = {
      ...sampleValidEv,
      priceUsed1To3YrDkk: 335000, // only 4.3% depreciation
      features: {
        ...sampleValidEv.features,
        towbarFactory: { status: 'optional', optionPriceDkk: 500 },
      },
    };
    const res = validateCatalog([broken], { evCars: [broken], iceHybridCars: [] });
    expect(res.errors.some((e) => e.code === 'DEPRECIATION_OUT_OF_RANGE')).toBe(true);
    expect(res.errors.some((e) => e.code === 'OPTION_PRICE_OUT_OF_RANGE')).toBe(true);
  });

  it('catches missing towbarFactory on towable cars, 3rd-row trunkLiters on 7-seaters, and unbundled sunroof+glass options', () => {
    const broken: CarTrim = {
      ...sampleValidEv,
      brand: 'Kia',
      model: 'EV9',
      seats: 7,
      trunkLiters: 333,
      towWeightKg: 1500,
      features: {
        automaticTransmission: { status: 'standard' },
        sunroofOpenable: { status: 'optional', optionPriceDkk: 14999, noteDa: 'Soltag' },
        panoramicFixedGlass: { status: 'optional', optionPriceDkk: 14999, noteDa: 'Via soltag' },
      },
    };
    const res = validateCatalog([broken], { evCars: [broken], iceHybridCars: [] });
    expect(res.errors.some((e) => e.code === 'TOWBAR_MISSING_FOR_TOWABLE_CAR')).toBe(true);
    expect(res.errors.some((e) => e.code === 'SEVEN_SEATER_TRUNK_BEHIND_2ND_ROW')).toBe(true);
    expect(res.errors.some((e) => e.code === 'SUNROOF_GLASS_MISSING_BUNDLE')).toBe(true);
  });

  it('accepts upcoming model-year trims (e.g. 2027 MY) without hardcoded 2026 rollover failure while rejecting out-of-range years', () => {
    const my2027: CarTrim = { ...sampleValidEv, id: 'tesla-model-y-lr-rwd-2027', year: 2027 };
    const okRes = validateCatalog([my2027], { evCars: [my2027], iceHybridCars: [] });
    expect(okRes.errors.some((e) => e.code === 'INVALID_YEAR')).toBe(false);

    const bogusYear: CarTrim = { ...sampleValidEv, year: 2099 };
    const badRes = validateCatalog([bogusYear], { evCars: [bogusYear], iceHybridCars: [] });
    expect(badRes.errors.some((e) => e.code === 'INVALID_YEAR')).toBe(true);
  });
});
