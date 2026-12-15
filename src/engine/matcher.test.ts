import { describe, expect, it } from 'vitest';
import type { CarTrim } from '../types/car';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState } from '../types/criteria';
import {
  evaluateCar,
  getOptionPricingBreakdown,
  matchCars,
  matchCarsDetailed,
  resolveMarketPrice,
  searchCriteria,
} from './index';

function makeCar(overrides: Partial<CarTrim> = {}): CarTrim {
  return {
    id: 'test-car-1',
    brand: 'Skoda',
    model: 'Elroq',
    trim: '85',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 349900,
    priceUsed1To3YrDkk: null,
    monthlyOwnerTaxDkk: 70,
    warrantyYears: 5,
    batteryWarrantyYears: 8,
    euroNcapStars: 5,
    wltpRangeKm: 560,
    realWorldRangeKm: 450,
    batteryNetKwh: 77,
    dcChargeKw: 175,
    dc10to80Min: 28,
    acChargeKw: 11,
    powerHp: 286,
    zeroToHundredSec: 6.6,
    drivetrain: 'rwd',
    seats: 5,
    trunkLiters: 470,
    trunkMaxLiters: 1580,
    frunkLiters: 0,
    isofixCount: 3,
    towWeightKg: 1000,
    roofLoadKg: 75,
    lengthMm: 4488,
    features: {
      heatPump: { status: 'standard' },
      heatedSeatsFront: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'optional', optionPriceDkk: 12000, noteDa: 'Plus-pakke' },
      sunroofOpenable: { status: 'optional', optionPriceDkk: 15000, noteDa: 'Soltagspakke' },
      panoramicFixedGlass: { status: 'unavailable' },
      adaptiveCruiseControl: { status: 'standard' },
      rearCamera: { status: 'standard' },
      automaticTransmission: { status: 'standard' },
    },
    highlightsDa: ['Lang rækkevidde', '5 års dansk garanti'],
    imageAccentColor: '#3D5A6C',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-01-15',
    priceNoteDa: 'Vejl. dansk nypris inkl. lev.',
    ...overrides,
  };
}

function makeState(overrides: Partial<SearchState> = {}): SearchState {
  return {
    ...DEFAULT_SEARCH_STATE,
    ...overrides,
  };
}

describe('resolveMarketPrice & marketMode', () => {
  const newOnly = makeCar({ id: 'new-only', priceNewDkk: 349900, priceUsed1To3YrDkk: null });
  const usedOnly = makeCar({ id: 'used-only', priceNewDkk: null, priceUsed1To3YrDkk: 215000 });
  const bothCar = makeCar({ id: 'both-car', priceNewDkk: 399900, priceUsed1To3YrDkk: 289000 });

  it('filters strictly in new mode', () => {
    expect(resolveMarketPrice(newOnly, 'new')).toEqual({ basePriceDkk: 349900, priceBasis: 'new' });
    expect(resolveMarketPrice(usedOnly, 'new')).toBeNull();
    expect(resolveMarketPrice(bothCar, 'new')).toEqual({ basePriceDkk: 399900, priceBasis: 'new' });
  });

  it('filters strictly in used mode', () => {
    expect(resolveMarketPrice(newOnly, 'used')).toBeNull();
    expect(resolveMarketPrice(usedOnly, 'used')).toEqual({ basePriceDkk: 215000, priceBasis: 'used' });
    expect(resolveMarketPrice(bothCar, 'used')).toEqual({ basePriceDkk: 289000, priceBasis: 'used' });
  });

  it('picks lowest available price and tags priceBasis in both mode', () => {
    expect(resolveMarketPrice(newOnly, 'both')).toEqual({ basePriceDkk: 349900, priceBasis: 'new' });
    expect(resolveMarketPrice(usedOnly, 'both')).toEqual({ basePriceDkk: 215000, priceBasis: 'used' });
    expect(resolveMarketPrice(bothCar, 'both')).toEqual({ basePriceDkk: 289000, priceBasis: 'used' });
  });
});

describe('sunroofOpenable vs panoramicFixedGlass distinction', () => {
  const teslaLike = makeCar({
    id: 'tesla-model-y',
    brand: 'Tesla',
    model: 'Model Y',
    trim: 'RWD',
    features: {
      panoramicFixedGlass: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable', noteDa: 'Kun fast glastag' },
    },
  });

  const solidRoof = makeCar({
    id: 'solid-roof',
    features: {
      panoramicFixedGlass: { status: 'unavailable' },
      sunroofOpenable: { status: 'unavailable' },
    },
  });

  const openableSunroof = makeCar({
    id: 'openable-car',
    features: {
      sunroofOpenable: { status: 'standard' },
      panoramicFixedGlass: { status: 'unavailable' },
    },
  });

  it('reports near_miss with clear Danish explanation when car only has fixed panoramic glass', () => {
    const state = makeState({
      marketMode: 'new',
      criteria: [{ criterionId: 'sunroofOpenable', value: true, mustHave: false }],
    });

    const result = evaluateCar(teslaLike, state)!;
    expect(result.fulfilledCount).toBe(0);
    expect(result.nearMissCount).toBe(1);
    expect(result.criterionResults[0]).toMatchObject({
      criterionId: 'sunroofOpenable',
      status: 'near_miss',
      detailDa: 'Har fast panoramaglastag (kan ikke åbnes)',
    });

    const solidRes = evaluateCar(solidRoof, state)!;
    expect(solidRes.nearMissCount).toBe(0);
    expect(solidRes.criterionResults[0]?.status).toBe('missed');
  });

  it('blocks fixed-glass cars when sunroofOpenable is marked mustHave', () => {
    const state = makeState({
      marketMode: 'new',
      criteria: [{ criterionId: 'sunroofOpenable', value: true, mustHave: true }],
    });

    const results = matchCars([teslaLike, openableSunroof], state);
    expect(results.map((r) => r.car.id)).toEqual(['openable-car']);
  });

  it('satisfies panoramicFixedGlass when car has standard openable sunroof', () => {
    const state = makeState({
      marketMode: 'new',
      criteria: [{ criterionId: 'panoramicFixedGlass', value: true, mustHave: false }],
    });

    const res = evaluateCar(openableSunroof, state)!;
    expect(res.fulfilledCount).toBe(1);
    expect(res.criterionResults[0]).toMatchObject({
      status: 'met',
      detailDa: 'Standard (åbneligt soltag)',
    });
  });

  it('picks cheaper optional glass roof when panoramicFixedGlass is desired', () => {
    const car = makeCar({
      features: {
        panoramicFixedGlass: { status: 'optional', optionPriceDkk: 12000 },
        sunroofOpenable: { status: 'optional', optionPriceDkk: 22000 },
      },
    });
    const res = evaluateCar(
      car,
      makeState({
        marketMode: 'new',
        criteria: [{ criterionId: 'panoramicFixedGlass', value: true, mustHave: false }],
      }),
    )!;
    expect(res.criterionResults[0]?.status).toBe('met_via_option');
    expect(res.effectivePriceDkk).toBe(349900 + 12000);
  });
});

describe('option package pricing, bundle deduplication & budget evaluation order', () => {
  it('adds optional package price to effectivePriceDkk and evaluates maxPriceDkk AFTER options', () => {
    const car = makeCar({
      priceNewDkk: 340000,
      features: {
        sunroofOpenable: { status: 'optional', optionPriceDkk: 25000, noteDa: 'Soltagspakke' },
      },
    });

    // Put maxPriceDkk FIRST in criteria array to prove evaluation order is independent of array order
    const state = makeState({
      marketMode: 'new',
      criteria: [
        { criterionId: 'maxPriceDkk', value: 350000, mustHave: false },
        { criterionId: 'sunroofOpenable', value: true, mustHave: false },
      ],
    });

    const res = evaluateCar(car, state)!;
    expect(res.basePriceDkk).toBe(340000);
    expect(res.effectivePriceDkk).toBe(365000);
    expect(res.addedOptions).toHaveLength(1);
    expect(res.addedOptions[0]).toMatchObject({
      criterionId: 'sunroofOpenable',
      priceDkk: 25000,
    });
    expect(getOptionPricingBreakdown(res)).toEqual({
      hasRequiredOptions: true,
      basePriceDkk: 340000,
      addedOptionsTotalDkk: 25000,
      effectivePriceDkk: 365000,
      addedOptions: res.addedOptions,
    });

    // Preserve original criterion order: index 0 is maxPriceDkk, index 1 is sunroofOpenable
    expect(res.criterionResults[0]?.criterionId).toBe('maxPriceDkk');
    // 365.000 is within 6% tolerance of 350.000 (350.000 * 1.06 = 371.000) -> near_miss!
    expect(res.criterionResults[0]?.status).toBe('near_miss');
    expect(res.criterionResults[0]?.detailDa).toBe('365.000 kr. (+15.000 kr. over budget)');

    expect(res.criterionResults[1]?.criterionId).toBe('sunroofOpenable');
    expect(res.criterionResults[1]?.status).toBe('met_via_option');
    expect(res.fulfilledCount).toBe(1);
  });

  it('deduplicates shared option packages with the same noteDa so bundles are not double-charged', () => {
    const car = makeCar({
      priceNewDkk: 300000,
      features: {
        heatedSeatsFront: { status: 'optional', optionPriceDkk: 9500, noteDa: 'Vinterpakke' },
        heatedSteeringWheel: { status: 'optional', optionPriceDkk: 9500, noteDa: 'Vinterpakke' },
      },
    });

    const state = makeState({
      marketMode: 'new',
      criteria: [
        { criterionId: 'heatedSeatsFront', value: true, mustHave: false },
        { criterionId: 'heatedSteeringWheel', value: true, mustHave: false },
      ],
    });

    const res = evaluateCar(car, state)!;
    expect(res.effectivePriceDkk).toBe(309500);
    expect(res.fulfilledCount).toBe(2);
    expect(res.addedOptions[0]?.priceDkk).toBe(9500);
    expect(res.addedOptions[1]?.priceDkk).toBe(0);
    expect(res.addedOptions[1]?.noteDa).toContain('inkl. i valgt pakke');
  });
});

describe('numeric criteria, near_miss tolerances & enumMulti', () => {
  it('detects wltpRangeKm near_miss within 8% tolerance with Danish detail string', () => {
    const car = makeCar({ wltpRangeKm: 475 });
    const state = makeState({
      marketMode: 'new',
      criteria: [{ criterionId: 'wltpRangeKm', value: 500, mustHave: false }],
    });

    const res = evaluateCar(car, state)!;
    expect(res.criterionResults[0]).toMatchObject({
      status: 'near_miss',
      detailDa: '475 km WLTP (25 km under dit krav)',
    });
  });

  it('marks wltpRangeKm missed when outside tolerance or undefined on petrol car', () => {
    const shortRange = makeCar({ wltpRangeKm: 410 });
    const petrolCar = makeCar({
      fuelType: 'benzin',
      wltpRangeKm: undefined,
      fuelConsumptionKmL: 18.5,
    });
    const state = makeState({
      marketMode: 'new',
      criteria: [{ criterionId: 'wltpRangeKm', value: 500, mustHave: false }],
    });

    expect(evaluateCar(shortRange, state)!.criterionResults[0]?.status).toBe('missed');
    expect(evaluateCar(petrolCar, state)!.criterionResults[0]).toMatchObject({
      status: 'missed',
      detailDa: 'Ikke relevant / ej oplyst',
    });
  });

  it('handles maxNumber (dc10to80Min) near_miss and strict zero-tolerance criteria (seats)', () => {
    const car = makeCar({ dc10to80Min: 32, seats: 5, towWeightKg: 0 });
    const state = makeState({
      marketMode: 'new',
      criteria: [
        { criterionId: 'dc10to80Min', value: 30, mustHave: false },
        { criterionId: 'seats', value: 7, mustHave: false },
        { criterionId: 'towWeightKg', value: 1200, mustHave: false },
      ],
    });

    const res = evaluateCar(car, state)!;
    expect(res.criterionResults[0]).toMatchObject({
      status: 'near_miss',
      detailDa: '32 min. (+2 min. over dit krav)',
    });
    expect(res.criterionResults[1]).toMatchObject({
      status: 'missed',
      detailDa: '5 sæder (krav: min. 7)',
    });
    expect(res.criterionResults[2]).toMatchObject({
      status: 'missed',
      detailDa: 'Ikke godkendt til anhængertræk (0 kg)',
    });
  });

  it('evaluates enumMulti for fuelType, bodyType, drivetrain', () => {
    const car = makeCar({ fuelType: 'el', bodyType: 'suv', drivetrain: 'rwd' });
    const state = makeState({
      marketMode: 'new',
      criteria: [
        { criterionId: 'fuelType', value: ['el', 'phev'], mustHave: true },
        { criterionId: 'bodyType', value: ['stationcar'], mustHave: false },
        { criterionId: 'drivetrain', value: ['rwd', 'awd'], mustHave: false },
      ],
    });

    const res = evaluateCar(car, state)!;
    expect(res.passedMustHaves).toBe(true);
    expect(res.fulfilledCount).toBe(2);
    expect(res.criterionResults[0]?.detailDa).toBe('Elbil');
    expect(res.criterionResults[1]?.status).toBe('missed');
    expect(res.criterionResults[1]?.detailDa).toContain('SUV');
  });
});

describe('mustHave filtering, sorting & matchCarsDetailed', () => {
  const carA = makeCar({
    id: 'car-a',
    priceNewDkk: 390000,
    wltpRangeKm: 600,
    trunkLiters: 520,
    towWeightKg: 1500,
    features: { sunroofOpenable: { status: 'standard' }, heatPump: { status: 'standard' } },
  });
  const carB = makeCar({
    id: 'car-b',
    priceNewDkk: 310000,
    wltpRangeKm: 480,
    trunkLiters: 470,
    towWeightKg: 1000,
    features: {
      panoramicFixedGlass: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable' },
      heatPump: { status: 'standard' },
    },
  });
  const carC = makeCar({
    id: 'car-c',
    priceNewDkk: 280000,
    wltpRangeKm: 420,
    trunkLiters: 380,
    towWeightKg: 0,
    features: { heatPump: { status: 'standard' } },
  });

  it('ranks by fulfilledCount desc, nearMissCount desc, effectivePriceDkk asc', () => {
    const state = makeState({
      marketMode: 'new',
      sortBy: 'best_match',
      criteria: [
        { criterionId: 'heatPump', value: true, mustHave: true },
        { criterionId: 'sunroofOpenable', value: true, mustHave: false },
      ],
    });

    const ranked = matchCars([carC, carB, carA], state);
    // carA: 2/2, carB: 1/2 + 1 near_miss, carC: 1/2 + 0 near_miss
    expect(ranked.map((r) => r.car.id)).toEqual(['car-a', 'car-b', 'car-c']);
  });

  it('supports lowest_price, highest_range, largest_trunk, highest_tow sorts', () => {
    const base = makeState({
      marketMode: 'new',
      criteria: [{ criterionId: 'heatPump', value: true, mustHave: false }],
    });

    expect(matchCars([carA, carB, carC], { ...base, sortBy: 'lowest_price' }).map((r) => r.car.id)).toEqual([
      'car-c',
      'car-b',
      'car-a',
    ]);
    expect(matchCars([carA, carB, carC], { ...base, sortBy: 'highest_range' }).map((r) => r.car.id)).toEqual([
      'car-a',
      'car-b',
      'car-c',
    ]);
    expect(matchCars([carA, carB, carC], { ...base, sortBy: 'largest_trunk' }).map((r) => r.car.id)).toEqual([
      'car-a',
      'car-b',
      'car-c',
    ]);
    expect(matchCars([carA, carB, carC], { ...base, sortBy: 'highest_tow' }).map((r) => r.car.id)).toEqual([
      'car-a',
      'car-b',
      'car-c',
    ]);
  });

  it('reports blockingCriteria in matchCarsDetailed when mustHave eliminates cars', () => {
    const state = makeState({
      marketMode: 'new',
      criteria: [
        { criterionId: 'towWeightKg', value: 1800, mustHave: true },
        { criterionId: 'heatPump', value: true, mustHave: true },
      ],
    });

    const out = matchCarsDetailed([carA, carB, carC], state);
    expect(out.matches).toHaveLength(0);
    expect(out.blockedByMustHave).toHaveLength(3);
    expect(out.blockingCriteria[0]).toMatchObject({
      criterionId: 'towWeightKg',
      failedCount: 3,
    });
  });
});

describe('searchCriteria Danish synonym matching', () => {
  it('matches everyday Danish intent queries including æ/ø/å ASCII folding', () => {
    expect(searchCriteria('hundebur')[0]?.criterion.id).toBe('trunkLiters');
    expect(searchCriteria('campingvogn')[0]?.criterion.id).toBe('towWeightKg');
    expect(searchCriteria('soltag')[0]?.criterion.id).toBe('sunroofOpenable');
    expect(searchCriteria('traek').some((m) => m.criterion.id === 'towWeightKg')).toBe(true);
    expect(searchCriteria('vinterpakke').some((m) => m.criterion.id === 'heatPump')).toBe(true);
  });
});
