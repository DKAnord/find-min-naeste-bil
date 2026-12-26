import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App } from './App';
import { CarDetailModal } from './components/results/CarDetailModal';
import { CarMatchCard } from './components/results/CarMatchCard';
import { DEFAULT_SEARCH_STATE } from './data/criteria';
import { evaluateCar } from './engine';
import type { CarTrim } from './types/car';
import type { SearchState } from './types/criteria';

function makeOptionCar(overrides: Partial<CarTrim> = {}): CarTrim {
  return {
    id: 'test-elroq-85-opt',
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
      sunroofOpenable: {
        status: 'optional',
        optionPriceDkk: 14995,
        noteDa: 'Panoramasoltag-pakke',
      },
    },
    highlightsDa: ['Lang rækkevidde'],
    imageAccentColor: '#2E4F4B',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-12-15',
    priceNoteDa: 'Vejl. dansk nypris',
    ...overrides,
  };
}

function makeSub10PctOptionMatch() {
  const car = makeOptionCar();
  const state: SearchState = {
    ...DEFAULT_SEARCH_STATE,
    marketMode: 'new',
    criteria: [
      { criterionId: 'fuelType', value: ['el'], mustHave: true },
      { criterionId: 'heatPump', value: true, mustHave: false },
      { criterionId: 'sunroofOpenable', value: true, mustHave: false },
    ],
  };
  const match = evaluateCar(car, state);
  if (!match) throw new Error('Expected test car to be eligible');
  return { car, state, match };
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('Sub-10% same-car package savings tip (findOptionSavingsTip)', () => {
  it('surfaces Tilvalgs-tip on CarMatchCard for sub-10% optional packages and wires drop/inspect callbacks', () => {
    const { state, match } = makeSub10PctOptionMatch();
    const onOpenDetail = vi.fn();
    const onInspectCompromise = vi.fn();
    const onDropCriteria = vi.fn();

    const { rerender } = render(
      <CarMatchCard
        match={match}
        marketMode="new"
        selectedCriteria={state.criteria}
        isFavorite={false}
        isCompared={false}
        canAddCompare={true}
        onOpenDetail={onOpenDetail}
        onToggleFavorite={vi.fn()}
        onToggleCompare={vi.fn()}
        onInspectCompromise={onInspectCompromise}
        onDropCriteria={onDropCriteria}
      />,
    );

    const tipLabel = screen.getByText(/Tilvalgs-tip:/i);
    expect(tipLabel.parentElement?.textContent).toContain('14.995 kr.');

    fireEvent.click(screen.getByRole('button', { name: /Fravælg åbent soltag/i }));
    expect(onDropCriteria).toHaveBeenCalledWith(['sunroofOpenable']);

    fireEvent.click(screen.getByRole('button', { name: /Se uden tilvalg/i }));
    expect(onInspectCompromise).toHaveBeenCalledTimes(1);
    expect(onInspectCompromise.mock.calls[0]?.[0]?.alternativeMatch.effectivePriceDkk).toBe(349900);

    // Avoid duplicating when cardCompromise already represents a same-car tip
    const sameCarCompromise = onInspectCompromise.mock.calls[0]![0]!;
    rerender(
      <CarMatchCard
        match={match}
        marketMode="new"
        selectedCriteria={state.criteria}
        cardCompromise={sameCarCompromise}
        isFavorite={false}
        isCompared={false}
        canAddCompare={true}
        onOpenDetail={onOpenDetail}
        onToggleFavorite={vi.fn()}
        onToggleCompare={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Tilvalgs-tip:/i)).toBeNull();
    expect(screen.getByText(/Smart kompromis-tip:/i)).toBeTruthy();
  });

  it('surfaces Tilvalgs-tip inside CarDetailModal option breakdown ledger', () => {
    const { state, match } = makeSub10PctOptionMatch();
    const onDropCriteria = vi.fn();
    const onInspectAlternative = vi.fn();

    render(
      <CarDetailModal
        match={match}
        marketMode="new"
        selectedCriteria={state.criteria}
        isFavorite={false}
        isCompared={false}
        canAddCompare={true}
        onClose={vi.fn()}
        onToggleFavorite={vi.fn()}
        onToggleCompare={vi.fn()}
        onDropCriteria={onDropCriteria}
        onInspectAlternative={onInspectAlternative}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Tilvalgs-tip:/i)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: /Vis uden tilvalg/i }));
    expect(onInspectAlternative).toHaveBeenCalledTimes(1);
    expect(onInspectAlternative.mock.calls[0]?.[0]?.effectivePriceDkk).toBe(349900);

    fireEvent.click(within(dialog).getByRole('button', { name: /Fravælg åbent soltag/i }));
    expect(onDropCriteria).toHaveBeenCalledWith(['sunroofOpenable']);
  });
});

describe('App handleDropCriteria accessible Undo toast ("Fortryd")', () => {
  it(
    'shows accessible role="status" toast when dropping a criterion and restores it on "Fortryd"',
    () => {
      // Narrow must-haves to a focused EV subset so full <App /> renders fast in jsdom
      window.history.replaceState(
        null,
        '',
        '/?m=new&c=fuelType!:el,wltpRangeKm!:540,towWeightKg!:1000,heatPump,sunroofOpenable',
      );

      render(<App />);

      expect(window.location.search).toContain('sunroofOpenable');

      // Use fast text scan -> closest('button') to avoid O(N) jsdom getComputedStyle ARIA walks across all cards
      const dropButtons = screen
        .queryAllByText(/^(?:Fjern "|Fjern disse ønsker|Fravælg )/i)
        .map((node) => node.closest('button'))
        .filter((btn): btn is HTMLButtonElement => btn instanceof HTMLButtonElement);
      expect(dropButtons.length).toBeGreaterThan(0);

      const beforeDropSearch = window.location.search;
      fireEvent.click(dropButtons[0]!);

      const statusToast = screen.getByRole('status');
      expect(statusToast.getAttribute('aria-live')).toBe('polite');
      expect(within(statusToast).getByText(/Fjernede .* fra dine kriterier/i)).toBeTruthy();

      const afterDropSearch = window.location.search;
      expect(afterDropSearch).not.toBe(beforeDropSearch);

      const undoBtn = within(statusToast).getByRole('button', { name: /Fortryd/i });
      fireEvent.click(undoBtn);

      expect(screen.queryByRole('status')).toBeNull();
      expect(window.location.search).toBe(beforeDropSearch);
    },
    15_000,
  );
});
