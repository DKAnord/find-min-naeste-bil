import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type { CarTrim } from '../types/car';
import type { SearchState } from '../types/criteria';

export function makeCar(overrides: Partial<CarTrim> = {}): CarTrim {
  return {
    id: 'test-car-1',
    brand: 'Škoda',
    model: 'Elroq',
    trim: '85',
    year: 2025,
    bodyType: 'suv',
    fuelType: 'el',
    priceNewDkk: 349900,
    priceUsed1To3YrDkk: null,
    monthlyOwnerTaxDkk: 70,
    warrantyYears: 5,
    batteryWarrantyYears: 8,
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
    trunkMaxLiters: 1580,
    frunkLiters: 0,
    isofixCount: 3,
    towWeightKg: 1000,
    roofLoadKg: 75,
    lengthMm: 4488,
    features: {
      heatPump: { status: 'standard' },
      heatedSeatsFront: { status: 'standard' },
      heatedSteeringWheel: { status: 'standard' },
      powerTailgate: { status: 'optional', optionPriceDkk: 12000, noteDa: 'Plus-pakke' },
      sunroofOpenable: { status: 'optional', optionPriceDkk: 15000, noteDa: 'Soltagspakke' },
      panoramicFixedGlass: { status: 'unavailable' },
      adaptiveCruiseControl: { status: 'standard' },
      rearCamera: { status: 'standard' },
      automaticTransmission: { status: 'standard' },
    },
    highlightsDa: ['Lang rækkevidde', '5 års dansk garanti'],
    imageAccentColor: '#3D5A6C',
    bodySilhouette: 'suv',
    dataVerifiedDate: '2026-12-15',
    priceNoteDa: 'Vejl. dansk nypris inkl. lev.',
    ...overrides,
  };
}

export function makeState(overrides: Partial<SearchState> = {}): SearchState {
  return {
    ...DEFAULT_SEARCH_STATE,
    ...overrides,
  };
}
