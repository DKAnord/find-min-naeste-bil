import { useEffect } from 'react';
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
  extractCarVisualProps,
} from '../visuals/CarSilhouette';
import { MatchScoreRing } from '../visuals/MatchScoreRing';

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
      <span className="inline-flex items-center gap-1 rounded-full bg-met-bg px-2.5 py-0.5 text-xs font-medium text-met-ink">
        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <span>{detailDa}</span>
      </span>
    );
  }
  if (status === 'met_via_option') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-option-bg px-2.5 py-0.5 text-xs font-medium text-option-ink">
        <PlusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
        <span>{detailDa}</span>
      </span>
    );
  }
  if (status === 'near_miss') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-bg px-2.5 py-0.5 text-xs font-medium text-amber-ink">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
        <span>{detailDa}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-missed-bg px-2.5 py-0.5 text-xs font-medium text-missed-ink">
      <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span>{detailDa}</span>
    </span>
  );
}

function SpecItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-border-subtle bg-canvas px-3 py-2.5">
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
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
  useEffect(() => {
    if (!match) return;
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
    };
  }, [match, onClose]);

  if (!match) {
    return null;
  }

  const { car } = match;
  const links = getCarExternalLinks(car, marketMode);
  const pricing = getOptionPricingBreakdown(match);
  const optionsTotalDkk = pricing.addedOptionsTotalDkk;

  // Partition equipment into Standard / Tilvalg / Ikke tilgængelig
  const standardEquipment: Array<{ label: string; note?: string }> = [];
  const optionalEquipment: Array<{
    label: string;
    priceDkk?: number;
    note?: string;
  }> = [];
  const unavailableEquipment: Array<{ label: string; note?: string }> = [];

  for (const def of BOOLEAN_FEATURE_DEFS) {
    const avail = car.features[def.featureKey];
    if (avail?.status === 'standard') {
      standardEquipment.push({ label: def.labelDa, note: avail.noteDa });
    } else if (avail?.status === 'optional') {
      optionalEquipment.push({
        label: def.labelDa,
        priceDkk: avail.optionPriceDkk,
        note: avail.noteDa,
      });
    } else {
      // Only show unavailable items if explicitly annotated or relevant to fuel type
      const fuelRelevant =
        !def.relevantFuels || def.relevantFuels.includes(car.fuelType);
      if (avail?.noteDa || fuelRelevant) {
        unavailableEquipment.push({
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
      className="fixed inset-0 z-50 flex justify-end bg-ink/40"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl border-l border-border-subtle"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top sticky header */}
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface/95 backdrop-blur-md px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted">
              {car.brand} · {car.year} · {FUEL_TYPE_LABELS_DA[car.fuelType]} ·{' '}
              {BODY_TYPE_LABELS_DA[car.bodyType]}
            </p>
            <h2
              id="car-detail-title"
              className="truncate text-lg font-semibold tracking-tight text-ink"
            >
              {car.brand} {car.model}{' '}
              <span className="font-normal text-ink-secondary">{car.trim}</span>
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(car.id)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Fjern fra favoritter' : 'Gem som favorit'}
              className={`flex h-10 w-10 items-center justify-center rounded-[10px] border transition-colors ${
                isFavorite
                  ? 'border-missed-ink/20 bg-missed-bg text-missed-ink'
                  : 'border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              <Heart
                className="h-4.5 w-4.5"
                strokeWidth={1.75}
                fill={isFavorite ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(car.id)}
              disabled={!isCompared && !canAddCompare}
              aria-pressed={isCompared}
              className={`inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-medium transition-colors ${
                isCompared
                  ? 'border-spruce-700 bg-spruce-50 text-spruce-700'
                  : !canAddCompare
                    ? 'border-border-subtle bg-surface-subtle text-ink-muted cursor-not-allowed'
                    : 'border-border-subtle bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              <Scale className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">
                {isCompared ? 'I sammenligning' : 'Sammenlign'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Luk detaljer"
              className="flex h-10 w-10 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
          {/* Showroom silhouette + price summary */}
          <div className="rounded-[14px] border border-border-subtle bg-canvas p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex flex-col items-center sm:items-start">
                <CarSilhouette
                  {...extractCarVisualProps(car)}
                  size="lg"
                  selected={isCompared}
                  label={`${car.brand} ${car.model} ${car.trim}`}
                />
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                  {car.features.sunroofOpenable?.status === 'standard' && (
                    <span className="rounded-full bg-met-bg px-2 py-0.5 font-medium text-met-ink">
                      Åbent soltag standard
                    </span>
                  )}
                  {car.features.sunroofOpenable?.status === 'optional' && (
                    <span className="rounded-full bg-option-bg px-2 py-0.5 font-medium text-option-ink">
                      Åbent soltag som tilvalg
                    </span>
                  )}
                  {car.features.sunroofOpenable?.status !== 'standard' &&
                    car.features.sunroofOpenable?.status !== 'optional' &&
                    car.features.panoramicFixedGlass?.status === 'standard' && (
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 font-medium text-ink-secondary">
                        Fast panoramaglastag
                      </span>
                    )}
                </div>
              </div>

              <div className="flex flex-col sm:items-end text-left sm:text-right">
                <span className="text-xs font-medium text-ink-muted">
                  {match.priceBasis === 'new'
                    ? 'Estimeret dansk nypris'
                    : 'Estimeret brugtpris (1–3 år)'}
                </span>
                <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink tabular-nums">
                  ca. {formatDkk(match.effectivePriceDkk)}
                </p>

                {optionsTotalDkk > 0 && (
                  <p className="mt-1 text-xs font-medium text-option-ink tabular-nums">
                    Basis {formatDkk(match.basePriceDkk)} +{' '}
                    {formatDkk(optionsTotalDkk)} i tilvalg
                  </p>
                )}

                {car.priceNewDkk !== null &&
                  car.priceUsed1To3YrDkk !== null && (
                    <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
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
                      size="md"
                    />
                    <div className="text-left text-xs text-ink-secondary">
                      <p className="font-semibold text-ink tabular-nums">
                        {match.fulfilledCount} af {match.totalCount} kriterier
                      </p>
                      {match.nearMissCount > 0 && (
                        <p className="text-[11px] text-amber-ink tabular-nums">
                          +{match.nearMissCount} tæt på
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {match.addedOptions.length > 0 && (
              <div className="mt-4 rounded-[11px] border border-option-ink/20 bg-option-bg/65 px-3.5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-option-ink">
                    <PlusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>
                      Kræver tilvalg for at opfylde dine krav ({match.addedOptions.length})
                    </span>
                  </span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-option-ink tabular-nums">
                    +{formatDkk(optionsTotalDkk)} i tilvalg
                  </span>
                </div>

                <dl className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex items-baseline justify-between gap-3 text-ink-secondary">
                    <dt>
                      Basispris (
                      {match.priceBasis === 'new'
                        ? 'dansk nypris'
                        : 'let brugt 1–3 år'}
                      )
                    </dt>
                    <dd className="font-medium text-ink">
                      {formatDkk(match.basePriceDkk)}
                    </dd>
                  </div>

                  {match.addedOptions.map((opt) => (
                    <div
                      key={opt.criterionId}
                      className="flex items-baseline justify-between gap-3 text-option-ink"
                    >
                      <dt className="min-w-0">
                        + <span className="font-medium">{opt.labelDa}</span>
                        {opt.noteDa && (
                          <span className="text-option-ink/80">
                            {' '}
                            · {opt.noteDa}
                          </span>
                        )}
                      </dt>
                      <dd className="shrink-0 font-semibold">
                        {opt.priceDkk > 0
                          ? `+${formatDkk(opt.priceDkk)}`
                          : 'Inkl. i pakke'}
                      </dd>
                    </div>
                  ))}

                  <div className="flex items-baseline justify-between gap-3 border-t border-option-ink/15 pt-2 font-semibold text-ink">
                    <dt>Samlet ca.-pris inkl. tilvalg</dt>
                    <dd className="text-sm text-option-ink">
                      ca. {formatDkk(match.effectivePriceDkk)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {/* Direct Danish marketplace deep links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2.5">
              Se rigtige biler til salg i Danmark nu
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a
                href={links.bilbasenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-spruce-700 px-4 text-sm font-medium text-white hover:bg-spruce-600 transition-colors"
              >
                <span>Søg på Bilbasen</span>
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
              </a>
              <a
                href={links.biltorvetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
              >
                <span>Søg på Biltorvet</span>
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
              </a>
              <a
                href={links.importerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-border-subtle bg-canvas px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors"
              >
                <span>Dansk prisliste</span>
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
              </a>
            </div>
          </div>

          {/* Criterion-by-criterion evaluation */}
          {match.criterionResults.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-ink mb-2.5">
                Gennemgang af dine {match.totalCount} kriterier
              </h3>
              <div className="divide-y divide-border-subtle rounded-[12px] border border-border-subtle bg-surface">
                {match.criterionResults.map((res) => {
                  const def = CRITERIA_BY_ID[res.criterionId];
                  return (
                    <div
                      key={res.criterionId}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-medium text-ink">
                          {def?.labelDa ?? res.criterionId}
                        </span>
                        {res.mustHave && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-spruce-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            <Lock className="h-2.5 w-2.5" strokeWidth={2} />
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
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-2.5">
                <Sparkles className="h-4 w-4 text-spruce-700" strokeWidth={1.75} />
                <span>Styrker & bemærkninger for denne variant</span>
              </h3>
              <ul className="space-y-1.5 rounded-[12px] border border-border-subtle bg-canvas p-3.5">
                {car.highlightsDa.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-ink-secondary"
                  >
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-spruce-700"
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
            <h3 className="text-sm font-semibold text-ink">
              Verificerede danske specifikationer
            </h3>

            {/* Energy / Drivetrain */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {isElectricOrPhev ? (
                  <BatteryCharging className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Fuel className="h-3.5 w-3.5" strokeWidth={1.75} />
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

            {/* Space & practicality */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Package className="h-3.5 w-3.5" strokeWidth={1.75} />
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

            {/* Performance & warranty */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Gauge className="h-3.5 w-3.5" strokeWidth={1.75} />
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

          {/* Full Equipment Breakdown */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Car className="h-4 w-4 text-spruce-700" strokeWidth={1.75} />
              <span>Udstyrsoversigt for {car.trim}</span>
            </h3>

            {standardEquipment.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-met-ink mb-1.5">
                  Standardudstyr ({standardEquipment.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {standardEquipment.map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1 rounded-full bg-met-bg px-2.5 py-1 text-xs font-medium text-met-ink"
                    >
                      <Check className="h-3 w-3 shrink-0" strokeWidth={2} />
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
                <p className="text-xs font-semibold text-option-ink mb-1.5">
                  Tilvalg / udstyrspakker ({optionalEquipment.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {optionalEquipment.map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1 rounded-full bg-option-bg px-2.5 py-1 text-xs font-medium text-option-ink tabular-nums"
                    >
                      <PlusCircle className="h-3 w-3 shrink-0" strokeWidth={1.9} />
                      <span>{item.label}</span>
                      {item.priceDkk !== undefined && item.priceDkk > 0 && (
                        <span className="font-semibold">
                          +{formatDkk(item.priceDkk)}
                        </span>
                      )}
                      {item.note && (
                        <span className="opacity-75">· {item.note}</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {unavailableEquipment.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-ink-muted mb-1.5">
                  Ikke tilgængelig på denne variant ({unavailableEquipment.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {unavailableEquipment.map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-canvas px-2.5 py-1 text-xs text-ink-muted"
                    >
                      <X className="h-3 w-3 shrink-0 opacity-70" strokeWidth={2} />
                      <span>{item.label}</span>
                      {item.note && (
                        <span className="font-medium text-amber-ink">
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
          <footer className="rounded-[12px] border border-border-subtle bg-surface-subtle/70 p-3.5 text-xs text-ink-secondary space-y-1">
            <p className="flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 text-ink-muted mt-0.5" strokeWidth={1.75} />
              <span>{car.priceNoteDa}</span>
            </p>
            <p className="flex items-center gap-2 text-ink-muted pl-6">
              <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>
                Data & danske priser sidst verificeret:{' '}
                <strong className="font-medium text-ink-secondary tabular-nums">
                  {car.dataVerifiedDate}
                </strong>
              </span>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 ml-1" strokeWidth={1.75} />
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
