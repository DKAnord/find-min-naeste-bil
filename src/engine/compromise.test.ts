import { describe, expect, it } from 'vitest';
import type { CarTrim } from '../types/car';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState, SelectedCriterion } from '../types/criteria';
import {
  findCompromiseForMatch,
  findTopCompromises,
  matchCars,
} from './index';

function makeEv(overrides: Partial<CarTrim> & { id: string }): CarTrim {
  return {
    brand: 'TestBrand',
    model: 'Model',
    trim: 'Standard',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 350000,
    priceUsed1To3YrDkk: null,
    warrantyYears: 5,
    euroNcapStars: 5,
    wltpRangeKm: 520,
    realWorldRangeKm: 420,
    batteryNetKwh: 75,
    dcChargeKw: 170,
    dc10to80Min: 28,
    acChargeKw: 11,
    powerHp: 204,
    zeroToHundredSec: 7.5,
    drivetrain: 'rwd',
    seats: 5,
    trunkLiters: 490,
    isofixCount: 3,
    towWeightKg: 1200,
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'standard' },
      automaticTransmission: { status: 'standard' },
    },
    highlightsDa: ['Test highlight'],
    imageAccentColor: '#3D5A6C',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-01-15',
    priceNoteDa: 'Vejl. dansk nypris',
    ...overrides,
  };
}

const EIGHT_CRITERIA: SelectedCriterion[] = [
  { criterionId: 'fuelType', value: ['el'], mustHave: true },
  { criterionId: 'trunkLiters', value: 470, mustHave: true },
  { criterionId: 'wltpRangeKm', value: 450, mustHave: false },
  { criterionId: 'heatPump', value: true, mustHave: false },
  { criterionId: 'towWeightKg', value: 1000, mustHave: false },
  { criterionId: 'heatedSteeringWheel', value: true, mustHave: false },
  { criterionId: 'powerTailgate', value: true, mustHave: false },
  { criterionId: 'sunroofOpenable', value: true, mustHave: false },
];

describe('Pareto Compromise Engine — 8-criteria core scenario', () => {
  const topCar7of8 = makeEv({
    id: 'skoda-elroq-85',
    brand: 'Skoda',
    model: 'Elroq',
    trim: '85 Sportline',
    priceNewDkk: 355000,
    towWeightKg: 900, // misses towWeightKg -> 7/8
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'standard' },
    },
  });

  const compromiseCar6of8 = makeEv({
    id: 'kia-ev3-lr',
    brand: 'Kia',
    model: 'EV3',
    trim: 'Long Range',
    priceNewDkk: 314900, // 40.100 kr. cheaper = 11.3% cheaper!
    towWeightKg: 900, // also misses towWeightKg
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable' }, // drops ONLY sunroofOpenable -> 6/8
    },
  });

  const worseSameDrop = makeEv({
    id: 'expensive-6of8',
    brand: 'VW',
    model: 'ID.4',
    trim: 'Pro',
    priceNewDkk: 319000, // dominated by Kia EV3 (same 6/8, same drop, higher price)
    towWeightKg: 900,
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable' },
    },
  });

  const differentDrop6of8 = makeEv({
    id: 'byd-atto-3',
    brand: 'BYD',
    model: 'Atto 3',
    trim: 'Design',
    priceNewDkk: 299900, // 15.5% cheaper!
    towWeightKg: 750,
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'unavailable' }, // drops heatedSteeringWheel instead
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'standard' },
    },
  });

  const state: SearchState = {
    ...DEFAULT_SEARCH_STATE,
    marketMode: 'new',
    criteria: EIGHT_CRITERIA,
    compromiseMinSavingsPct: 10,
    maxCompromiseDrop: 1,
  };

  it('finds 6/8 cars >= 10% cheaper than 7/8 benchmark, prunes dominated cars, and keeps distinct trade-offs', () => {
    const matches = matchCars(
      [topCar7of8, compromiseCar6of8, worseSameDrop, differentDrop6of8],
      state,
    );
    expect(matches[0]?.car.id).toBe('skoda-elroq-85');
    expect(matches[0]?.fulfilledCount).toBe(7);

    const compromises = findTopCompromises(matches, state);
    // Should include BYD Atto 3 (15.5%, drops ratvarme) and Kia EV3 (11.3%, drops åbent soltag),
    // and prune VW ID.4 (dominated by Kia EV3 for the exact same drop).
    expect(compromises.map((c) => c.alternativeMatch.car.id)).toEqual([
      'byd-atto-3',
      'kia-ev3-lr',
    ]);

    const kiaSuggestion = compromises.find((c) => c.alternativeMatch.car.id === 'kia-ev3-lr')!;
    expect(kiaSuggestion.criteriaDropped).toEqual(['sunroofOpenable']);
    expect(kiaSuggestion.savingsDkk).toBe(40100);
    expect(kiaSuggestion.savingsPct).toBeCloseTo(11.3, 1);
    expect(kiaSuggestion.explanationDa).toContain('6 af 8');
    expect(kiaSuggestion.explanationDa).toContain('åbent soltag');
    expect(kiaSuggestion.explanationDa).toContain('11 %');
    expect(kiaSuggestion.explanationDa).toContain('40.100 kr.');
  });

  it('benchmarks top compromises against the CHEAPEST car at topFulfilled (no fake savings)', () => {
    const pricier7of8 = makeEv({
      id: 'audi-q4-premium',
      brand: 'Audi',
      model: 'Q4 e-tron',
      trim: '45 Ultra',
      priceNewDkk: 450000,
      towWeightKg: 900,
    });
    const fakeSaving6of8 = makeEv({
      id: 'barely-cheaper',
      priceNewDkk: 345000, // only 2.8% cheaper than topCar7of8 (355.000), even though 23% cheaper than Audi
      towWeightKg: 900,
      features: {
        heatPump: { status: 'standard' },
        heatedSteeringWheel: { status: 'standard' },
        powerTailgate: { status: 'standard' },
        sunroofOpenable: { status: 'unavailable' },
      },
    });

    const matches = matchCars([pricier7of8, topCar7of8, fakeSaving6of8], state);
    expect(findTopCompromises(matches, state)).toEqual([]);

    // Relative to the pricier Audi specifically, findCompromiseForMatch DOES find it!
    const audiMatch = matches.find((m) => m.car.id === 'audi-q4-premium')!;
    const audiTip = findCompromiseForMatch(audiMatch, matches, state);
    expect(audiTip?.alternativeMatch.car.id).toBe('barely-cheaper');
    expect(audiTip?.savingsDkk).toBe(105000);
  });
});

describe('Same-car optional package drop bonus', () => {
  it('discovers dropping an optional package on the SAME car when it saves >= minSavingsPct', () => {
    const carWithExpensiveOption = makeEv({
      id: 'vw-id4-pro',
      brand: 'VW',
      model: 'ID.4',
      trim: 'Pro',
      priceNewDkk: 340000,
      features: {
        heatPump: { status: 'standard' },
        heatedSteeringWheel: { status: 'standard' },
        powerTailgate: { status: 'standard' },
        sunroofOpenable: { status: 'optional', optionPriceDkk: 40000, noteDa: 'Designpakke' },
      },
    });

    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      criteria: EIGHT_CRITERIA,
      compromiseMinSavingsPct: 10,
      maxCompromiseDrop: 1,
    };

    const matches = matchCars([carWithExpensiveOption], state);
    expect(matches[0]?.effectivePriceDkk).toBe(380000);
    expect(matches[0]?.fulfilledCount).toBe(8);

    const compromises = findTopCompromises(matches, state);
    expect(compromises).toHaveLength(1);
    expect(compromises[0]?.alternativeMatch.car.id).toBe('vw-id4-pro');
    expect(compromises[0]?.alternativeMatch.fulfilledCount).toBe(7);
    expect(compromises[0]?.alternativeMatch.effectivePriceDkk).toBe(340000);
    expect(compromises[0]?.criteriaDropped).toEqual(['sunroofOpenable']);
    expect(compromises[0]?.savingsDkk).toBe(40000);
    expect(compromises[0]?.explanationDa).toContain('Fravælg tilvalget');
  });

  it('never drops an optional package if that criterion is marked mustHave', () => {
    const car = makeEv({
      id: 'must-have-opt-car',
      priceNewDkk: 340000,
      features: {
        heatPump: { status: 'standard' },
        sunroofOpenable: { status: 'optional', optionPriceDkk: 45000 },
      },
    });

    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      criteria: [
        { criterionId: 'heatPump', value: true, mustHave: false },
        { criterionId: 'sunroofOpenable', value: true, mustHave: true },
      ],
      compromiseMinSavingsPct: 10,
      maxCompromiseDrop: 1,
    };

    const matches = matchCars([car], state);
    expect(findTopCompromises(matches, state)).toEqual([]);
  });
});

describe('Compromise slider thresholds & maxCompromiseDrop edge cases', () => {
  const baseCar = makeEv({
    id: 'base-8of8',
    priceNewDkk: 400000,
  });
  const cheaper7pct = makeEv({
    id: 'cheaper-7pct',
    priceNewDkk: 372000, // 7% cheaper, drops 1
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable' },
    },
  });
  const cheaper15pct = makeEv({
    id: 'cheaper-15pct',
    priceNewDkk: 340000, // 15% cheaper, drops 1 (different criterion)
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'unavailable' },
      sunroofOpenable: { status: 'standard' },
    },
  });
  const cheaper25pctDrop2 = makeEv({
    id: 'cheaper-25pct-drop2',
    priceNewDkk: 300000, // 25% cheaper, drops 2
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'unavailable' },
      sunroofOpenable: { status: 'unavailable' },
    },
  });

  const baseState: SearchState = {
    ...DEFAULT_SEARCH_STATE,
    marketMode: 'new',
    criteria: EIGHT_CRITERIA,
  };

  it('respects 5%, 10%, and 20% compromiseMinSavingsPct thresholds', () => {
    const matches = matchCars([baseCar, cheaper7pct, cheaper15pct, cheaper25pctDrop2], baseState);

    // At 5%, maxDrop 1: both 15% and 7% appear (sorted by savingsPct desc)
    const at5 = findTopCompromises(matches, { compromiseMinSavingsPct: 5, maxCompromiseDrop: 1 });
    expect(at5.map((c) => c.alternativeMatch.car.id)).toEqual(['cheaper-15pct', 'cheaper-7pct']);

    // At 10%, maxDrop 1: only 15% appears
    const at10 = findTopCompromises(matches, { compromiseMinSavingsPct: 10, maxCompromiseDrop: 1 });
    expect(at10.map((c) => c.alternativeMatch.car.id)).toEqual(['cheaper-15pct']);

    // At 20%, maxDrop 1: zero compromises!
    const at20Drop1 = findTopCompromises(matches, { compromiseMinSavingsPct: 20, maxCompromiseDrop: 1 });
    expect(at20Drop1).toEqual([]);

    // At 20%, maxDrop 2: the 25% cheaper 2-drop car surfaces!
    const at20Drop2 = findTopCompromises(matches, { compromiseMinSavingsPct: 20, maxCompromiseDrop: 2 });
    expect(at20Drop2.map((c) => c.alternativeMatch.car.id)).toEqual(['cheaper-25pct-drop2']);
    expect(at20Drop2[0]?.criteriaDropped).toHaveLength(2);
    expect(at20Drop2[0]?.explanationDa).toContain(' og ');
  });

  it('gracefully returns empty array when < 2 criteria are selected', () => {
    const oneCritState: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      criteria: [{ criterionId: 'heatPump', value: true, mustHave: false }],
    };
    const matches = matchCars([baseCar, cheaper15pct], oneCritState);
    expect(findTopCompromises(matches, oneCritState)).toEqual([]);
  });
});
