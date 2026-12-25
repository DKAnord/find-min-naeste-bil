// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  computeValueScore,
  evaluateCar,
  getOptionPricingBreakdown,
  matchCars,
  matchCarsDetailed,
  searchCriteria,
} from './index';
import { makeCar, makeState } from './matcherTestFixtures';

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

    // Multi-option knapsack repro: +8.000 + +9.000 = 17.000 (2 criteria!) beats +18.000 (1 criterion)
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
