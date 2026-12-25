import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
  type CarTrim,
} from '../types/car';
import type {
  CriterionDefinition,
  CriterionId,
  CriterionResult,
  PriceBasis,
  SelectedCriterion,
} from '../types/criteria';
import { formatDkk, formatNumberDa } from './formatDa';
import { adjustOptionPriceForMarket } from './matcherPricing';
import { normalizeDanishText } from './searchSynonyms';

export function getNumericMetric(
  car: CarTrim,
  criterionId: CriterionId,
  effectivePriceDkk: number,
): number | null | undefined {
  switch (criterionId) {
    case 'wltpRangeKm':
      return car.wltpRangeKm;
    case 'realWorldRangeKm':
      return car.realWorldRangeKm;
    case 'dcChargeKw':
      return car.dcChargeKw;
    case 'dc10to80Min':
      return car.dc10to80Min;
    case 'acChargeKw':
      return car.acChargeKw;
    case 'fuelConsumptionKmL':
      return car.fuelConsumptionKmL;
    case 'seats':
      return car.seats;
    case 'trunkLiters':
      return car.trunkLiters;
    case 'trunkMaxLiters':
      return car.trunkMaxLiters;
    case 'frunkLiters':
      return car.frunkLiters;
    case 'isofixCount':
      return car.isofixCount;
    case 'towWeightKg':
      return car.towWeightKg;
    case 'roofLoadKg':
      return car.roofLoadKg;
    case 'lengthMm':
      return car.lengthMm;
    case 'powerHp':
      return car.powerHp;
    case 'zeroToHundredSec':
      return car.zeroToHundredSec;
    case 'euroNcapStars':
      return car.euroNcapStars;
    case 'maxPriceDkk':
      return effectivePriceDkk;
    case 'warrantyYears':
      return car.warrantyYears;
    case 'batteryWarrantyYears':
      return car.batteryWarrantyYears;
    case 'monthlyOwnerTaxDkk':
      return car.monthlyOwnerTaxDkk;
    case 'minYear':
      return car.year;
    default:
      return undefined;
  }
}

function formatMetricValue(
  criterionId: CriterionId,
  value: number,
  unitDa?: string,
): string {
  switch (criterionId) {
    case 'maxPriceDkk':
      return formatDkk(value);
    case 'minYear':
      return `Årgang ${Math.round(value)}`;
    case 'wltpRangeKm':
      return `${formatNumberDa(value, 0)} km WLTP`;
    case 'realWorldRangeKm':
      return `${formatNumberDa(value, 0)} km realistisk`;
    case 'zeroToHundredSec':
      return `${formatNumberDa(value, 1)} sek.`;
    case 'fuelConsumptionKmL':
      return `${formatNumberDa(value, 1)} km/l`;
    case 'acChargeKw':
      return `${formatNumberDa(value, 1)} kW`;
    case 'monthlyOwnerTaxDkk':
      return `${formatNumberDa(value, 0)} kr./md.`;
    default:
      return unitDa
        ? `${formatNumberDa(value, 1)} ${unitDa}`
        : formatNumberDa(value, 1);
  }
}

function formatNumericGap(
  criterionId: CriterionId,
  diff: number,
  unitDa?: string,
): string {
  if (criterionId === 'maxPriceDkk') {
    return formatDkk(diff);
  }
  const decimals =
    criterionId === 'zeroToHundredSec' ||
    criterionId === 'fuelConsumptionKmL' ||
    criterionId === 'acChargeKw'
      ? 1
      : 0;
  const formatted = formatNumberDa(diff, decimals);
  return unitDa ? `${formatted} ${unitDa}` : formatted;
}

export function evaluateNumericCriterion(
  car: CarTrim,
  selected: SelectedCriterion,
  def: CriterionDefinition,
  effectivePriceDkk: number,
  addedOptionsCount: number,
  options?: { hasTowbarSelected?: boolean; priceBasis?: PriceBasis },
): CriterionResult {
  const target = typeof selected.value === 'number' ? selected.value : Number(selected.value);
  const actual = getNumericMetric(car, selected.criterionId, effectivePriceDkk);

  if (actual === undefined || actual === null || !Number.isFinite(actual) || !Number.isFinite(target)) {
    return {
      criterionId: selected.criterionId,
      status: 'missed',
      detailDa: 'Ikke relevant / ej oplyst',
      mustHave: selected.mustHave,
    };
  }

  const config = def.numberConfig;
  const tol =
    config?.nearMissToleranceAbs !== undefined
      ? config.nearMissToleranceAbs
      : target * (config?.nearMissTolerancePct ?? 0);

  const actualLabel = formatMetricValue(selected.criterionId, actual, def.unitDa);

  if (def.type === 'minNumber') {
    if (actual >= target) {
      // Coupled towWeightKg <-> towbarFactory transparency note
      if (
        selected.criterionId === 'towWeightKg' &&
        !options?.hasTowbarSelected &&
        target > 0
      ) {
        const towbar = car.features.towbarFactory;
        if (towbar?.status === 'optional') {
          const towPrice = adjustOptionPriceForMarket(
            towbar.optionPriceDkk ?? 0,
            'towbarFactory',
            options?.priceBasis ?? 'new',
          );
          const towSuffix =
            towPrice > 0
              ? ` (krog tilvalg: +${formatDkk(towPrice)})`
              : ' (krog som tilvalg)';
          return {
            criterionId: selected.criterionId,
            status: 'met',
            detailDa: `${actualLabel}${towSuffix}`,
            mustHave: selected.mustHave,
          };
        }
        if (towbar?.status === 'standard') {
          return {
            criterionId: selected.criterionId,
            status: 'met',
            detailDa: `${actualLabel} (krog inkl.)`,
            mustHave: selected.mustHave,
          };
        }
      }

      return {
        criterionId: selected.criterionId,
        status: 'met',
        detailDa: actualLabel,
        mustHave: selected.mustHave,
      };
    }

    const diff = target - actual;
    const isNearMiss = tol > 0 && actual >= target - tol - 1e-9;

    if (actual === 0) {
      if (selected.criterionId === 'towWeightKg') {
        return {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Ikke godkendt til anhængertræk (0 kg)',
          mustHave: selected.mustHave,
        };
      }
      if (selected.criterionId === 'frunkLiters') {
        return {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Ingen frunk (0 L)',
          mustHave: selected.mustHave,
        };
      }
      if (selected.criterionId === 'roofLoadKg') {
        return {
          criterionId: selected.criterionId,
          status: 'missed',
          detailDa: 'Ikke godkendt til taglast (0 kg)',
          mustHave: selected.mustHave,
        };
      }
    }

    let detailDa: string;
    if (
      selected.criterionId === 'minYear' ||
      selected.criterionId === 'seats' ||
      selected.criterionId === 'euroNcapStars' ||
      selected.criterionId === 'isofixCount'
    ) {
      detailDa = `${actualLabel} (krav: min. ${formatNumberDa(target, 0)})`;
    } else {
      const gap = formatNumericGap(selected.criterionId, diff, def.unitDa);
      detailDa = `${actualLabel} (${gap} under dit krav)`;
    }

    return {
      criterionId: selected.criterionId,
      status: isNearMiss ? 'near_miss' : 'missed',
      detailDa,
      mustHave: selected.mustHave,
    };
  }

  // maxNumber
  if (actual <= target) {
    const metDetail =
      selected.criterionId === 'maxPriceDkk' && addedOptionsCount > 0
        ? `${actualLabel} inkl. tilvalg`
        : actualLabel;
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: metDetail,
      mustHave: selected.mustHave,
    };
  }

  const diff = actual - target;
  const isNearMiss = tol > 0 && actual <= target + tol + 1e-9;
  const gap = formatNumericGap(selected.criterionId, diff, def.unitDa);

  const detailDa =
    selected.criterionId === 'maxPriceDkk'
      ? `${actualLabel} (+${gap} over budget)`
      : `${actualLabel} (+${gap} over dit krav)`;

  return {
    criterionId: selected.criterionId,
    status: isNearMiss ? 'near_miss' : 'missed',
    detailDa,
    mustHave: selected.mustHave,
  };
}

export function evaluateEnumMultiCriterion(
  car: CarTrim,
  selected: SelectedCriterion,
): CriterionResult {
  const allowed = Array.isArray(selected.value) ? selected.value : [];

  let actualValue: string;
  let actualLabel: string;

  switch (selected.criterionId) {
    case 'fuelType':
      actualValue = car.fuelType;
      actualLabel = FUEL_TYPE_LABELS_DA[car.fuelType];
      break;
    case 'bodyType':
      actualValue = car.bodyType;
      actualLabel = BODY_TYPE_LABELS_DA[car.bodyType];
      break;
    case 'drivetrain':
      actualValue = car.drivetrain;
      actualLabel = DRIVETRAIN_LABELS_DA[car.drivetrain];
      break;
    case 'brand':
      actualValue = car.brand;
      actualLabel = car.brand;
      break;
    default:
      return {
        criterionId: selected.criterionId,
        status: 'missed',
        detailDa: 'Ukendt kriterium',
        mustHave: selected.mustHave,
      };
  }

  if (allowed.length === 0) {
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: actualLabel,
      mustHave: selected.mustHave,
    };
  }

  const isMatched =
    selected.criterionId === 'brand'
      ? allowed.some(
          (val) =>
            val === actualValue ||
            normalizeDanishText(val) === normalizeDanishText(actualValue),
        )
      : allowed.includes(actualValue);

  if (isMatched) {
    return {
      criterionId: selected.criterionId,
      status: 'met',
      detailDa: actualLabel,
      mustHave: selected.mustHave,
    };
  }

  return {
    criterionId: selected.criterionId,
    status: 'missed',
    detailDa: `${actualLabel} (ikke blandt valgte)`,
    mustHave: selected.mustHave,
  };
}
