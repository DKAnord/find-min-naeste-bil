import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeaderHero } from './components/layout/HeaderHero';
import { ALL_CARS } from './data/cars';
import { DEFAULT_SEARCH_STATE } from './data/criteria';
import { evaluateCar, getOptionPricingBreakdown } from './engine';
import {
  buildSameCarOptionDropAlternatives,
  extractOptionBundleGroups,
} from './engine/compromiseDrops';
import { useAppPersistence } from './hooks/useAppPersistence';
import type { CarTrim } from './types/car';
import type { SearchState } from './types/criteria';

function makeNoteLessBundleCar(): CarTrim {
  return {
    id: 'test-noteless-bundle-car',
    brand: 'Volkswagen',
    model: 'ID.4',
    trim: 'Style',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 339995,
    priceUsed1To3YrDkk: null,
    warrantyYears: 5,
    euroNcapStars: 5,
    wltpRangeKm: 550,
    realWorldRangeKm: 440,
    batteryNetKwh: 77,
    dcChargeKw: 175,
    dc10to80Min: 28,
    acChargeKw: 11,
    powerHp: 286,
    zeroToHundredSec: 6.7,
    drivetrain: 'rwd',
    seats: 5,
    trunkLiters: 543,
    isofixCount: 3,
    towWeightKg: 1000,
    features: {
      heatPump: { status: 'standard' },
      // Note-less bundle: both share bundleId 'assist_plus' without any noteDa string
      camera360: {
        status: 'optional',
        optionPriceDkk: 16500,
        bundleId: 'assist_plus',
        includesBundles: ['park_basic'],
      },
      headUpDisplay: {
        status: 'optional',
        optionPriceDkk: 16500,
        bundleId: 'assist_plus',
      },
      // Subsumed child bundle also without noteDa
      parkingSensors: {
        status: 'optional',
        optionPriceDkk: 6500,
        bundleId: 'park_basic',
      },
    },
    highlightsDa: ['Rummelig familie-SUV'],
    imageAccentColor: '#1E3A5F',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-12-15',
    priceNoteDa: 'Vejl. dansk nypris',
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('Note-less bundle pricing & atomic drop grouping (bundleKey)', () => {
  it('keeps note-less co-bundled & subsumed options attached to 1 paid package (never 0-kr rows) and drops them atomically', () => {
    const car = makeNoteLessBundleCar();
    const state: SearchState = {
      ...DEFAULT_SEARCH_STATE,
      marketMode: 'new',
      maxCompromiseDrop: 2,
      criteria: [
        { criterionId: 'camera360', value: true, mustHave: false },
        { criterionId: 'headUpDisplay', value: true, mustHave: false },
      ],
    };

    const match = evaluateCar(car, state);
    expect(match).not.toBeNull();
    expect(match!.addedOptions).toHaveLength(2);
    expect(match!.addedOptions.every((o) => o.bundleKey === 'bundle:assist_plus')).toBe(true);
    expect(match!.effectivePriceDkk).toBe(339995 + 16500);

    const breakdown = getOptionPricingBreakdown(match!);
    expect(breakdown.packages).toHaveLength(1);
    expect(breakdown.paidPackageCount).toBe(1);
    expect(breakdown.packages[0]!.priceDkk).toBe(16500);
    expect(breakdown.packages[0]!.criteriaIds).toEqual(['camera360', 'headUpDisplay']);

    const groups = extractOptionBundleGroups(match!);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.criteriaIds).toEqual(['camera360', 'headUpDisplay']);
    expect(groups[0]!.optionIndices).toEqual([0, 1]);

    // With maxDrop=1, a 2-criterion atomic bundle cannot be half-dropped; with maxDrop=2, both drop together
    expect(buildSameCarOptionDropAlternatives(match!, 1, state.criteria)).toHaveLength(0);
    const alts2 = buildSameCarOptionDropAlternatives(match!, 2, state.criteria);
    expect(alts2).toHaveLength(1);
    expect(alts2[0]!.droppedOptionIds).toEqual(['camera360', 'headUpDisplay']);
    expect(alts2[0]!.match.addedOptions).toHaveLength(0);
    expect(alts2[0]!.match.effectivePriceDkk).toBe(339995);

    // Also verify transitive subsumed child without noteDa attaches to parent bundleKey
    const subsumedState: SearchState = {
      ...state,
      criteria: [
        { criterionId: 'camera360', value: true, mustHave: false },
        { criterionId: 'parkingSensors', value: true, mustHave: false },
      ],
    };
    const subsumedMatch = evaluateCar(car, subsumedState)!;
    const subsumedBreakdown = getOptionPricingBreakdown(subsumedMatch);
    expect(subsumedBreakdown.packages).toHaveLength(1);
    expect(subsumedBreakdown.packages[0]!.criteriaIds).toEqual(['camera360', 'parkingSensors']);
  });
});

describe('HeaderHero handleShare clipboard check & navigator.share fallback', () => {
  const baseProps = {
    marketMode: 'new' as const,
    onMarketModeChange: vi.fn(),
    totalCatalogCount: 80,
    matchedCount: 12,
    activeCriteriaCount: 3,
    favoritesCount: 0,
    showFavoritesOnly: false,
    onToggleFavoritesOnly: vi.fn(),
    compareCount: 0,
    onOpenCompare: vi.fn(),
    getShareUrl: () => 'https://example.dk/?m=new&c=heatPump',
    title: 'Find min næste bil',
  };

  it('shows copied toast when clipboard.writeText resolves', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<HeaderHero {...baseProps} />);
    fireEvent.click(screen.getAllByRole('button', { name: /Del søgning/i })[0]!);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('https://example.dk/?m=new&c=heatPump');
      expect(screen.getAllByText(/Link kopieret!/i).length).toBeGreaterThan(0);
    });
  });

  it('falls back to navigator.share and suppresses false copied toast when clipboard fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard blocked'));
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn().mockReturnValue(false),
    });

    render(<HeaderHero {...baseProps} />);
    fireEvent.click(screen.getAllByRole('button', { name: /Del søgning/i })[0]!);

    await waitFor(() => {
      expect(share).toHaveBeenCalledWith({
        title: 'Find min næste bil',
        url: 'https://example.dk/?m=new&c=heatPump',
      });
    });
    expect(screen.queryByText(/Link kopieret!/i)).toBeNull();
  });
});

describe('useAppPersistence window popstate URL re-decoding', () => {
  it('re-decodes searchState and valid compareIds on browser popstate events', () => {
    const validCarId = ALL_CARS[0]!.id;
    const onPopState = vi.fn();

    renderHook(() =>
      useAppPersistence(
        'Find min næste bil',
        { ...DEFAULT_SEARCH_STATE, criteria: [] },
        [],
        new Set(),
        { onPopState },
      ),
    );

    act(() => {
      window.history.pushState(
        null,
        '',
        `/?m=used&c=fuelType!:el,heatPump&cmp=${encodeURIComponent(validCarId)},nonexistent-car`,
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(onPopState).toHaveBeenCalledTimes(1);
    const decoded = onPopState.mock.calls[0]![0]!;
    expect(decoded.searchState.marketMode).toBe('used');
    expect(decoded.searchState.criteria).toEqual([
      { criterionId: 'fuelType', value: ['el'], mustHave: true },
      { criterionId: 'heatPump', value: true, mustHave: false },
    ]);
    expect(decoded.compareIds).toEqual([validCarId]);
  });
});
