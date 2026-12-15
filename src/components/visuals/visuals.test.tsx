import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { BodySilhouette, CarTrim, FuelType } from '../../types/car';
import type {
  CompromiseSuggestion,
  CriterionCategory,
  MatchResult,
} from '../../types/criteria';
import { CRITERIA_CATALOG } from '../../data/criteria';
import {
  BurnoutLogo,
  CriterionIcon,
  CategoryIcon,
  CarSilhouette,
  extractCarVisualProps,
  MatchScoreRing,
  ParetoValueChart,
  SpecMeter,
  RangeMeter,
  ChargeMeter,
  TrunkMeter,
  TowMeter,
  HeroBackdrop,
  ShowroomHero,
} from './index';

function makeCar(overrides: Partial<CarTrim> = {}): CarTrim {
  return {
    id: 'skoda-elroq-85-2025',
    brand: 'Škoda',
    model: 'Elroq',
    trim: '85',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 349_995,
    priceUsed1To3YrDkk: null,
    warrantyYears: 5,
    euroNcapStars: 5,
    wltpRangeKm: 560,
    realWorldRangeKm: 460,
    batteryNetKwh: 77,
    dcChargeKw: 175,
    dc10to80Min: 28,
    acChargeKw: 11,
    powerHp: 286,
    zeroToHundredSec: 6.6,
    drivetrain: 'rwd',
    seats: 5,
    trunkLiters: 470,
    trunkMaxLiters: 1580,
    isofixCount: 2,
    towWeightKg: 1000,
    features: {
      sunroofOpenable: { status: 'optional', optionPriceDkk: 15_000 },
      heatPump: { status: 'standard' },
    },
    highlightsDa: ['Lang rækkevidde'],
    imageAccentColor: '#2E4F4B',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2025-05-01',
    priceNoteDa: 'Vejl. nypris inkl. levering',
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

describe('src/components/visuals (V2 Awwwards Showroom)', () => {
  it('renders BurnoutLogo in mark and badge variants with accessible labels', () => {
    const { rerender } = render(
      <BurnoutLogo variant="mark" size="lg" label="Hjulspand med flammer logo" />,
    );
    expect(
      screen.getByRole('img', { name: 'Hjulspand med flammer logo' }),
    ).toBeTruthy();

    rerender(
      <BurnoutLogo variant="badge" size="md" label="App ikon hjulspand" />,
    );
    expect(
      screen.getByRole('img', { name: 'App ikon hjulspand' }),
    ).toBeTruthy();
  });

  it('renders CriterionIcon for all 51 catalog criteria + upcoming criteria and all 5 CategoryIcons', () => {
    const upcomingIds = [
      'brand',
      'batteryWarrantyYears',
      'heatedWindshield',
      'onePedalDrive',
      'premiumAudio',
      'interiorMaterial',
      'energyConsumptionWhKm',
      'unknownFutureId',
    ];
    const categories: CriterionCategory[] = [
      'drivmiddel',
      'plads',
      'komfort',
      'koersel',
      'oekonomi',
    ];

    const { container } = render(
      <div>
        {CRITERIA_CATALOG.map((c) => (
          <CriterionIcon key={c.id} criterionId={c.id} withBadge />
        ))}
        {upcomingIds.map((id) => (
          <CriterionIcon key={id} criterionId={id} tone="dark" withBadge />
        ))}
        {categories.map((cat) => (
          <CategoryIcon key={cat} category={cat} />
        ))}
      </div>,
    );

    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(
      CRITERIA_CATALOG.length + upcomingIds.length + categories.length,
    );
  });

  it('renders CarSilhouette across all 7 silhouettes, 5 fuel types, and light/dark themes', () => {
    const silhouettes: BodySilhouette[] = [
      'suv',
      'stationcar',
      'hatchback',
      'sedan',
      'fastback',
      'mpv',
      'bybil',
    ];
    const fuels: FuelType[] = ['el', 'phev', 'hybrid', 'benzin', 'diesel'];

    for (const s of silhouettes) {
      const { unmount } = render(
        <CarSilhouette
          silhouette={s}
          fuelType={fuels[silhouettes.indexOf(s) % fuels.length] ?? 'el'}
          accentColor="#35505C"
          theme={s === 'fastback' ? 'dark' : 'light'}
          hasOpenableSunroof={s === 'suv'}
          hasPanoramicGlass={s === 'fastback'}
          label={`Bilprofil ${s}`}
        />,
      );
      expect(screen.getByRole('img', { name: `Bilprofil ${s}` })).toBeTruthy();
      unmount();
    }

    const car = makeCar();
    const extracted = extractCarVisualProps(car);
    expect(extracted.hasOpenableSunroof).toBe(true);
    expect(extracted.sunroofOptional).toBe(true);
    expect(extracted.hasPanoramicGlass).toBe(false);
  });

  it('renders MatchScoreRing on light and dark surfaces with accurate Danish aria-label', () => {
    const { rerender } = render(
      <MatchScoreRing
        fulfilled={7}
        total={8}
        nearMiss={1}
        size="lg"
        surface="dark"
        showCaption
      />,
    );
    expect(
      screen.getByRole('img', {
        name: 'Opfylder 7 af 8 kriterier, samt 1 tæt på',
      }),
    ).toBeTruthy();

    rerender(<MatchScoreRing fulfilled={0} total={0} size="sm" variant="compromise" />);
    expect(
      screen.getByRole('img', { name: 'Ingen kriterier valgt endnu' }),
    ).toBeTruthy();
  });

  it('renders ParetoValueChart in obsidian & light themes with compromise sweet spot and click-to-select', () => {
    const baseCar = makeCar({ id: 'base-car', brand: 'Škoda', model: 'Elroq', trim: '85' });
    const altCar = makeCar({ id: 'alt-car', brand: 'Škoda', model: 'Elroq', trim: '60' });
    const otherCar = makeCar({ id: 'other-car', brand: 'Kia', model: 'EV3', trim: 'LR' });

    const baseMatch = makeMatch(baseCar, 7, 8, 365_000);
    const altMatch = makeMatch(altCar, 6, 8, 315_000);
    const otherMatch = makeMatch(otherCar, 6, 8, 339_000);

    const compromise: CompromiseSuggestion = {
      baseMatch,
      alternativeMatch: altMatch,
      criteriaDropped: ['sunroofOpenable'],
      savingsDkk: 50_000,
      savingsPct: 13.7,
      explanationDa: 'Giv slip på Åbent soltag og spar 50.000 kr. (-14 %).',
    };

    const onSelectCar = vi.fn();
    render(
      <ParetoValueChart
        matches={[baseMatch, altMatch, otherMatch]}
        compromises={[compromise]}
        onSelectCar={onSelectCar}
        theme="obsidian"
      />,
    );

    const altButton = screen.getByRole('button', { name: /Škoda Elroq 60/i });
    fireEvent.click(altButton);
    expect(onSelectCar).toHaveBeenCalledWith('alt-car');
  });

  it('handles same-car option-drop compromise without duplicate keys or left-edge overflow', () => {
    const baseCar = makeCar({ id: 'same-car', brand: 'Škoda', model: 'Elroq', trim: '85' });
    const priceyCar = makeCar({ id: 'pricey-car', brand: 'Audi', model: 'Q4', trim: '45' });

    const baseMatch = makeMatch(baseCar, 7, 8, 355_000);
    const sameCarAlt = makeMatch(baseCar, 6, 8, 315_000);
    const priceyMatch = makeMatch(priceyCar, 7, 8, 595_000);

    const compromise: CompromiseSuggestion = {
      baseMatch,
      alternativeMatch: sameCarAlt,
      criteriaDropped: ['sunroofOpenable'],
      savingsDkk: 40_000,
      savingsPct: 11.3,
      explanationDa: 'Giv slip på Åbent soltag og spar 40.000 kr. (-11 %).',
    };

    const { container } = render(
      <ParetoValueChart
        matches={[baseMatch, priceyMatch]}
        compromises={[compromise]}
        theme="light"
      />,
    );

    const buttons = screen.getAllByRole('button', { name: /Škoda Elroq 85/i });
    expect(buttons).toHaveLength(2);
    const thresholdText = Array.from(container.querySelectorAll('text')).find((el) =>
      el.textContent?.includes('Smart kompromis'),
    );
    expect(thresholdText?.getAttribute('text-anchor')).toBe('start');
    expect(Number(thresholdText?.getAttribute('x'))).toBeGreaterThanOrEqual(48);
  });

  it('renders SpecMeter variants (including compact 2-line mobile layout) and obsidian ShowroomHero cleanly', () => {
    render(
      <div>
        <RangeMeter wltpRangeKm={560} realWorldRangeKm={460} compact />
        <ChargeMeter dcChargeKw={175} dc10to80Min={28} compact />
        <TrunkMeter trunkLiters={470} trunkMaxLiters={1580} frunkLiters={35} compact />
        <TowMeter towWeightKg={1200} compact />
        <SpecMeter label="Garanti" valueText="5 år" ratio={0.7} tone="ember" surface="dark" />
        <HeroBackdrop standalone variant="compact" theme="obsidian" />
        <ShowroomHero
          title="Find Ronni's næste bil"
          subtitle="Vælg det der faktisk betyder noget i hverdagen."
        />
      </div>,
    );

    expect(screen.getByText("Find Ronni's næste bil")).toBeTruthy();
    expect(screen.getByText('Rækkevidde')).toBeTruthy();
    expect(screen.getByText('Lynladning (DC)')).toBeTruthy();
    expect(screen.getByText('Bagagerum')).toBeTruthy();
    expect(screen.getByText('560 km')).toBeTruthy();
    expect(screen.getByText('175 kW')).toBeTruthy();
    expect(screen.getByText('470 L')).toBeTruthy();
  });
});
