// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState } from '../types/criteria';
import { EIGHT_CRITERIA, makeEv } from './compromiseTestFixtures';
import {
  findCompromiseForMatch,
  findTopCompromises,
  matchCars,
} from './index';

describe('Pareto Compromise Engine — 8-criteria core scenario', () => {
  const topCar7of8 = makeEv({
    id: 'skoda-elroq-85',
    brand: 'Škoda',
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
    towWeightKg: 900,
    features: {
      heatPump: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'standard' },
      sunroofOpenable: { status: 'unavailable' }, // drops ONLY sunroofOpenable -> 6/8
    },
  });

  const worseSameDrop = makeEv({
    id: 'expensive-6of8',
    brand: 'Volkswagen',
    model: 'ID.4',
    trim: 'Pro',
    priceNewDkk: 319000, // dominated by Kia EV3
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
      priceNewDkk: 345000,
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

    const audiMatch = matches.find((m) => m.car.id === 'audi-q4-premium')!;
    const audiTip = findCompromiseForMatch(audiMatch, matches, state);
    expect(audiTip?.alternativeMatch.car.id).toBe('barely-cheaper');
    expect(audiTip?.savingsDkk).toBe(105000);
  });
});

describe('Gap-awareness: rejects absurd numeric compromises (#44 P0-4)', () => {
  it('recommends near-miss Elroq (470 L) instead of tiny Aygo X (231 L) or E-208 (309 L) for a 500 L family requirement', () => {
    const enyaq = makeEv({
      id: 'skoda-enyaq-85',
      brand: 'Škoda',
      model: 'Enyaq',
      trim: '85',
      priceNewDkk: 380000,
      trunkLiters: 585,
      isofixCount: 3,
    });
    const elroqNearMiss = makeEv({
      id: 'skoda-elroq-60',
      brand: 'Škoda',
      model: 'Elroq',
      trim: '60',
      priceNewDkk: 310000, // 18.4% cheaper, 470 L = near_miss (94% of 500 L)
      trunkLiters: 470,
      isofixCount: 3,
    });
    const peugeotE208 = makeEv({
      id: 'peugeot-e208',
      brand: 'Peugeot',
      model: 'E-208',
      trim: 'Allure',
      priceNewDkk: 219990, // 42% cheaper, but only 309 L (61.8% of 500 L -> extreme gap!)
      trunkLiters: 309,
      isofixCount: 3,
    });
    const aygoX = makeEv({
      id: 'toyota-aygo-x',
      brand: 'Toyota',
      model: 'Aygo X',
      trim: 'Active',
      priceNewDkk: 179990, // 52% cheaper, but 231 L (46.2% of 500 L -> absurd!)
      trunkLiters: 231,
      isofixCount: 3,
    });

    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      criteria: [
        { criterionId: 'trunkLiters', value: 500, mustHave: false },
        { criterionId: 'isofixCount', value: 3, mustHave: true },
        { criterionId: 'heatPump', value: true, mustHave: false },
      ],
      compromiseMinSavingsPct: 10,
      maxCompromiseDrop: 1,
    };

    const matches = matchCars([enyaq, elroqNearMiss, peugeotE208, aygoX], state);
    const compromises = findTopCompromises(matches, state);

    expect(compromises.map((c) => c.alternativeMatch.car.id)).toEqual(['skoda-elroq-60']);
  });

  it('rejects 750 kg / 0 kg tow cars for a 1.800 kg caravan requirement while allowing 1.500 kg tow alternative', () => {
    const cx60 = makeEv({
      id: 'mazda-cx60',
      priceNewDkk: 460000,
      towWeightKg: 2500,
    });
    const sensibleTow = makeEv({
      id: 'ev-1500kg',
      priceNewDkk: 390000, // 15.2% cheaper, 1500/1800 = 83% -> sensible!
      towWeightKg: 1500,
    });
    const tinyTow = makeEv({
      id: 'kona-750kg',
      priceNewDkk: 260000, // 750/1800 = 41.7% -> extreme gap!
      towWeightKg: 750,
    });

    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      criteria: [
        { criterionId: 'towWeightKg', value: 1800, mustHave: false },
        { criterionId: 'heatPump', value: true, mustHave: false },
        { criterionId: 'powerTailgate', value: true, mustHave: false },
      ],
      compromiseMinSavingsPct: 10,
      maxCompromiseDrop: 1,
    };

    const matches = matchCars([cx60, sensibleTow, tinyTow], state);
    const compromises = findTopCompromises(matches, state);
    expect(compromises.map((c) => c.alternativeMatch.car.id)).toEqual(['ev-1500kg']);
  });
});
