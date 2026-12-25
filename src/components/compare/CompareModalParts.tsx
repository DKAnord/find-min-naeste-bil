import { AlertCircle, Check, PlusCircle, X } from 'lucide-react';
import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
} from '../../types/car';
import type { CriterionStatus, MatchResult } from '../../types/criteria';
import { formatDkk, formatNumberDa } from '../../utils/deepLinks';

export interface SpecRowConfig {
  label: string;
  getValue: (m: MatchResult) => string;
  getNumeric?: (m: MatchResult) => number | null;
  better?: 'higher' | 'lower';
}

export function getWinningIndices(
  items: MatchResult[],
  getNumeric?: (m: MatchResult) => number | null,
  better?: 'higher' | 'lower',
): Set<number> {
  const winners = new Set<number>();
  if (!getNumeric || !better || items.length < 2) {
    return winners;
  }

  const values = items.map((m) => getNumeric(m));
  const valid = values.filter((v): v is number => v !== null && !Number.isNaN(v));
  if (valid.length < 2) {
    return winners;
  }

  const best = better === 'higher' ? Math.max(...valid) : Math.min(...valid);
  const worst = better === 'higher' ? Math.min(...valid) : Math.max(...valid);
  if (best === worst) {
    return winners;
  }

  values.forEach((v, idx) => {
    if (v === best) {
      winners.add(idx);
    }
  });
  return winners;
}

export function StatusCell({
  status,
  detailDa,
}: {
  status: CriterionStatus;
  detailDa: string;
}) {
  if (status === 'met') {
    return (
      <div className="inline-flex items-start gap-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0]/70 px-2.5 py-1 text-xs font-semibold text-[#065F46]">
        <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={2.2} />
        <span>{detailDa}</span>
      </div>
    );
  }
  if (status === 'met_via_option') {
    return (
      <div className="inline-flex items-start gap-1.5 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-1 text-xs font-semibold text-[#0369A1]">
        <PlusCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={2} />
        <span>{detailDa}</span>
      </div>
    );
  }
  if (status === 'near_miss') {
    return (
      <div className="inline-flex items-start gap-1.5 rounded-lg bg-[#FFF7ED] border border-[#FDBA74] px-2.5 py-1 text-xs font-semibold text-[#9A3412]">
        <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={2} />
        <span>{detailDa}</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-start gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-800">
      <X className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={2.1} />
      <span>{detailDa}</span>
    </div>
  );
}

export const SPEC_ROWS: SpecRowConfig[] = [
  {
    label: 'Samlet pris (inkl. tilvalg)',
    getValue: (m) => formatDkk(m.effectivePriceDkk),
    getNumeric: (m) => m.effectivePriceDkk,
    better: 'lower',
  },
  {
    label: 'Basispris & marked',
    getValue: (m) =>
      `${formatDkk(m.basePriceDkk)} (${m.priceBasis === 'new' ? 'Ny' : 'Brugt 1–3 år'})`,
  },
  {
    label: 'Drivmiddel & karrosseri',
    getValue: (m) =>
      `${FUEL_TYPE_LABELS_DA[m.car.fuelType]} · ${BODY_TYPE_LABELS_DA[m.car.bodyType]}`,
  },
  {
    label: 'WLTP-rækkevidde (el)',
    getValue: (m) =>
      m.car.wltpRangeKm ? `${formatNumberDa(m.car.wltpRangeKm, 0)} km` : '—',
    getNumeric: (m) => m.car.wltpRangeKm ?? null,
    better: 'higher',
  },
  {
    label: 'Realistisk rækkevidde',
    getValue: (m) =>
      m.car.realWorldRangeKm
        ? `ca. ${formatNumberDa(m.car.realWorldRangeKm, 0)} km`
        : '—',
    getNumeric: (m) => m.car.realWorldRangeKm ?? null,
    better: 'higher',
  },
  {
    label: 'Batteri / forbrug',
    getValue: (m) => {
      if (m.car.batteryNetKwh && m.car.fuelConsumptionKmL) {
        return `${formatNumberDa(m.car.batteryNetKwh, 1)} kWh · ${formatNumberDa(m.car.fuelConsumptionKmL, 1)} km/l`;
      }
      if (m.car.batteryNetKwh) {
        return `${formatNumberDa(m.car.batteryNetKwh, 1)} kWh netto`;
      }
      if (m.car.fuelConsumptionKmL) {
        return `${formatNumberDa(m.car.fuelConsumptionKmL, 1)} km/l`;
      }
      return '—';
    },
  },
  {
    label: 'Lynladning (DC) & 10–80 %',
    getValue: (m) => {
      if (!m.car.dcChargeKw) return '—';
      const minText = m.car.dc10to80Min ? ` · ${m.car.dc10to80Min} min.` : '';
      return `${m.car.dcChargeKw} kW${minText}`;
    },
    getNumeric: (m) => m.car.dc10to80Min ?? null,
    better: 'lower',
  },
  {
    label: 'Bagagerum',
    getValue: (m) => {
      const maxStr = m.car.trunkMaxLiters
        ? ` / ${formatNumberDa(m.car.trunkMaxLiters, 0)} L`
        : '';
      const frunkStr = m.car.frunkLiters ? ` + ${m.car.frunkLiters} L frunk` : '';
      return `${formatNumberDa(m.car.trunkLiters, 0)} L${maxStr}${frunkStr}`;
    },
    getNumeric: (m) => m.car.trunkLiters,
    better: 'higher',
  },
  {
    label: 'Trækvægt (m. bremser)',
    getValue: (m) =>
      m.car.towWeightKg > 0
        ? `${formatNumberDa(m.car.towWeightKg, 0)} kg`
        : 'Ikke godkendt',
    getNumeric: (m) => m.car.towWeightKg,
    better: 'higher',
  },
  {
    label: 'Sæder & ISOFIX',
    getValue: (m) => `${m.car.seats} sæder · ${m.car.isofixCount} ISOFIX`,
  },
  {
    label: 'Ydelse & trækhjul',
    getValue: (m) =>
      `${m.car.powerHp} hk · 0–100 på ${formatNumberDa(m.car.zeroToHundredSec, 1)} sek. · ${DRIVETRAIN_LABELS_DA[m.car.drivetrain]}`,
    getNumeric: (m) => m.car.powerHp,
    better: 'higher',
  },
  {
    label: 'Dansk fabriksgaranti',
    getValue: (m) =>
      `${m.car.warrantyYears} år${m.car.batteryWarrantyYears ? ` (${m.car.batteryWarrantyYears} år batteri)` : ''}`,
    getNumeric: (m) => m.car.warrantyYears,
    better: 'higher',
  },
  {
    label: 'Euro NCAP & grøn afgift',
    getValue: (m) => {
      const stars = m.car.euroNcapStars ? `${m.car.euroNcapStars} stjerner` : 'Ej testet';
      const tax = m.car.monthlyOwnerTaxDkk
        ? ` · ca. ${m.car.monthlyOwnerTaxDkk} kr./md.`
        : '';
      return `${stars}${tax}`;
    },
  },
];
