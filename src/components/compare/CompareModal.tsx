import { useEffect, useRef } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ExternalLink,
  Lock,
  PlusCircle,
  Scale,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import { getOptionPricingBreakdown } from '../../engine';
import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
} from '../../types/car';
import type {
  CriterionStatus,
  MarketMode,
  MatchResult,
  SelectedCriterion,
} from '../../types/criteria';
import {
  buildBilbasenUrl,
  formatDkk,
  formatNumberDa,
} from '../../utils/deepLinks';
import {
  CarSilhouette,
  CriterionIcon,
  extractCarVisualProps,
} from '../visuals';

export interface CompareModalProps {
  open: boolean;
  items: MatchResult[];
  selectedCriteria: SelectedCriterion[];
  marketMode: MarketMode;
  onClose: () => void;
  onRemove: (carId: string) => void;
  onSelectCar: (match: MatchResult) => void;
}

interface SpecRowConfig {
  label: string;
  getValue: (m: MatchResult) => string;
  getNumeric?: (m: MatchResult) => number | null;
  better?: 'higher' | 'lower';
}

function getWinningIndices(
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

function StatusCell({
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

const SPEC_ROWS: SpecRowConfig[] = [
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

export function CompareModal({
  open,
  items,
  selectedCriteria,
  marketMode,
  onClose,
  onRemove,
  onSelectCar,
}: CompareModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open || items.length === 0) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B0F14]/55 backdrop-blur-[2px] p-0 sm:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[20px] sm:rounded-[20px] border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Obsidian Showroom Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#0B0F14] via-[#111824] to-[#161E2C] px-4 py-4 text-white sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]">
              <Scale className="h-4.5 w-4.5" strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <h2
                id="compare-modal-title"
                className="text-base font-bold tracking-[-0.015em] text-white"
              >
                Sammenligning side om side ({items.length})
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Grønne felter markerer stærkeste tal pr. række · priser inkl. valgte tilvalg
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Luk sammenligning"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        {/* MOBILE (< 640px) STACKED CARD-BASED COMPARISON — 0 horizontal overflow, 100% readable at 390px */}
        <div className="sm:hidden flex-1 overflow-y-auto px-4 py-4 space-y-5 bg-[#F3F5F8]">
          {/* Compact Car Header Strip */}
          <div className="space-y-2.5">
            {items.map((match) => {
              const pricing = getOptionPricingBreakdown(match);
              return (
                <div
                  key={match.car.id}
                  className="rounded-[14px] border border-slate-200 bg-white p-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 rounded-[10px] bg-[#F8FAFC] border border-slate-200/70 px-1.5 py-1">
                        <CarSilhouette
                          {...extractCarVisualProps(match.car)}
                          size="sm"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-medium text-slate-500">
                          {match.car.brand} · {match.car.year}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectCar(match);
                          }}
                          className="text-left text-sm font-bold text-[#0F172A] leading-snug"
                        >
                          {match.car.model}{' '}
                          <span className="font-medium text-slate-600">
                            {match.car.trim}
                          </span>
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                            ca. {formatDkk(match.effectivePriceDkk)}
                          </span>
                          {match.totalCount > 0 && (
                            <span className="rounded-full bg-[#0B0F14] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                              {match.fulfilledCount}/{match.totalCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(match.car.id)}
                      aria-label={`Fjern ${match.car.brand} ${match.car.model}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>

                  {pricing.hasRequiredOptions && (
                    <p className="mt-2 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-1 text-[11.5px] font-semibold text-[#0369A1] tabular-nums">
                      Kræver tilvalg (+{formatDkk(pricing.addedOptionsTotalDkk)}) ·
                      Basis {formatDkk(match.basePriceDkk)}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectCar(match);
                      }}
                      className="flex-1 min-h-[36px] rounded-[9px] border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A]"
                    >
                      Se detaljer
                    </button>
                    <a
                      href={buildBilbasenUrl(match.car, marketMode)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-[9px] bg-[#0B0F14] px-3 text-xs font-semibold text-white"
                    >
                      <span>Bilbasen</span>
                      <ExternalLink className="h-3 w-3 text-[#34D399]" strokeWidth={2} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Selected Criteria Rows */}
          {selectedCriteria.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
                Dine valgte kriterier ({selectedCriteria.length})
              </h3>
              {selectedCriteria.map((criterion) => {
                const def = CRITERIA_BY_ID[criterion.criterionId];
                return (
                  <div
                    key={criterion.criterionId}
                    className="rounded-[13px] border border-slate-200 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <CriterionIcon
                        criterionId={criterion.criterionId}
                        size={14}
                        withBadge
                      />
                      <span className="text-xs font-bold text-[#0F172A]">
                        {def?.labelDa ?? criterion.criterionId}
                      </span>
                      {criterion.mustHave && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#0B0F14] px-1.5 py-0.5 text-[10.5px] font-semibold text-white">
                          <Lock className="h-2.5 w-2.5" strokeWidth={2.2} />
                          Krav
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5 divide-y divide-slate-100">
                      {items.map((match) => {
                        const res = match.criterionResults.find(
                          (r) => r.criterionId === criterion.criterionId,
                        );
                        return (
                          <div
                            key={match.car.id}
                            className="flex flex-wrap items-center justify-between gap-2 pt-1.5 first:pt-0"
                          >
                            <span className="text-xs font-semibold text-slate-700">
                              {match.car.brand} {match.car.model}
                            </span>
                            {res ? (
                              <StatusCell
                                status={res.status}
                                detailDa={res.detailDa}
                              />
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Mobile Spec Rows */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
              Specifikationer & økonomi
            </h3>
            {SPEC_ROWS.map((row) => {
              const winners = getWinningIndices(items, row.getNumeric, row.better);
              return (
                <div
                  key={row.label}
                  className="rounded-[13px] border border-slate-200 bg-white p-3 space-y-1.5"
                >
                  <p className="text-xs font-bold text-slate-600">{row.label}</p>
                  <div className="space-y-1.5 divide-y divide-slate-100">
                    {items.map((match, idx) => {
                      const isWinner = winners.has(idx);
                      return (
                        <div
                          key={match.car.id}
                          className="flex items-baseline justify-between gap-3 pt-1.5 first:pt-0 text-xs tabular-nums"
                        >
                          <span className="font-medium text-slate-700 shrink-0">
                            {match.car.brand} {match.car.model}
                          </span>
                          <span
                            className={
                              isWinner
                                ? 'rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 font-bold text-[#065F46] text-right'
                                : 'text-[#0F172A] font-medium text-right'
                            }
                          >
                            {row.getValue(match)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TABLET & DESKTOP (>= 640px) SIDE-BY-SIDE TABLE WITH STICKY LEFT LABEL COLUMN */}
        <div className="hidden sm:flex flex-1 flex-col overflow-hidden">
          {items.length >= 3 && (
            <div className="lg:hidden flex items-center justify-end gap-1.5 border-b border-slate-100 bg-[#F8FAFC] px-4 py-1.5 text-xs font-semibold text-slate-600">
              <span>Scroll sidelæns for alle {items.length} biler</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#0F766E]" strokeWidth={2} />
            </div>
          )}

          <div className="flex-1 overflow-auto px-4 py-4 sm:px-6 sm:py-5">
            <div className="min-w-[680px]">
              <table className="w-full border-separate border-spacing-0 text-left text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 top-0 z-20 w-40 lg:w-48 border-b border-r border-slate-200 bg-white pb-4 pr-3 align-bottom text-xs font-bold uppercase tracking-wider text-slate-600">
                      Model & match
                    </th>
                    {items.map((match) => {
                      const pricing = getOptionPricingBreakdown(match);
                      return (
                        <th
                          key={match.car.id}
                          className="sticky top-0 z-10 min-w-[205px] border-b border-slate-200 bg-white pb-4 px-2.5 align-top"
                        >
                          <div className="rounded-[13px] border border-slate-200 bg-[#F8FAFC] p-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11.5px] font-medium text-slate-500">
                                  {match.car.brand} · {match.car.year}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectCar(match);
                                  }}
                                  className="text-left text-[15px] font-bold tracking-tight text-[#0F172A] hover:text-[#0F766E] transition-colors cursor-pointer"
                                >
                                  {match.car.model}
                                </button>
                                <p className="text-xs text-slate-600 truncate">
                                  {match.car.trim}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemove(match.car.id)}
                                aria-label={`Fjern ${match.car.brand} ${match.car.model}`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 hover:text-[#0F172A] transition-colors cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" strokeWidth={2} />
                              </button>
                            </div>

                            <div className="my-2 flex justify-center rounded-[10px] bg-white border border-slate-200/70 py-1.5">
                              <CarSilhouette
                                {...extractCarVisualProps(match.car)}
                                size="sm"
                              />
                            </div>

                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-base font-bold tracking-tight text-[#0F172A] tabular-nums">
                                {formatDkk(match.effectivePriceDkk)}
                              </span>
                              {match.totalCount > 0 && (
                                <span className="inline-flex items-center rounded-full bg-[#0B0F14] px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                                  {match.fulfilledCount} af {match.totalCount}
                                </span>
                              )}
                            </div>

                            {pricing.hasRequiredOptions && (
                              <div className="mt-1.5 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-1.5 text-[11.5px] text-[#0369A1] tabular-nums">
                                <p className="font-bold">
                                  Kræver tilvalg (+
                                  {formatDkk(pricing.addedOptionsTotalDkk)})
                                </p>
                                <p className="text-slate-600 truncate">
                                  Basis {formatDkk(match.basePriceDkk)} +{' '}
                                  {pricing.addedOptions
                                    .map((o) => o.labelDa)
                                    .join(', ')}
                                </p>
                              </div>
                            )}

                            <div className="mt-2.5 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onSelectCar(match);
                                }}
                                className="flex-1 min-h-[34px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
                              >
                                Detaljer
                              </button>
                              <a
                                href={buildBilbasenUrl(match.car, marketMode)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0B0F14] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1E293B] transition-colors"
                              >
                                <span>Bilbasen</span>
                                <ExternalLink
                                  className="h-3 w-3 text-[#34D399]"
                                  strokeWidth={2}
                                />
                              </a>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {selectedCriteria.length > 0 && (
                    <>
                      <tr>
                        <td
                          colSpan={items.length + 1}
                          className="bg-[#F3F5F8] px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-700"
                        >
                          Dine valgte kriterier ({selectedCriteria.length})
                        </td>
                      </tr>
                      {selectedCriteria.map((criterion) => {
                        const def = CRITERIA_BY_ID[criterion.criterionId];
                        return (
                          <tr
                            key={criterion.criterionId}
                            className="hover:bg-[#F8FAFC]"
                          >
                            <td className="sticky left-0 z-10 border-r border-slate-200/80 bg-white py-3 pr-3 align-top">
                              <div className="flex items-center gap-2">
                                <CriterionIcon
                                  criterionId={criterion.criterionId}
                                  size={14}
                                  withBadge
                                />
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold text-[#0F172A]">
                                    {def?.labelDa ?? criterion.criterionId}
                                  </span>
                                  {criterion.mustHave && (
                                    <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-[#0B0F14] px-1.5 py-0.5 text-[10.5px] font-semibold text-white">
                                      <Lock className="h-2.5 w-2.5" strokeWidth={2.2} />
                                      Krav
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            {items.map((match) => {
                              const res = match.criterionResults.find(
                                (r) => r.criterionId === criterion.criterionId,
                              );
                              return (
                                <td
                                  key={match.car.id}
                                  className="px-3 py-3 align-top"
                                >
                                  {res ? (
                                    <StatusCell
                                      status={res.status}
                                      detailDa={res.detailDa}
                                    />
                                  ) : (
                                    <span className="text-xs text-slate-400">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </>
                  )}

                  <tr>
                    <td
                      colSpan={items.length + 1}
                      className="bg-[#F3F5F8] px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-700"
                    >
                      Specifikationer & økonomi
                    </td>
                  </tr>
                  {SPEC_ROWS.map((row) => {
                    const winners = getWinningIndices(
                      items,
                      row.getNumeric,
                      row.better,
                    );
                    return (
                      <tr key={row.label} className="hover:bg-[#F8FAFC]">
                        <td className="sticky left-0 z-10 border-r border-slate-200/80 bg-white py-3 pr-3 text-xs font-semibold text-slate-700">
                          {row.label}
                        </td>
                        {items.map((match, idx) => {
                          const isWinner = winners.has(idx);
                          return (
                            <td
                              key={match.car.id}
                              className="px-3 py-3 tabular-nums text-xs"
                            >
                              <span
                                className={
                                  isWinner
                                    ? 'inline-flex items-center rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 font-bold text-[#065F46]'
                                    : 'text-[#0F172A] font-medium'
                                }
                              >
                                {row.getValue(match)}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
