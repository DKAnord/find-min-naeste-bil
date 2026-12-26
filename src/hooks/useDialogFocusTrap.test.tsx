import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CompareModal } from '../components/compare/CompareModal';
import { MobileCriteriaDrawer } from '../components/criteria/MobileCriteriaDrawer';
import { CarDetailModal } from '../components/results/CarDetailModal';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import { evaluateCar } from '../engine';
import type { CarTrim } from '../types/car';
import type { MatchResult, SearchState } from '../types/criteria';
import { getFocusableElements } from './useDialogFocusTrap';

function makeTestCar(id = 'elroq-85', priceNewDkk = 349900): CarTrim {
  return {
    id,
    brand: 'Škoda',
    model: 'Elroq',
    trim: '85',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk,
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
        noteDa: 'Soltagspakke',
      },
    },
    highlightsDa: ['Lang rækkevidde', 'God plads'],
    imageAccentColor: '#2E4F4B',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-12-15',
    priceNoteDa: 'Vejl. dansk nypris',
  };
}

function makeTestMatch(car = makeTestCar()): MatchResult {
  const state: SearchState = {
    ...DEFAULT_SEARCH_STATE,
    marketMode: 'new',
    criteria: [
      { criterionId: 'heatPump', value: true, mustHave: false },
      { criterionId: 'sunroofOpenable', value: true, mustHave: false },
    ],
  };
  const match = evaluateCar(car, state);
  if (!match) throw new Error('Expected test car to be eligible');
  return match;
}

afterEach(() => {
  document.body.style.overflow = '';
});

describe('useDialogFocusTrap across CarDetailModal, CompareModal & MobileCriteriaDrawer', () => {
  it('traps Tab/Shift+Tab in CarDetailModal, preserves opener focus across match updates, and restores focus + overflow on Escape', () => {
    const initialMatch = makeTestMatch(makeTestCar('elroq-85', 349900));
    const altMatch = makeTestMatch(makeTestCar('elroq-60', 314900));

    function Harness() {
      const [activeMatch, setActiveMatch] = useState<MatchResult | null>(null);
      return (
        <div>
          <button type="button" onClick={() => setActiveMatch(initialMatch)}>
            Åbn bil
          </button>
          <CarDetailModal
            match={activeMatch}
            marketMode="new"
            selectedCriteria={[
              { criterionId: 'heatPump', value: true, mustHave: false },
              { criterionId: 'sunroofOpenable', value: true, mustHave: false },
            ]}
            isFavorite={false}
            isCompared={false}
            canAddCompare={true}
            onClose={() => setActiveMatch(null)}
            onToggleFavorite={vi.fn()}
            onToggleCompare={vi.fn()}
            onInspectAlternative={(next) => setActiveMatch(next)}
          />
        </div>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Åbn bil' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog');
    expect(document.body.style.overflow).toBe('hidden');
    const closeBtn = screen.getByRole('button', { name: 'Luk detaljer' });
    expect(document.activeElement).toBe(closeBtn);

    const focusables = getFocusableElements(dialog);
    expect(focusables.length).toBeGreaterThan(2);
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;

    // Shift+Tab from first wraps to last
    first.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    // Tab from last wraps to first
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    // Updating match while open must NOT bounce focus back to closeBtn or overwrite previousFocus
    const favoriteBtn = screen.getByRole('button', { name: /Gem som favorit/i });
    favoriteBtn.focus();
    const inspectAltBtn = screen.getByRole('button', { name: /Vis uden tilvalg/i });
    fireEvent.click(inspectAltBtn);
    // Effect did not re-run: favoriteBtn stays focused and opener was not bounced to
    expect(document.activeElement).toBe(favoriteBtn);
    expect(document.activeElement).not.toBe(closeBtn);
    expect(document.activeElement).not.toBe(opener);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);

    // Keep altMatch referenced to ensure no unused warning
    expect(altMatch.car.id).toBe('elroq-60');
  });

  it('does not leak body overflow when CompareModal is open with empty items, and traps/restores focus when populated', () => {
    const item = makeTestMatch();

    function Harness() {
      const [open, setOpen] = useState(false);
      const [items, setItems] = useState<MatchResult[]>([]);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Åbn tom
          </button>
          <button
            type="button"
            onClick={() => {
              setItems([item]);
              setOpen(true);
            }}
          >
            Åbn med bil
          </button>
          <CompareModal
            open={open}
            items={items}
            selectedCriteria={[]}
            marketMode="new"
            onClose={() => setOpen(false)}
            onRemove={vi.fn()}
            onSelectCar={vi.fn()}
          />
        </div>
      );
    }

    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Åbn tom' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');

    const opener = screen.getByRole('button', { name: 'Åbn med bil' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog');
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Luk sammenligning' }),
    );

    const focusables = getFocusableElements(dialog);
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);
  });

  it('traps Tab inside MobileCriteriaDrawer sheet and restores focus to trigger on Escape', () => {
    function Harness() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <MobileCriteriaDrawer
          isOpen={isOpen}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
          searchState={DEFAULT_SEARCH_STATE}
          onChange={vi.fn()}
          matchedCount={12}
        />
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: /Vælg dine krav/i });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Tilpas dine bilkrav' });
    expect(document.body.style.overflow).toBe('hidden');

    const closeButtons = screen.getAllByRole('button', { name: 'Luk krav-panel' });
    const closeBtn = closeButtons[closeButtons.length - 1]!;
    expect(document.activeElement).toBe(closeBtn);

    const sheetPanel = closeBtn.closest('.showroom-drawer-sheet') as HTMLElement;
    expect(sheetPanel).toBeTruthy();
    const focusables = getFocusableElements(sheetPanel);
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;

    first.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(dialog.isConnected).toBe(false);
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement?.textContent).toContain('Vælg dine krav');
  });
});
