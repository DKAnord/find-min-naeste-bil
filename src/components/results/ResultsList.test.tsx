import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { DEFAULT_SEARCH_STATE } from '../../data/criteria';
import type { CarTrim } from '../../types/car';
import type { MatchResult, SearchState } from '../../types/criteria';
import { ResultsList } from './ResultsList';

function makeCar(overrides: Partial<CarTrim> & { id: string }): CarTrim {
  return {
    brand: 'Škoda',
    model: 'Elroq',
    trim: '85',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 349900,
    priceUsed1To3YrDkk: null,
    warrantyYears: 5,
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
    isofixCount: 3,
    towWeightKg: 1000,
    features: {
      heatPump: { status: 'standard' },
      automaticTransmission: { status: 'standard' },
    },
    highlightsDa: ['Lang rækkevidde'],
    imageAccentColor: '#2E4F4B',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-12-15',
    priceNoteDa: 'Vejl. dansk nypris',
    ...overrides,
  };
}

function makeMatch(
  car: CarTrim,
  fulfilledCount: number,
  totalCount: number,
  effectivePriceDkk: number,
): MatchResult {
  return {
    car,
    fulfilledCount,
    totalCount,
    basePriceDkk: effectivePriceDkk,
    priceBasis: 'new',
    effectivePriceDkk,
    addedOptions: [],
    criterionResults: [],
    passedMustHaves: true,
    nearMissCount: 0,
  };
}

function renderResultsList(
  matches: MatchResult[],
  sortBy: SearchState['sortBy'],
  onChangeSort = vi.fn(),
) {
  const searchState: SearchState = {
    ...DEFAULT_SEARCH_STATE,
    sortBy,
    criteria: [
      { criterionId: 'fuelType', value: ['el'], mustHave: false },
      { criterionId: 'heatPump', value: true, mustHave: false },
      { criterionId: 'trunkLiters', value: 450, mustHave: false },
      { criterionId: 'wltpRangeKm', value: 400, mustHave: false },
      { criterionId: 'towWeightKg', value: 1000, mustHave: false },
    ],
  };

  return {
    onChangeSort,
    ...render(
      <ResultsList
        matches={matches}
        blockedByMustHave={[]}
        blockingCriteria={[]}
        eligibleCount={matches.length}
        searchState={searchState}
        compromises={[]}
        cardCompromiseMap={new Map()}
        favoriteIds={new Set()}
        compareIds={[]}
        highlightedCarId={null}
        onlyFavorites={false}
        onToggleOnlyFavorites={vi.fn()}
        onChangeSort={onChangeSort}
        onApplyPreset={vi.fn()}
        onRelaxMustHave={vi.fn()}
        onResetCriteria={vi.fn()}
        onOpenDetail={vi.fn()}
        onToggleFavorite={vi.fn()}
        onToggleCompare={vi.fn()}
        onSelectCarFromChart={vi.fn()}
        onInspectCompromise={vi.fn()}
        onComparePair={vi.fn()}
      />,
    ),
  };
}

describe('ResultsList sorting, top-match badge & summary', () => {
  const cheapLowMatch = makeMatch(
    makeCar({ id: 'cheap-2of5', brand: 'Toyota', model: 'Aygo X', trim: 'Play' }),
    2,
    5,
    179990,
  );
  const bestFullMatch = makeMatch(
    makeCar({ id: 'best-5of5', brand: 'Škoda', model: 'Elroq', trim: '85' }),
    5,
    5,
    349995,
  );

  it('calls onChangeSort("best_value") when "Mest værdi for pengene" is selected', () => {
    const onChangeSort = vi.fn();
    renderResultsList([bestFullMatch, cheapLowMatch], 'best_match', onChangeSort);

    const select = screen.getByRole('combobox', { name: 'Sortér resultater' });
    fireEvent.change(select, { target: { value: 'best_value' } });

    expect(onChangeSort).toHaveBeenCalledWith('best_value');
  });

  it('shows highest fulfillment across all matches and omits "Bedste match" badge when sorted by lowest_price', () => {
    renderResultsList([cheapLowMatch, bestFullMatch], 'lowest_price');

    expect(screen.getByText(/\(bedste opfylder 5 af 5\)/i)).toBeTruthy();
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(2);
    expect(within(cards[0]!).queryByText('Bedste match')).toBeNull();
    expect(within(cards[1]!).queryByText('Bedste match')).toBeNull();
  });

  it('renders "Bedste match" badge on card #1 and accurate summary when sorted by best_match', () => {
    renderResultsList([bestFullMatch, cheapLowMatch], 'best_match');

    expect(screen.getByText(/\(bedste opfylder 5 af 5\)/i)).toBeTruthy();
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(2);
    expect(within(cards[0]!).getByText('Bedste match')).toBeTruthy();
    expect(within(cards[1]!).queryByText('Bedste match')).toBeNull();
  });
});
