import { useEffect, useMemo, useRef } from 'react';
import {
  Heart,
  Lock,
  PlusCircle,
  Scale,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import {
  findOptionSavingsTip,
  formatDroppedListDa,
  getOptionPricingBreakdown,
} from '../../engine';
import { BODY_TYPE_LABELS_DA, FUEL_TYPE_LABELS_DA } from '../../types/car';
import type {
  CriterionId,
  MarketMode,
  MatchResult,
  SelectedCriterion,
} from '../../types/criteria';
import { formatDkk, formatSavingsPct } from '../../utils/deepLinks';
import { CriterionIcon } from '../visuals';
import {
  CarDetailFooter,
  CarDetailHeroCard,
  CarDetailMarketLinks,
} from './CarDetailHero';
import {
  CarDetailEquipmentSection,
  CarDetailSpecsSection,
  CriterionVerdictBadge,
} from './CarDetailSections';

export interface CarDetailModalProps {
  match: MatchResult | null;
  marketMode: MarketMode;
  selectedCriteria?: readonly SelectedCriterion[];
  isFavorite: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  onClose: () => void;
  onToggleFavorite: (carId: string) => void;
  onToggleCompare: (carId: string) => void;
  onDropCriteria?: (criteriaIds: CriterionId[]) => void;
  onInspectAlternative?: (altMatch: MatchResult) => void;
}

export function CarDetailModal({
  match,
  marketMode,
  selectedCriteria,
  isFavorite,
  isCompared,
  canAddCompare,
  onClose,
  onToggleFavorite,
  onToggleCompare,
  onDropCriteria,
  onInspectAlternative,
}: CarDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!match) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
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

  const optionSavingsTip = useMemo(
    () => (match ? findOptionSavingsTip(match, { criteria: selectedCriteria }) : null),
    [match, selectedCriteria],
  );

  if (!match) {
    return null;
  }

  const { car } = match;
  const pricing = getOptionPricingBreakdown(match);
  const optionsTotalDkk = pricing.addedOptionsTotalDkk;
  const paidPackageCount = pricing.paidPackageCount;
  const tipDroppedDa = optionSavingsTip
    ? formatDroppedListDa(optionSavingsTip.criteriaDropped)
    : '';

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

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-6">
          <CarDetailHeroCard
            match={match}
            isCompared={isCompared}
            optionsTotalDkk={optionsTotalDkk}
          />

          {pricing.hasRequiredOptions && (
            <div className="rounded-[13px] border border-[#BAE6FD] bg-[#F0F9FF]/80 px-4 py-3.5 space-y-3">
              <div>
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
                      {match.priceBasis === 'new' ? 'dansk nypris' : 'let brugt 1–3 år'})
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
                        {pkg.priceDkk > 0 ? `+${formatDkk(pkg.priceDkk)}` : 'Inkl. i pakke'}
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
                    Estimeret brugtværdi for tilvalg (~50 % på pakker / ~75 % på træk) — konkret
                    udstyr varierer mellem brugte biler på markedet.
                  </p>
                )}
              </div>

              {optionSavingsTip && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5">
                  <div className="flex items-start gap-2 min-w-0">
                    <TrendingDown
                      className="h-4 w-4 shrink-0 text-[#059669] mt-0.5"
                      strokeWidth={2.2}
                    />
                    <p className="text-xs leading-relaxed text-[#065F46] text-pretty">
                      <strong className="font-bold">Tilvalgs-tip:</strong>{' '}
                      {optionSavingsTip.explanationDa}{' '}
                      <span className="font-semibold tabular-nums">
                        (ny pris ca.{' '}
                        {formatDkk(optionSavingsTip.alternativeMatch.effectivePriceDkk)},{' '}
                        {formatSavingsPct(optionSavingsTip.savingsPct)})
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {onDropCriteria && (
                      <button
                        type="button"
                        onClick={() => onDropCriteria(optionSavingsTip.criteriaDropped)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#A7F3D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#065F46] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Fravælg {tipDroppedDa}</span>
                      </button>
                    )}
                    {onInspectAlternative && (
                      <button
                        type="button"
                        onClick={() => onInspectAlternative(optionSavingsTip.alternativeMatch)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] bg-[#065F46] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#047857] transition-colors cursor-pointer"
                      >
                        <span>Vis uden tilvalg</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <CarDetailMarketLinks car={car} marketMode={marketMode} />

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
                        <CriterionIcon criterionId={res.criterionId} size={14} withBadge />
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
                      <CriterionVerdictBadge status={res.status} detailDa={res.detailDa} />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {car.highlightsDa.length > 0 && (
            <section>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A] mb-2.5">
                <Sparkles className="h-4 w-4 text-[#059669]" strokeWidth={1.9} />
                <span>Styrker & bemærkninger for denne variant</span>
              </h3>
              <ul className="space-y-1.5 rounded-[13px] border border-slate-200/80 bg-[#F8FAFC] p-3.5">
                {car.highlightsDa.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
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

          <CarDetailSpecsSection car={car} />
          <CarDetailEquipmentSection car={car} />
          <CarDetailFooter car={car} />
        </div>
      </div>
    </div>
  );
}
