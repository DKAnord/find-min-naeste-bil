// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState } from '../types/criteria';
import { EIGHT_CRITERIA, makeEv } from './compromiseTestFixtures';
import {
  findOptionSavingsTip,
  findTopCompromises,
  formatCriterionDropLabelDa,
  matchCars,
} from './index';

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
