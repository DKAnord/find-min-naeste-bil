import type { CarTrim } from '../types/car';
import type { SelectedCriterion } from '../types/criteria';

export function makeEv(overrides: Partial<CarTrim> & { id: string }): CarTrim {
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

export const EIGHT_CRITERIA: SelectedCriterion[] = [
  { criterionId: 'fuelType', value: ['el'], mustHave: true },
  { criterionId: 'trunkLiters', value: 470, mustHave: true },
  { criterionId: 'wltpRangeKm', value: 450, mustHave: false },
  { criterionId: 'heatPump', value: true, mustHave: false },
  { criterionId: 'towWeightKg', value: 1000, mustHave: false },
  { criterionId: 'heatedSteeringWheel', value: true, mustHave: false },
  { criterionId: 'powerTailgate', value: true, mustHave: false },
  { criterionId: 'sunroofOpenable', value: true, mustHave: false },
];
