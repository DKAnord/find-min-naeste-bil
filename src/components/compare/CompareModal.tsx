import { useEffect } from 'react';
import {
  AlertCircle,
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
  // Don't highlight if every car is tied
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
      <div className="inline-flex items-start gap-1.5 rounded-lg bg-met-bg px-2.5 py-1 text-xs font-medium text-met-ink">
        <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={2} />
        <span>{detailDa}</span>
      </div>
    );
  }
  if (status === 'met_via_option') {
    return (
      <div className="inline-flex items-start gap-1.5 rounded-lg bg-option-bg px-2.5 py-1 text-xs font-medium text-option-ink">
        <PlusCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={1.9} />
        <span>{detailDa}</span>
      </div>
    );
  }
  if (status === 'near_miss') {
    return (
      <div className="inline-flex items-start gap-1.5 rounded-lg bg-amber-bg px-2.5 py-1 text-xs font-medium text-amber-ink">
        <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={1.9} />
        <span>{detailDa}</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-start gap-1.5 rounded-lg bg-missed-bg px-2.5 py-1 text-xs font-medium text-missed-ink">
      <X className="h-3.5 w-3.5 mt-0.5 shrink-0" strokeWidth={2} />
      <span>{detailDa}</span>
    </div>
  );
}

const SPEC_ROWS: SpecRowConfig[] = [
  {
    label: 'Estimeret pris (inkl. valgte tilvalg)',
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
    label: 'Realistisk dansk rækkevidde',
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
    label: 'Bagagerum (standard / maks.)',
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
  useEffect(() => {
    if (!open) return;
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[20px] sm:rounded-[18px] border border-border-subtle bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-spruce-50 text-spruce-700">
              <Scale className="h-4.5 w-4.5" strokeWidth={1.75} />
            </div>
            <div>
              <h2
                id="compare-modal-title"
                className="text-base font-semibold tracking-tight text-ink"
              >
                Sammenligning side om side
              </h2>
              <p className="text-xs text-ink-muted">
                Grønne felter markerer stærkeste tal pr. række · priser inkl. nødvendige tilvalg
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Luk sammenligning"
            className="flex h-10 w-10 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable table body */}
        <div className="overflow-auto px-4 py-4 sm:px-6 sm:py-5">
          <div className="min-w-[640px]">
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr>
                  <th className="sticky top-0 z-10 w-52 border-b border-border-subtle bg-surface pb-4 pr-4 align-bottom text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Model & match
                  </th>
                  {items.map((match) => (
                    <th
                      key={match.car.id}
                      className="sticky top-0 z-10 border-b border-border-subtle bg-surface pb-4 px-3 align-top"
                    >
                      <div className="rounded-[12px] border border-border-subtle bg-canvas p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-ink-muted">
                              {match.car.brand} · {match.car.year}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectCar(match);
                              }}
                              className="text-left text-base font-semibold tracking-tight text-ink hover:text-spruce-700 transition-colors"
                            >
                              {match.car.model}
                            </button>
                            <p className="text-xs text-ink-secondary truncate">
                              {match.car.trim}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(match.car.id)}
                            aria-label={`Fjern ${match.car.brand} ${match.car.model}`}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>

                        <div className="mt-3 flex items-baseline justify-between gap-2">
                          <span className="text-lg font-semibold tracking-tight text-ink tabular-nums">
                            {formatDkk(match.effectivePriceDkk)}
                          </span>
                          {match.totalCount > 0 && (
                            <span className="inline-flex items-center rounded-full bg-spruce-700 px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
                              {match.fulfilledCount} af {match.totalCount}
                            </span>
                          )}
                        </div>

                        {match.addedOptions.length > 0 && (
                          <div className="mt-1.5 rounded-lg border border-option-ink/15 bg-option-bg/70 px-2 py-1.5 text-[11px] text-option-ink tabular-nums">
                            <p className="font-semibold">
                              Kræver tilvalg (+
                              {formatDkk(
                                getOptionPricingBreakdown(match)
                                  .addedOptionsTotalDkk,
                              )}
                              )
                            </p>
                            <p className="text-option-ink/80 truncate">
                              Basis {formatDkk(match.basePriceDkk)} +{' '}
                              {match.addedOptions
                                .map((o) => o.labelDa)
                                .join(', ')}
                            </p>
                          </div>
                        )}

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectCar(match);
                            }}
                            className="flex-1 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle transition-colors"
                          >
                            Se detaljer
                          </button>
                          <a
                            href={buildBilbasenUrl(match.car, marketMode)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-spruce-50 px-2.5 py-1.5 text-xs font-medium text-spruce-700 hover:bg-spruce-100 transition-colors"
                          >
                            <span>Bilbasen</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                          </a>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border-subtle">
                {/* Selected criteria comparison section */}
                {selectedCriteria.length > 0 && (
                  <>
                    <tr>
                      <td
                        colSpan={items.length + 1}
                        className="bg-surface-subtle/70 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        Dine valgte kriterier ({selectedCriteria.length})
                      </td>
                    </tr>
                    {selectedCriteria.map((criterion) => {
                      const def = CRITERIA_BY_ID[criterion.criterionId];
                      return (
                        <tr key={criterion.criterionId} className="hover:bg-canvas/60">
                          <td className="py-3 pr-4 align-top">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-ink">
                                {def?.labelDa ?? criterion.criterionId}
                              </span>
                              {criterion.mustHave && (
                                <span
                                  title="Krav (skal være opfyldt)"
                                  className="inline-flex items-center gap-0.5 rounded bg-spruce-700 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                                >
                                  <Lock className="h-2.5 w-2.5" strokeWidth={2} />
                                  Krav
                                </span>
                              )}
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
                                  <span className="text-xs text-ink-muted">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </>
                )}

                {/* Technical specs comparison */}
                <tr>
                  <td
                    colSpan={items.length + 1}
                    className="bg-surface-subtle/70 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary"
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
                    <tr key={row.label} className="hover:bg-canvas/60">
                      <td className="py-3 pr-4 text-xs font-medium text-ink-secondary">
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
                                  ? 'inline-flex items-center rounded-md bg-met-bg px-2 py-0.5 font-semibold text-met-ink'
                                  : 'text-ink'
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
  );
}
