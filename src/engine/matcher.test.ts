// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  adjustOptionPriceForMarket,
  evaluateCar,
  getOptionPricingBreakdown,
  matchCars,
  resolveMarketPrice,
} from './index';
import { makeCar, makeState } from './matcherTestFixtures';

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

  it('depreciates option prices realistically in used mode and compares effectivePrice in both mode', () => {
    expect(adjustOptionPriceForMarket(15000, 'sunroofOpenable', 'used')).toBe(7500);
    expect(adjustOptionPriceForMarket(10990, 'towbarFactory', 'used')).toBe(8000);
    expect(adjustOptionPriceForMarket(15000, 'sunroofOpenable', 'new')).toBe(15000);

    // Used car with expensive option shouldn't end up priced above new car in 'both' mode
    const konaLike = makeCar({
      id: 'kona-like',
      priceNewDkk: 254995,
      priceUsed1To3YrDkk: 245000,
      features: {
        sunroofOpenable: { status: 'optional', optionPriceDkk: 24000, noteDa: 'Soltag' },
        towbarFactory: { status: 'optional', optionPriceDkk: 12000, noteDa: 'Træk' },
      },
    });
    const state = makeState({
      marketMode: 'used',
      criteria: [
        { criterionId: 'sunroofOpenable', value: true, mustHave: false },
        { criterionId: 'towbarFactory', value: true, mustHave: false },
      ],
    });
    const usedRes = evaluateCar(konaLike, state)!;
    // 245.000 + 50% of 24.000 (12.000) + 75% of 12.000 (9.000) = 266.000
    expect(usedRes.effectivePriceDkk).toBe(245000 + 12000 + 9000);
    const breakdown = getOptionPricingBreakdown(usedRes);
    expect(breakdown.isUsedOptionEstimate).toBe(true);
    expect(breakdown.paidPackageCount).toBe(2);

    // In 'both' mode, if used effective price >= new effective price, prefer new!
    const closeUsed = makeCar({
      id: 'close-used',
      priceNewDkk: 260000,
      priceUsed1To3YrDkk: 259000,
      features: {
        sunroofOpenable: { status: 'standard' }, // standard on new, say same trim
        towbarFactory: { status: 'optional', optionPriceDkk: 10000 },
      },
    });
    const bothRes = evaluateCar(
      closeUsed,
      makeState({
        marketMode: 'both',
        criteria: [{ criterionId: 'towbarFactory', value: true, mustHave: false }],
      }),
    )!;
    // New: 260.000 + 10.000 = 270.000; Used: 259.000 + 7.500 = 266.500 -> picks cheaper effective ('used')
    expect(bothRes.priceBasis).toBe('used');
    expect(bothRes.effectivePriceDkk).toBe(266500);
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

  it('never double-charges sunroofOpenable + panoramicFixedGlass even with different noteDa and no bundleId', () => {
    const car = makeCar({
      priceNewDkk: 350000,
      features: {
        sunroofOpenable: {
          status: 'optional',
          optionPriceDkk: 14990,
          noteDa: 'Oplukkeligt panoramasoltag (tilvalg)',
        },
        panoramicFixedGlass: {
          status: 'optional',
          optionPriceDkk: 14990,
          noteDa: 'Via oplukkeligt panoramasoltag',
        },
      },
    });
    const res = evaluateCar(
      car,
      makeState({
        marketMode: 'new',
        criteria: [
          { criterionId: 'sunroofOpenable', value: true, mustHave: false },
          { criterionId: 'panoramicFixedGlass', value: true, mustHave: false },
        ],
      }),
    )!;
    expect(res.fulfilledCount).toBe(2);
    expect(res.effectivePriceDkk).toBe(350000 + 14990);
    expect(getOptionPricingBreakdown(res).paidPackageCount).toBe(1);
  });
});

describe('brand, batteryWarrantyYears, coupled towbar note & numeric tolerances', () => {
  it('evaluates brand (including Danish diacritics) and batteryWarrantyYears', () => {
    const skodaEv = makeCar({ brand: 'Škoda', batteryWarrantyYears: 8 });
    const petrol = makeCar({
      id: 'petrol',
      brand: 'Toyota',
      fuelType: 'benzin',
      batteryWarrantyYears: undefined,
    });

    const state = makeState({
      criteria: [
        { criterionId: 'brand', value: ['Škoda', 'Volkswagen'], mustHave: false },
        { criterionId: 'batteryWarrantyYears', value: 8, mustHave: false },
      ],
    });

    const resSkoda = evaluateCar(skodaEv, state)!;
    expect(resSkoda.fulfilledCount).toBe(2);
    expect(resSkoda.criterionResults[0]?.detailDa).toBe('Škoda');
    expect(resSkoda.criterionResults[1]?.detailDa).toBe('8 år');

    const resPetrol = evaluateCar(petrol, state)!;
    expect(resPetrol.fulfilledCount).toBe(0);
    expect(resPetrol.criterionResults[1]?.detailDa).toBe('Ikke relevant / ej oplyst');
  });

  it('surfaces coupled towbar option note on towWeightKg when towbarFactory is not selected', () => {
    const carOptTow = makeCar({
      towWeightKg: 1250,
      features: {
        towbarFactory: { status: 'optional', optionPriceDkk: 10990, noteDa: 'Svingbart træk' },
      },
    });
    const resWithoutTowbarCrit = evaluateCar(
      carOptTow,
      makeState({
        criteria: [{ criterionId: 'towWeightKg', value: 1200, mustHave: false }],
      }),
    )!;
    expect(resWithoutTowbarCrit.criterionResults[0]?.status).toBe('met');
    expect(resWithoutTowbarCrit.criterionResults[0]?.detailDa).toContain('krog tilvalg: +10.990 kr.');
  });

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
});
