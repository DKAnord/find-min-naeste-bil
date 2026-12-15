import { useEffect, useRef } from 'react';
import {
  AlertCircle,
  BatteryCharging,
  Calendar,
  Car,
  Check,
  ExternalLink,
  Fuel,
  Gauge,
  Heart,
  Info,
  Lock,
  Package,
  PlusCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID, CRITERIA_CATALOG } from '../../data/criteria';
import { getOptionPricingBreakdown } from '../../engine';
import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
} from '../../types/car';
import type { FeatureKey } from '../../types/car';
import type {
  CriterionId,
  CriterionStatus,
  MarketMode,
  MatchResult,
} from '../../types/criteria';
import {
  formatDkk,
  formatNumberDa,
  getCarExternalLinks,
} from '../../utils/deepLinks';
import {
  CarSilhouette,
  CriterionIcon,
  MatchScoreRing,
  extractCarVisualProps,
} from '../visuals';

export interface CarDetailModalProps {
  match: MatchResult | null;
  marketMode: MarketMode;
  isFavorite: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  onClose: () => void;
  onToggleFavorite: (carId: string) => void;
  onToggleCompare: (carId: string) => void;
}

const BOOLEAN_FEATURE_DEFS = CRITERIA_CATALOG.filter(
  (c): c is typeof c & { featureKey: FeatureKey } =>
    c.type === 'boolean' && Boolean(c.featureKey),
);

function CriterionVerdictBadge({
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

export function CarDetailModal({
  match,
  marketMode,
  isFavorite,
  isCompared,
  canAddCompare,
  onClose,
  onToggleFavorite,
  onToggleCompare,
}: CarDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!match) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
      previousFocus?.focus();
    };
  }, [match, onClose]);

  if (!match) {
    return null;
  }

  const { car } = match;
  const links = getCarExternalLinks(car, marketMode);
  const pricing = getOptionPricingBreakdown(match);
  const optionsTotalDkk = pricing.addedOptionsTotalDkk;
  const paidPackageCount = pricing.paidPackageCount;

  const standardEquipment: Array<{
    criterionId: CriterionId;
    label: string;
    note?: string;
  }> = [];
  const optionalEquipment: Array<{
    criterionId: CriterionId;
    label: string;
    priceDkk?: number;
    note?: string;
  }> = [];
  const unavailableEquipment: Array<{
    criterionId: CriterionId;
    label: string;
    note?: string;
  }> = [];

  for (const def of BOOLEAN_FEATURE_DEFS) {
    const avail = car.features[def.featureKey];
    if (avail?.status === 'standard') {
      standardEquipment.push({
        criterionId: def.id,
        label: def.labelDa,
        note: avail.noteDa,
      });
    } else if (avail?.status === 'optional') {
      optionalEquipment.push({
        criterionId: def.id,
        label: def.labelDa,
        priceDkk: avail.optionPriceDkk,
        note: avail.noteDa,
      });
    } else {
      const fuelRelevant =
        !def.relevantFuels || def.relevantFuels.includes(car.fuelType);
      if (avail?.noteDa || fuelRelevant) {
        unavailableEquipment.push({
          criterionId: def.id,
          label: def.labelDa,
          note: avail?.noteDa,
        });
      }
    }
  }

  const isElectricOrPhev = car.fuelType === 'el' || car.fuelType === 'phev';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-detail-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#0B0F14]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top sticky header — wraps cleanly on 390px mobile without awkward truncation */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 py-3.5 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-600">
              {car.brand} · {car.year} · {FUEL_TYPE_LABELS_DA[car.fuelType]} ·{' '}
              {BODY_TYPE_LABELS_DA[car.bodyType]}
            </p>
            <h2
              id="car-detail-title"
              className="mt-0.5 text-base sm:text-lg font-bold leading-snug tracking-[-0.02em] text-[#0F172A]"
            >
              <span>
                {car.brand} {car.model}
              </span>{' '}
              <span className="font-medium text-slate-600">{car.trim}</span>
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => onToggleFavorite(car.id)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Fjern fra favoritter' : 'Gem som favorit'}
              className={`flex h-10 w-10 items-center justify-center rounded-[10px] border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Heart
                className="h-4.5 w-4.5"
                strokeWidth={1.85}
                fill={isFavorite ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(car.id)}
              disabled={!isCompared && !canAddCompare}
              aria-pressed={isCompared}
              className={`inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors ${
                isCompared
                  ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] cursor-pointer'
                  : !canAddCompare
                    ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0F172A] cursor-pointer'
              }`}
            >
              <Scale className="h-4 w-4" strokeWidth={1.85} />
              <span className="hidden sm:inline">
                {isCompared ? 'I sammenligning' : 'Sammenlign'}
              </span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Luk detaljer"
              className="flex h-10 w-10 items-center justify-center rounded-[10px] text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.9} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-6">
          {/* Dark Obsidian Showroom Stage Hero + Price Summary */}
          <div className="overflow-hidden rounded-[16px] border border-white/10 bg-gradient-to-br from-[#0B0F14] via-[#111824] to-[#161E2C] text-white shadow-[0_12px_32px_rgba(11,15,20,0.18)]">
            <div className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex flex-col items-center sm:items-start">
                  <CarSilhouette
                    {...extractCarVisualProps(car)}
                    theme="dark"
                    size="lg"
                    selected={isCompared}
                    label={`${car.brand} ${car.model} ${car.trim}`}
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    {car.features.sunroofOpenable?.status === 'standard' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/20 border border-[#10B981]/35 px-2.5 py-0.5 font-semibold text-[#34D399]">
                        <CriterionIcon criterionId="sunroofOpenable" size={12} tone="dark" />
                        <span>Åbent soltag standard</span>
                      </span>
                    )}
                    {car.features.sunroofOpenable?.status === 'optional' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 border border-sky-400/35 px-2.5 py-0.5 font-semibold text-sky-200">
                        <CriterionIcon criterionId="sunroofOpenable" size={12} tone="dark" />
                        <span>Åbent soltag som tilvalg</span>
                      </span>
                    )}
                    {car.features.sunroofOpenable?.status !== 'standard' &&
                      car.features.sunroofOpenable?.status !== 'optional' &&
                      car.features.panoramicFixedGlass?.status === 'standard' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 font-medium text-slate-200">
                          <CriterionIcon criterionId="panoramicFixedGlass" size={12} tone="dark" />
                          <span>Fast panoramaglastag</span>
                        </span>
                      )}
                  </div>
                </div>

                <div className="flex flex-col sm:items-end text-left sm:text-right">
                  <span className="text-xs font-medium text-slate-300">
                    {match.priceBasis === 'new'
                      ? 'Estimeret dansk nypris'
                      : 'Estimeret brugtpris (1–3 år)'}
                  </span>
                  <p className="mt-0.5 text-2xl font-bold tracking-[-0.025em] text-white tabular-nums">
                    ca. {formatDkk(match.effectivePriceDkk)}
                  </p>

                  {optionsTotalDkk > 0 && (
                    <p className="mt-1 text-xs font-semibold text-sky-300 tabular-nums">
                      Basis {formatDkk(match.basePriceDkk)} +{' '}
                      {formatDkk(optionsTotalDkk)} i tilvalg
                    </p>
                  )}

                  {car.priceNewDkk !== null &&
                    car.priceUsed1To3YrDkk !== null && (
                      <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                        Ny: {formatDkk(car.priceNewDkk)} · Let brugt:{' '}
                        {formatDkk(car.priceUsed1To3YrDkk)}
                      </p>
                    )}

                  {match.totalCount > 0 && (
                    <div className="mt-3 flex items-center gap-2.5">
                      <MatchScoreRing
                        fulfilled={match.fulfilledCount}
                        total={match.totalCount}
                        nearMiss={match.nearMissCount}
                        surface="dark"
                        size="md"
                      />
                      <div className="text-left text-xs text-slate-300">
                        <p className="font-bold text-white tabular-nums">
                          {match.fulfilledCount} af {match.totalCount} kriterier
                        </p>
                        {match.nearMissCount > 0 && (
                          <p className="text-xs text-[#FBBF24] tabular-nums">
                            +{match.nearMissCount} tæt på
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Transparent "Kræver tilvalg" Line-by-Line Ledger */}
          {pricing.hasRequiredOptions && (
            <div className="rounded-[13px] border border-[#BAE6FD] bg-[#F0F9FF]/80 px-4 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369A1]">
                  <PlusCircle className="h-4 w-4 shrink-0" strokeWidth={2.1} />
                  <span>
                    Kræver tilvalg ({paidPackageCount}{' '}
                    {paidPackageCount === 1 ? 'pakke/tilkøb' : 'pakker/tilkøb'})
                  </span>
                </span>
                <span className="rounded-full bg-white border border-[#BAE6FD] px-2.5 py-0.5 text-xs font-bold text-[#0369A1] tabular-nums">
                  +{formatDkk(optionsTotalDkk)} i tilvalg
                </span>
              </div>

              <dl className="space-y-2 text-xs tabular-nums">
                <div className="flex items-baseline justify-between gap-3 text-slate-700">
                  <dt>
                    Basispris (
                    {match.priceBasis === 'new'
                      ? 'dansk nypris'
                      : 'let brugt 1–3 år'}
                    )
                  </dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {formatDkk(match.basePriceDkk)}
                  </dd>
                </div>

                {pricing.packages.map((pkg) => (
                  <div
                    key={`${pkg.nameDa}-${pkg.criteriaIds.join(',')}`}
                    className="flex items-center justify-between gap-3 text-[#0369A1]"
                  >
                    <dt className="flex items-center gap-2 min-w-0">
                      <CriterionIcon
                        criterionId={pkg.criteriaIds[0] ?? 'sunroofOpenable'}
                        size={14}
                        withBadge
                      />
                      <span className="min-w-0">
                        + <strong className="font-semibold">{pkg.nameDa}</strong>
                        {pkg.criteriaLabelsDa.length > 1 && (
                          <span className="text-slate-600 font-normal">
                            {' '}
                            · dækker {pkg.criteriaLabelsDa.join(' + ')}
                          </span>
                        )}
                      </span>
                    </dt>
                    <dd className="shrink-0 font-bold">
                      {pkg.priceDkk > 0
                        ? `+${formatDkk(pkg.priceDkk)}`
                        : 'Inkl. i pakke'}
                    </dd>
                  </div>
                ))}

                <div className="flex items-baseline justify-between gap-3 border-t border-[#BAE6FD] pt-2 font-bold text-[#0F172A]">
                  <dt>Samlet ca.-pris inkl. tilvalg</dt>
                  <dd className="text-sm text-[#0369A1]">
                    ca. {formatDkk(match.effectivePriceDkk)}
                  </dd>
                </div>
              </dl>

              {pricing.isUsedOptionEstimate && (
                <p className="mt-2 text-xs text-slate-600">
                  Estimeret brugtværdi for tilvalg (~50 % på pakker / ~75 % på træk) —
                  konkret udstyr varierer mellem brugte biler på markedet.
                </p>
              )}
            </div>
          )}

          {/* Direct Danish marketplace deep links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
              Se rigtige biler til salg i Danmark nu
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a
                href={links.bilbasenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] bg-[#0B0F14] px-4 text-sm font-bold text-white hover:bg-[#1E293B] transition-colors"
              >
                <span>Søg på Bilbasen</span>
                <ExternalLink className="h-4 w-4 text-[#34D399]" strokeWidth={1.9} />
              </a>
              <a
                href={links.biltorvetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
              >
                <span>Søg på Biltorvet</span>
                <ExternalLink className="h-4 w-4 text-slate-500" strokeWidth={1.85} />
              </a>
              <a
                href={links.importerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] border border-slate-200 bg-[#F8FAFC] px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0F172A] transition-colors"
              >
                <span>Dansk prisliste</span>
                <ExternalLink className="h-4 w-4 text-slate-500" strokeWidth={1.85} />
              </a>
            </div>
          </div>

          {/* Criterion-by-criterion evaluation with CriterionIcons */}
          {match.criterionResults.length > 0 && (
            <section>
              <h3 className="text-sm font-bold text-[#0F172A] mb-2.5">
                Gennemgang af dine {match.totalCount} kriterier
              </h3>
              <div className="divide-y divide-slate-100 rounded-[13px] border border-slate-200 bg-white">
                {match.criterionResults.map((res) => {
                  const def = CRITERIA_BY_ID[res.criterionId];
                  return (
                    <div
                      key={res.criterionId}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CriterionIcon
                          criterionId={res.criterionId}
                          size={14}
                          withBadge
                        />
                        <span className="text-sm font-medium text-[#0F172A]">
                          {def?.labelDa ?? res.criterionId}
                        </span>
                        {res.mustHave && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#0B0F14] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                            <Lock className="h-2.5 w-2.5" strokeWidth={2.2} />
                            Krav
                          </span>
                        )}
                      </div>
                      <CriterionVerdictBadge
                        status={res.status}
                        detailDa={res.detailDa}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Editorial highlights */}
          {car.highlightsDa.length > 0 && (
            <section>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A] mb-2.5">
                <Sparkles className="h-4 w-4 text-[#059669]" strokeWidth={1.9} />
                <span>Styrker & bemærkninger for denne variant</span>
              </h3>
              <ul className="space-y-1.5 rounded-[13px] border border-slate-200/80 bg-[#F8FAFC] p-3.5">
                {car.highlightsDa.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Technical specifications */}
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
                    value={
                      car.roofLoadKg > 0
                        ? `${car.roofLoadKg} kg`
                        : 'Ej godkendt'
                    }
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

          {/* Full Equipment Breakdown with CriterionIcons */}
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
                      <CriterionIcon
                        criterionId={item.criterionId}
                        size={13}
                        tone="current"
                      />
                      <span>{item.label}</span>
                      {item.note && (
                        <span className="opacity-75">({item.note})</span>
                      )}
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
                      <CriterionIcon
                        criterionId={item.criterionId}
                        size={13}
                        tone="current"
                      />
                      <span>{item.label}</span>
                      {item.priceDkk !== undefined && item.priceDkk > 0 && (
                        <span className="font-bold">
                          +{formatDkk(item.priceDkk)}
                        </span>
                      )}
                      {item.note && (
                        <span className="opacity-80">· {item.note}</span>
                      )}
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
                        <span className="font-semibold text-[#9A3412]">
                          ({item.note})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Honest Danish price & verification disclaimer */}
          <footer className="rounded-[12px] border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-600 space-y-1">
            <p className="flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" strokeWidth={1.85} />
              <span>{car.priceNoteDa}</span>
            </p>
            <p className="flex items-center gap-2 text-slate-500 pl-6">
              <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
              <span>
                Data & danske priser sidst verificeret:{' '}
                <strong className="font-semibold text-slate-700 tabular-nums">
                  {car.dataVerifiedDate}
                </strong>
              </span>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 ml-1 text-[#059669]" strokeWidth={1.85} />
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
