// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { CarTrim } from '../types/car';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState } from '../types/criteria';
import {
  adjustOptionPriceForMarket,
  computeValueScore,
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
    brand: 'Škoda',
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
    dataVerifiedDate: '2026-12-15',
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

describe('bundleId, includesBundles hierarchy, order-independence & Budget-fælden', () => {
  it('deduplicates shared bundleId regardless of different noteDa strings and charges Math.max order-independently', () => {
    // Repro: Peugeot 308 SW click-order bug + Polestar 4 / Elroq 85 different noteDa
    const car = makeCar({
      priceNewDkk: 319995,
      features: {
        camera360: {
          status: 'optional',
          optionPriceDkk: 14995,
          bundleId: 'advanced-pakke',
          noteDa: 'Indgår i Advanced-pakke',
        },
        headUpDisplay: {
          status: 'optional',
          optionPriceDkk: 14995,
          bundleId: 'advanced-pakke',
          noteDa: 'AR Head-up display i Advanced-pakke',
        },
        heatedSteeringWheel: {
          status: 'optional',
          optionPriceDkk: 5000,
          bundleId: 'gt-trim',
          noteDa: 'Standard på GT',
        },
        matrixLed: {
          status: 'optional',
          optionPriceDkk: 12000,
          bundleId: 'gt-trim',
          noteDa: 'Standard på GT',
        },
      },
    });

    const order1 = evaluateCar(
      car,
      makeState({
        criteria: [
          { criterionId: 'camera360', value: true, mustHave: false },
          { criterionId: 'headUpDisplay', value: true, mustHave: false },
          { criterionId: 'heatedSteeringWheel', value: true, mustHave: false },
          { criterionId: 'matrixLed', value: true, mustHave: false },
        ],
      }),
    )!;

    const order2 = evaluateCar(
      car,
      makeState({
        criteria: [
          { criterionId: 'matrixLed', value: true, mustHave: false },
          { criterionId: 'heatedSteeringWheel', value: true, mustHave: false },
          { criterionId: 'headUpDisplay', value: true, mustHave: false },
          { criterionId: 'camera360', value: true, mustHave: false },
        ],
      }),
    )!;

    // 14.995 (advanced-pakke) + max(5.000, 12.000) (gt-trim) = 26.995 in BOTH click orders!
    expect(order1.effectivePriceDkk).toBe(319995 + 14995 + 12000);
    expect(order2.effectivePriceDkk).toBe(319995 + 14995 + 12000);

    const breakdown = getOptionPricingBreakdown(order1);
    expect(breakdown.paidPackageCount).toBe(2);
    expect(breakdown.packages).toHaveLength(2);
    expect(breakdown.packages.every((p) => p.criteriaIds.length === 2)).toBe(true);
  });

  it('resolves hierarchical includesBundles transitively (BMW Driving Assistant Pro > Plus > basis)', () => {
    const bmw = makeCar({
      id: 'bmw-x1',
      brand: 'BMW',
      model: 'X1',
      priceNewDkk: 500000,
      features: {
        blindSpotMonitor: {
          status: 'optional',
          optionPriceDkk: 14000,
          bundleId: 'driving-assist',
          noteDa: 'Driving Assistant',
        },
        adaptiveCruiseControl: {
          status: 'optional',
          optionPriceDkk: 16500,
          bundleId: 'driving-assist-plus',
          includesBundles: ['driving-assist'],
          noteDa: 'Driving Assistant Plus',
        },
        laneCentering: {
          status: 'optional',
          optionPriceDkk: 24000,
          bundleId: 'driving-assist-pro',
          includesBundles: ['driving-assist-plus'],
          noteDa: 'Driving Assistant Professional',
        },
      },
    });

    const res = evaluateCar(
      bmw,
      makeState({
        criteria: [
          { criterionId: 'blindSpotMonitor', value: true, mustHave: false },
          { criterionId: 'adaptiveCruiseControl', value: true, mustHave: false },
          { criterionId: 'laneCentering', value: true, mustHave: false },
        ],
      }),
    )!;

    expect(res.fulfilledCount).toBe(3);
    // Only Driving Assistant Professional (+24.000) is charged — NOT 54.500!
    expect(res.effectivePriceDkk).toBe(524000);
    const breakdown = getOptionPricingBreakdown(res);
    expect(breakdown.paidPackageCount).toBe(1);
    expect(breakdown.packages[0]?.criteriaIds).toHaveLength(3);
  });

  it('solves Budget-fælden: keeps budget-eligible car when maxPriceDkk is mustHave and omits excess soft options', () => {
    // Repro: Tesla Model Y RWD (339.990) + soft towbar (10.500) vs hard budget 350.000
    const modelY = makeCar({
      id: 'tesla-y',
      priceNewDkk: 339990,
      features: {
        towbarFactory: { status: 'optional', optionPriceDkk: 10500, noteDa: 'Anhængertræk' },
      },
    });

    // Multi-option knapsack repro: 329.990 base + 3 soft options (+14.990, +10.990, +9.990) vs 350.000 hard budget
    // Optimal subset: 10.990 + 9.990 = 20.980 (over by 970!), so best is 1 option: 9.990 (1 soft met, cheapest!)
    // Actually test 2 fitting options vs 1 expensive option: +8.000 + +9.000 = 17.000 (2 criteria!) beats +18.000 (1 criterion)
    const peugeot = makeCar({
      id: 'peugeot-knapsack',
      priceNewDkk: 330000,
      features: {
        sunroofOpenable: { status: 'optional', optionPriceDkk: 18000, noteDa: 'Soltag' },
        camera360: { status: 'optional', optionPriceDkk: 8000, noteDa: '360-pakke' },
        towbarFactory: { status: 'optional', optionPriceDkk: 9000, noteDa: 'Træk' },
      },
    });

    const stateY = makeState({
      criteria: [
        { criterionId: 'maxPriceDkk', value: 350000, mustHave: true },
        { criterionId: 'towbarFactory', value: true, mustHave: false },
      ],
    });
    const resY = evaluateCar(modelY, stateY)!;
    expect(resY.passedMustHaves).toBe(true);
    expect(resY.effectivePriceDkk).toBe(339990);
    expect(resY.fulfilledCount).toBe(1);
    expect(resY.criterionResults[1]?.status).toBe('missed');
    expect(resY.criterionResults[1]?.detailDa).toContain('udeladt for at holde budgettet');

    const stateP = makeState({
      criteria: [
        { criterionId: 'maxPriceDkk', value: 350000, mustHave: true },
        { criterionId: 'sunroofOpenable', value: true, mustHave: false },
        { criterionId: 'camera360', value: true, mustHave: false },
        { criterionId: 'towbarFactory', value: true, mustHave: false },
      ],
    });
    const resP = evaluateCar(peugeot, stateP)!;
    expect(resP.passedMustHaves).toBe(true);
    // Picks camera360 (+8k) + towbar (+9k) = 347.000 (3/4 fulfilled) instead of sunroof (+18k = 2/4)!
    expect(resP.effectivePriceDkk).toBe(347000);
    expect(resP.fulfilledCount).toBe(3);
    expect(resP.criterionResults[1]?.status).toBe('missed'); // sunroof omitted
    expect(resP.criterionResults[2]?.status).toBe('met_via_option');
    expect(resP.criterionResults[3]?.status).toBe('met_via_option');
  });

  it('adds optional package price when maxPriceDkk is soft and evaluates maxPriceDkk AFTER options', () => {
    const car = makeCar({
      priceNewDkk: 340000,
      features: {
        sunroofOpenable: { status: 'optional', optionPriceDkk: 25000, noteDa: 'Soltagspakke' },
      },
    });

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
    expect(res.criterionResults[0]?.status).toBe('near_miss');
    expect(res.criterionResults[0]?.detailDa).toBe('365.000 kr. (+15.000 kr. over budget)');
    expect(res.criterionResults[1]?.status).toBe('met_via_option');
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

describe('best_match price-inversion guard, computeValueScore & sorting', () => {
  it('prevents 200k price inversions while letting near-misses break close (~10k) ties', () => {
    const expensiveNearMiss = makeCar({
      id: 'polestar-4',
      priceNewDkk: 500000,
      features: {
        heatPump: { status: 'standard' },
        panoramicFixedGlass: { status: 'standard' },
        sunroofOpenable: { status: 'unavailable' },
      },
    });
    const affordableCar = makeCar({
      id: 'hyundai-kona',
      priceNewDkk: 297980,
      features: {
        heatPump: { status: 'standard' },
        panoramicFixedGlass: { status: 'unavailable' },
        sunroofOpenable: { status: 'unavailable' },
      },
    });
    const slightlyPricierNearMiss = makeCar({
      id: 'close-near-miss',
      priceNewDkk: 305000, // only +7.020 kr. over Kona, has fixed glass near_miss
      features: {
        heatPump: { status: 'standard' },
        panoramicFixedGlass: { status: 'standard' },
        sunroofOpenable: { status: 'unavailable' },
      },
    });

    const state = makeState({
      marketMode: 'new',
      sortBy: 'best_match',
      criteria: [
        { criterionId: 'heatPump', value: true, mustHave: true },
        { criterionId: 'sunroofOpenable', value: true, mustHave: false },
      ],
    });

    const ranked = matchCars([expensiveNearMiss, affordableCar, slightlyPricierNearMiss], state);
    // close-near-miss (rankPrice 295k) beats Kona (297.98k), and BOTH crush Polestar 4 (490k)!
    expect(ranked.map((r) => r.car.id)).toEqual([
      'close-near-miss',
      'hyundai-kona',
      'polestar-4',
    ]);
  });

  it('penalizes extreme shortfalls in computeValueScore so family SUV beats Aygo X microcar', () => {
    const elroq = makeCar({
      id: 'elroq',
      priceNewDkk: 320000,
      trunkLiters: 470,
      isofixCount: 3,
      seats: 5,
    });
    const aygoX = makeCar({
      id: 'aygo-x',
      priceNewDkk: 179000,
      trunkLiters: 231,
      isofixCount: 2,
      seats: 4,
    });
    const criteria = [
      { criterionId: 'trunkLiters' as const, value: 500, mustHave: false },
      { criterionId: 'isofixCount' as const, value: 3, mustHave: false },
      { criterionId: 'seats' as const, value: 5, mustHave: false },
      { criterionId: 'heatPump' as const, value: true, mustHave: false },
    ];
    const state = makeState({ criteria });
    const scoreElroq = computeValueScore(evaluateCar(elroq, state)!, criteria);
    const scoreAygo = computeValueScore(evaluateCar(aygoX, state)!, criteria);
    expect(scoreElroq).toBeGreaterThan(scoreAygo);
  });

  it('supports sortBy: "best_value" in matchCars and matchCarsDetailed while keeping allEligible sorted by best_match', () => {
    const elroq = makeCar({
      id: 'elroq-value',
      priceNewDkk: 320000,
      trunkLiters: 470,
      isofixCount: 3,
      seats: 5,
    });
    const aygoX = makeCar({
      id: 'aygo-x-value',
      priceNewDkk: 179000,
      trunkLiters: 231,
      isofixCount: 2,
      seats: 4,
    });
    const state = makeState({
      sortBy: 'best_value',
      criteria: [
        { criterionId: 'trunkLiters', value: 500, mustHave: false },
        { criterionId: 'isofixCount', value: 3, mustHave: false },
        { criterionId: 'seats', value: 5, mustHave: false },
        { criterionId: 'heatPump', value: true, mustHave: false },
      ],
    });

    const ranked = matchCars([aygoX, elroq], state);
    expect(ranked.map((r) => r.car.id)).toEqual(['elroq-value', 'aygo-x-value']);

    const detailed = matchCarsDetailed([aygoX, elroq], state);
    expect(detailed.matches.map((r) => r.car.id)).toEqual(['elroq-value', 'aygo-x-value']);
    expect(detailed.allEligible[0]?.car.id).toBe('elroq-value');
  });

  it('reports blockingCriteria in matchCarsDetailed when mustHave eliminates cars', () => {
    const carA = makeCar({ id: 'a', towWeightKg: 1000 });
    const carB = makeCar({ id: 'b', towWeightKg: 1500 });
    const state = makeState({
      criteria: [{ criterionId: 'towWeightKg', value: 1800, mustHave: true }],
    });

    const out = matchCarsDetailed([carA, carB], state);
    expect(out.matches).toHaveLength(0);
    expect(out.blockingCriteria[0]).toMatchObject({
      criterionId: 'towWeightKg',
      failedCount: 2,
    });
  });
});

describe('searchCriteria word-boundary & Danish synonym regression tests', () => {
  it('avoids substring false positives and hits all key Danish buyer phrases accurately', () => {
    // "køling" must hit ventilatedSeats, NOT fuelType via "el" inside "koeling"!
    expect(searchCriteria('køling')[0]?.criterion.id).toBe('ventilatedSeats');

    // "parkering" must NOT hit memorySeats via "par" inside "parkering"!
    const parkIds = searchCriteria('parkering').map((m) => m.criterion.id);
    expect(parkIds).not.toContain('memorySeats');
    expect(parkIds).toContain('parkingSensors');

    // "hurtigladning" must hit dcChargeKw and dc10to80Min, NOT zeroToHundredSec!
    const fastChargeIds = searchCriteria('hurtigladning').map((m) => m.criterion.id);
    expect(fastChargeIds).toContain('dcChargeKw');
    expect(fastChargeIds).toContain('dc10to80Min');
    expect(fastChargeIds).not.toContain('zeroToHundredSec');

    // "3 børn" must hit seats, NOT threeZoneClimate!
    const threeKidsIds = searchCriteria('3 børn').map((m) => m.criterion.id);
    expect(threeKidsIds).toContain('seats');
    expect(threeKidsIds).not.toContain('threeZoneClimate');

    // "opvarmet forrude" must NOT falsely match headUpDisplay!
    const windshieldIds = searchCriteria('opvarmet forrude').map((m) => m.criterion.id);
    expect(windshieldIds).not.toContain('headUpDisplay');

    // New criteria: brand & batteryWarrantyYears
    expect(searchCriteria('skoda')[0]?.criterion.id).toBe('brand');
    expect(searchCriteria('vw')[0]?.criterion.id).toBe('brand');
    expect(searchCriteria('mærke')[0]?.criterion.id).toBe('brand');
    expect(searchCriteria('kinesisk')[0]?.criterion.id).toBe('brand');
    expect(searchCriteria('batterigaranti')[0]?.criterion.id).toBe('batteryWarrantyYears');

    // Classic everyday Danish queries
    expect(searchCriteria('hundebur')[0]?.criterion.id).toBe('trunkLiters');
    expect(searchCriteria('campingvogn')[0]?.criterion.id).toBe('towWeightKg');
    expect(searchCriteria('soltag')[0]?.criterion.id).toBe('sunroofOpenable');
    expect(searchCriteria('traek').some((m) => m.criterion.id === 'towWeightKg')).toBe(true);
  });
});
