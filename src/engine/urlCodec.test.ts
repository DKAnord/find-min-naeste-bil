import { describe, expect, it } from 'vitest';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { SearchState } from '../types/criteria';
import {
  buildShareableUrl,
  decodeSearchState,
  decodeSearchStateFromParams,
  encodeSearchState,
  encodeSearchStateToParams,
} from './index';

describe('urlCodec round-trip & formatting', () => {
  it('returns empty string for default state with no compareIds and no navn', () => {
    expect(encodeSearchState(DEFAULT_SEARCH_STATE, { preserveName: null })).toBe('');
    expect(encodeSearchStateToParams(DEFAULT_SEARCH_STATE, { preserveName: null }).toString()).toBe('');
  });

  it('round-trips all 4 criterion types (incl. UTF-8 brands & batteryWarrantyYears), mustHave locks, marketMode, sortBy, compromise slider, and compareIds', () => {
    const state: SearchState = {
      marketMode: 'both',
      sortBy: 'lowest_price',
      compromiseMinSavingsPct: 15,
      maxCompromiseDrop: 2,
      criteria: [
        { criterionId: 'fuelType', value: ['el', 'phev'], mustHave: true },
        { criterionId: 'brand', value: ['Škoda', 'Citroën'], mustHave: false },
        { criterionId: 'trunkLiters', value: 470, mustHave: true },
        { criterionId: 'wltpRangeKm', value: 450, mustHave: false },
        { criterionId: 'batteryWarrantyYears', value: 8, mustHave: false },
        { criterionId: 'maxPriceDkk', value: 350000, mustHave: false },
        { criterionId: 'heatPump', value: true, mustHave: false },
        { criterionId: 'sunroofOpenable', value: true, mustHave: true },
      ],
    };

    const compareIds = ['skoda-elroq-85-2025', 'kia-ev3-lr-2025'];
    const encoded = encodeSearchState(state, { compareIds, preserveName: 'Ronni' });

    expect(encoded).toContain('navn=Ronni');
    expect(encoded).toContain('m=both');
    expect(encoded).toContain('s=lowest_price');
    expect(encoded).toContain('cp=15');
    expect(encoded).toContain('cd=2');
    expect(encoded).toContain('fuelType!:el|phev');
    expect(encoded).toContain('batteryWarrantyYears:8');
    expect(encoded).toContain('cmp=skoda-elroq-85-2025,kia-ev3-lr-2025');

    // Decode from raw query string
    const decodedFromStr = decodeSearchState(`?${encoded}`);
    expect(decodedFromStr.state).toEqual(state);
    expect(decodedFromStr.compareIds).toEqual(compareIds);
    expect(decodedFromStr.name).toBe('Ronni');
    expect(decodedFromStr.hasQueryState).toBe(true);

    // Decode from URLSearchParams
    const params = encodeSearchStateToParams(state, { compareIds, preserveName: 'Ronni' });
    const decodedFromParams = decodeSearchStateFromParams(params);
    expect(decodedFromParams.state).toEqual(state);
    expect(decodedFromParams.compareIds).toEqual(compareIds);
    expect(decodedFromParams.name).toBe('Ronni');
  });

  it('preserves ?navn=... in buildShareableUrl and handles Capacitor origins gracefully', () => {
    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'used',
      criteria: [{ criterionId: 'heatPump', value: true, mustHave: false }],
    };

    const webUrl = buildShareableUrl(state, {
      baseHref: 'https://biler.example.dk/app?navn=Daniel&old=1',
    });
    expect(webUrl).toBe('https://biler.example.dk/app?navn=Daniel&m=used&c=heatPump');

    const capacitorUrl = buildShareableUrl(state, {
      baseHref: 'capacitor://localhost/?navn=Ronni',
    });
    expect(capacitorUrl).toBe('?navn=Ronni&m=used&c=heatPump');
  });

  it('encodes and decodes sortBy: "best_value" cleanly', () => {
    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      sortBy: 'best_value',
      criteria: [{ criterionId: 'heatPump', value: true, mustHave: false }],
    };

    const encoded = encodeSearchState(state, { preserveName: null });
    expect(encoded).toContain('s=best_value');

    const decoded = decodeSearchState(`?${encoded}`);
    expect(decoded.state.sortBy).toBe('best_value');
  });
});

describe('urlCodec malformed input resilience', () => {
  it('silently ignores unknown criterion IDs, NaN numbers, invalid enums, and bad modes', () => {
    const broken =
      '?m=spaceship&s=invalid_sort&cp=abc&cd=9&c=unknownCrit:123,wltpRangeKm:notanumber,wltpRangeKm:-50,fuelType:rocket|el,heatPump:maybe,sunroofOpenable!:1&cmp=car-1,car-2,car-3,car-4,bad id!';

    const decoded = decodeSearchStateFromParams(broken);
    expect(decoded.state.marketMode).toBe(DEFAULT_SEARCH_STATE.marketMode);
    expect(decoded.state.sortBy).toBe(DEFAULT_SEARCH_STATE.sortBy);
    expect(decoded.state.compromiseMinSavingsPct).toBe(DEFAULT_SEARCH_STATE.compromiseMinSavingsPct);
    expect(decoded.state.maxCompromiseDrop).toBe(DEFAULT_SEARCH_STATE.maxCompromiseDrop);

    expect(decoded.state.criteria).toEqual([
      { criterionId: 'fuelType', value: ['el'], mustHave: false },
      { criterionId: 'sunroofOpenable', value: true, mustHave: true },
    ]);

    expect(decoded.compareIds).toEqual(['car-1', 'car-2', 'car-3']);
  });

  it('keeps the last valid occurrence when duplicate criterion IDs appear', () => {
    const decoded = decodeSearchState('?c=wltpRangeKm:400,wltpRangeKm!:520,wltpRangeKm:bad');
    expect(decoded.state.criteria).toEqual([
      { criterionId: 'wltpRangeKm', value: 520, mustHave: true },
    ]);
  });

  it('never throws on completely empty or garbage query strings', () => {
    const decoded = decodeSearchState('???%%%&&&===');
    expect(decoded.state).toEqual(DEFAULT_SEARCH_STATE);
    expect(decoded.compareIds).toEqual([]);
  });
});
