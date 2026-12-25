import {
  AlertCircle,
  BatteryCharging,
  Car,
  Check,
  Fuel,
  Gauge,
  Package,
  PlusCircle,
  X,
} from 'lucide-react';
import { CRITERIA_CATALOG } from '../../data/criteria';
import { DRIVETRAIN_LABELS_DA } from '../../types/car';
import type { CarTrim, FeatureKey } from '../../types/car';
import type { CriterionId, CriterionStatus } from '../../types/criteria';
import { formatDkk, formatNumberDa } from '../../utils/deepLinks';
import { CriterionIcon } from '../visuals';

const BOOLEAN_FEATURE_DEFS = CRITERIA_CATALOG.filter(
  (c): c is typeof c & { featureKey: FeatureKey } =>
    c.type === 'boolean' && Boolean(c.featureKey),
);

export function CriterionVerdictBadge({
  status,
  detailDa,
}: {
  status: CriterionStatus;
  detailDa: string;
}) {
  if (status === 'met') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0]/80 px-2.5 py-0.5 text-xs font-semibold text-[#065F46]">
        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
        <span>{detailDa}</span>
      </span>
    );
  }
  if (status === 'met_via_option') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-0.5 text-xs font-semibold text-[#0369A1]">
        <PlusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <span>{detailDa}</span>
      </span>
    );
  }
  if (status === 'near_miss') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FDBA74] px-2.5 py-0.5 text-xs font-semibold text-[#9A3412]">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <span>{detailDa}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
      <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
      <span>{detailDa}</span>
    </span>
  );
}

function SpecItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[11px] border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5">
      <p className="text-[11.5px] font-medium text-slate-600">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-[#0F172A] tabular-nums">
        {value}
      </p>
    </div>
  );
}

export function CarDetailSpecsSection({ car }: { car: CarTrim }) {
  const isElectricOrPhev = car.fuelType === 'el' || car.fuelType === 'phev';
  return (
    <section className="space-y-4">
      <h3 className="text-sm font-bold text-[#0F172A]">
        Verificerede danske specifikationer
      </h3>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
          {isElectricOrPhev ? (
            <BatteryCharging className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.9} />
          ) : (
            <Fuel className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.9} />
          )}
          <span>Drivlinje & energi</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {car.wltpRangeKm !== undefined && (
            <SpecItem
              label="WLTP-rækkevidde"
              value={`${formatNumberDa(car.wltpRangeKm, 0)} km`}
            />
          )}
          {car.realWorldRangeKm !== undefined && (
            <SpecItem
              label="Realistisk dansk"
              value={`ca. ${formatNumberDa(car.realWorldRangeKm, 0)} km`}
            />
          )}
          {car.batteryNetKwh !== undefined && (
            <SpecItem
              label="Batteri (netto)"
              value={`${formatNumberDa(car.batteryNetKwh, 1)} kWh`}
            />
          )}
          {car.dcChargeKw !== undefined && (
            <SpecItem
              label="DC-lynladning"
              value={`${car.dcChargeKw} kW${car.dc10to80Min ? ` (${car.dc10to80Min} min.)` : ''}`}
            />
          )}
          {car.acChargeKw !== undefined && (
            <SpecItem
              label="AC-hjemmeladning"
              value={`${formatNumberDa(car.acChargeKw, 1)} kW`}
            />
          )}
          {car.fuelConsumptionKmL !== undefined && (
            <SpecItem
              label="Forbrug (WLTP)"
              value={`${formatNumberDa(car.fuelConsumptionKmL, 1)} km/l`}
            />
          )}
        </div>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
          <Package className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.9} />
          <span>Plads & praktik</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <SpecItem
            label="Bagagerum"
            value={`${formatNumberDa(car.trunkLiters, 0)} L${car.trunkMaxLiters ? ` (maks. ${formatNumberDa(car.trunkMaxLiters, 0)} L)` : ''}`}
          />
          {car.frunkLiters !== undefined && car.frunkLiters > 0 && (
            <SpecItem label="Frunk" value={`${car.frunkLiters} L`} />
          )}
          <SpecItem
            label="Trækvægt (m. bremser)"
            value={
              car.towWeightKg > 0
                ? `${formatNumberDa(car.towWeightKg, 0)} kg`
                : 'Ikke godkendt'
            }
          />
          <SpecItem
            label="Sæder & ISOFIX"
            value={`${car.seats} sæder · ${car.isofixCount} ISOFIX`}
          />
          {car.roofLoadKg !== undefined && (
            <SpecItem
              label="Taglast"
              value={car.roofLoadKg > 0 ? `${car.roofLoadKg} kg` : 'Ej godkendt'}
            />
          )}
          {car.lengthMm !== undefined && (
            <SpecItem
              label="Udvendig længde"
              value={`${formatNumberDa(car.lengthMm / 1000, 2)} m (${car.lengthMm} mm)`}
            />
          )}
        </div>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
          <Gauge className="h-3.5 w-3.5 text-[#EA580C]" strokeWidth={1.9} />
          <span>Ydelse, sikkerhed & garanti</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <SpecItem label="Effekt" value={`${car.powerHp} hk`} />
          <SpecItem
            label="0–100 km/t"
            value={`${formatNumberDa(car.zeroToHundredSec, 1)} sek.`}
          />
          <SpecItem
            label="Trækhjul"
            value={DRIVETRAIN_LABELS_DA[car.drivetrain]}
          />
          <SpecItem
            label="Fabriksgaranti (DK)"
            value={`${car.warrantyYears} år${car.batteryWarrantyYears ? ` / ${car.batteryWarrantyYears} år batteri` : ''}`}
          />
          <SpecItem
            label="Euro NCAP"
            value={
              car.euroNcapStars !== null
                ? `${car.euroNcapStars} af 5 stjerner`
                : 'Ikke testet'
            }
          />
          {car.monthlyOwnerTaxDkk !== undefined && (
            <SpecItem
              label="Grøn ejerafgift"
              value={`ca. ${car.monthlyOwnerTaxDkk} kr./md.`}
            />
          )}
        </div>
      </div>
    </section>
  );
}

export function CarDetailEquipmentSection({ car }: { car: CarTrim }) {
  const standardEquipment: Array<{ criterionId: CriterionId; label: string; note?: string }> = [];
  const optionalEquipment: Array<{
    criterionId: CriterionId;
    label: string;
    priceDkk?: number;
    note?: string;
  }> = [];
  const unavailableEquipment: Array<{ criterionId: CriterionId; label: string; note?: string }> =
    [];

  for (const def of BOOLEAN_FEATURE_DEFS) {
    const avail = car.features[def.featureKey];
    if (avail?.status === 'standard') {
      standardEquipment.push({ criterionId: def.id, label: def.labelDa, note: avail.noteDa });
    } else if (avail?.status === 'optional') {
      optionalEquipment.push({
        criterionId: def.id,
        label: def.labelDa,
        priceDkk: avail.optionPriceDkk,
        note: avail.noteDa,
      });
    } else {
      const fuelRelevant = !def.relevantFuels || def.relevantFuels.includes(car.fuelType);
      if (avail?.noteDa || fuelRelevant) {
        unavailableEquipment.push({ criterionId: def.id, label: def.labelDa, note: avail?.noteDa });
      }
    }
  }

  return (
    <section className="space-y-3.5">
      <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
        <Car className="h-4 w-4 text-[#0F766E]" strokeWidth={1.9} />
        <span>Udstyrsoversigt for {car.trim}</span>
      </h3>

      {standardEquipment.length > 0 && (
        <div>
          <p className="text-xs font-bold text-[#065F46] mb-1.5">
            Standardudstyr ({standardEquipment.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {standardEquipment.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0]/70 px-2.5 py-1 text-xs font-medium text-[#065F46]"
              >
                <CriterionIcon criterionId={item.criterionId} size={13} tone="current" />
                <span>{item.label}</span>
                {item.note && <span className="opacity-75">({item.note})</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {optionalEquipment.length > 0 && (
        <div>
          <p className="text-xs font-bold text-[#0369A1] mb-1.5">
            Tilvalg / udstyrspakker ({optionalEquipment.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {optionalEquipment.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-1 text-xs font-medium text-[#0369A1] tabular-nums"
              >
                <CriterionIcon criterionId={item.criterionId} size={13} tone="current" />
                <span>{item.label}</span>
                {item.priceDkk !== undefined && item.priceDkk > 0 && (
                  <span className="font-bold">+{formatDkk(item.priceDkk)}</span>
                )}
                {item.note && <span className="opacity-80">· {item.note}</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {unavailableEquipment.length > 0 && (
        <div>
          <p className="text-xs font-bold text-slate-600 mb-1.5">
            Ikke tilgængelig på denne variant ({unavailableEquipment.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unavailableEquipment.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs text-slate-600"
              >
                <CriterionIcon
                  criterionId={item.criterionId}
                  size={13}
                  tone="current"
                  className="opacity-65"
                />
                <span>{item.label}</span>
                {item.note && (
                  <span className="font-semibold text-[#9A3412]">({item.note})</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
