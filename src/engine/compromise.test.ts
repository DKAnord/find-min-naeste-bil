// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { CarTrim } from '../types/car';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState, SelectedCriterion } from '../types/criteria';
import {
  findCompromiseForMatch,
  findOptionSavingsTip,
  findTopCompromises,
  formatCriterionDropLabelDa,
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
    dataVerifiedDate: '2026-12-15',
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

describe('Same-car optional package drop, maxPriceDkk re-evaluation & option savings tip', () => {
  it('re-evaluates maxPriceDkk honestly when dropping an option brings the car under budget (#47 P0-3)', () => {
    // Exact Suzuki Swift repro from Audit #6
    const swift = makeEv({
      id: 'suzuki-swift',
      brand: 'Suzuki',
      model: 'Swift',
      trim: 'Advance',
      priceNewDkk: 184990,
      features: {
        automaticTransmission: {
          status: 'optional',
          optionPriceDkk: 25000,
          noteDa: 'CVT-automatgear',
        },
        heatedSeatsFront: { status: 'standard' },
        rearCamera: { status: 'standard' },
      },
    });

    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      criteria: [
        { criterionId: 'maxPriceDkk', value: 195000, mustHave: false },
        { criterionId: 'automaticTransmission', value: true, mustHave: false },
        { criterionId: 'heatedSeatsFront', value: true, mustHave: false },
        { criterionId: 'rearCamera', value: true, mustHave: false },
      ],
      compromiseMinSavingsPct: 10,
      maxCompromiseDrop: 1,
    };

    const matches = matchCars([swift], state);
    expect(matches[0]?.effectivePriceDkk).toBe(209990);
    expect(matches[0]?.criterionResults[0]?.status).toBe('missed'); // over 195k budget

    const compromises = findTopCompromises(matches, state);
    expect(compromises).toHaveLength(1);
    const alt = compromises[0]!.alternativeMatch;
    expect(alt.effectivePriceDkk).toBe(184990);
    // maxPriceDkk MUST now be re-evaluated to 'met' (184.990 kr.) — NOT stale '+14.990 kr. over budget'!
    expect(alt.criterionResults[0]).toMatchObject({
      criterionId: 'maxPriceDkk',
      status: 'met',
      detailDa: '184.990 kr.',
    });
    expect(alt.fulfilledCount).toBe(3);
    expect(compromises[0]?.explanationDa).toContain('inden for dit budget');
  });

  it('discovers dropping an optional package on the SAME car and exposes findOptionSavingsTip', () => {
    const carWithExpensiveOption = makeEv({
      id: 'vw-id4-pro',
      brand: 'Volkswagen',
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
    const compromises = findTopCompromises(matches, state);
    expect(compromises).toHaveLength(1);
    expect(compromises[0]?.alternativeMatch.car.id).toBe('vw-id4-pro');
    expect(compromises[0]?.alternativeMatch.fulfilledCount).toBe(7);
    expect(compromises[0]?.savingsDkk).toBe(40000);
    expect(compromises[0]?.explanationDa).toContain('Fravælg tilvalget');

    // Also test findOptionSavingsTip on a realistic 14.995 kr. option (< 10% of 350k car)
    const carWith15kOption = makeEv({
      id: 'skoda-elroq-opt',
      priceNewDkk: 335000,
      features: {
        heatPump: { status: 'standard' },
        heatedSteeringWheel: { status: 'standard' },
        powerTailgate: { status: 'standard' },
        sunroofOpenable: { status: 'optional', optionPriceDkk: 14995, noteDa: 'Soltagspakke' },
      },
    });
    const elroqMatch = matchCars([carWith15kOption], state)[0]!;
    const tip = findOptionSavingsTip(elroqMatch, { criteria: state.criteria });
    expect(tip?.savingsDkk).toBe(14995);
    expect(tip?.criteriaDropped).toEqual(['sunroofOpenable']);
  });

  it('preserves acronyms cleanly in formatCriterionDropLabelDa', () => {
    expect(formatCriterionDropLabelDa('wltpRangeKm')).toBe('WLTP-rækkevidde');
    expect(formatCriterionDropLabelDa('v2l')).toBe('V2L / 230V');
    expect(formatCriterionDropLabelDa('isofixCount')).toBe('ISOFIX (i alt)');
    expect(formatCriterionDropLabelDa('acChargeKw')).toBe('AC-ladning');
    expect(formatCriterionDropLabelDa('euroNcapStars')).toBe('Euro NCAP');
    expect(formatCriterionDropLabelDa('sunroofOpenable')).toBe('åbent soltag');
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

    const at5 = findTopCompromises(matches, { compromiseMinSavingsPct: 5, maxCompromiseDrop: 1 });
    expect(at5.map((c) => c.alternativeMatch.car.id)).toEqual(['cheaper-15pct', 'cheaper-7pct']);

    const at10 = findTopCompromises(matches, { compromiseMinSavingsPct: 10, maxCompromiseDrop: 1 });
    expect(at10.map((c) => c.alternativeMatch.car.id)).toEqual(['cheaper-15pct']);

    const at20Drop1 = findTopCompromises(matches, { compromiseMinSavingsPct: 20, maxCompromiseDrop: 1 });
    expect(at20Drop1).toEqual([]);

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
