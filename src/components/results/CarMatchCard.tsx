import { useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Heart,
  Info,
  Lock,
  PlusCircle,
  Scale,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import { getOptionPricingBreakdown, isCriterionFulfilled } from '../../engine';
import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
} from '../../types/car';
import type {
  CompromiseSuggestion,
  CriterionResult,
  MarketMode,
  MatchResult,
} from '../../types/criteria';
import {
  buildBilbasenUrl,
  formatCriterionInlineDa,
  formatDkk,
  formatSavingsPct,
} from '../../utils/deepLinks';
import {
  CarSilhouette,
  ChargeMeter,
  CriterionIcon,
  MatchScoreRing,
  RangeMeter,
  SpecMeter,
  TowMeter,
  TrunkMeter,
  extractCarVisualProps,
} from '../visuals';

export interface CarMatchCardProps {
  match: MatchResult;
  marketMode: MarketMode;
  rank?: number;
  isTopMatch?: boolean;
  isFavorite: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  highlighted?: boolean;
  /** Optional inline smart-compromise tip for top cards when a unique cheaper alternative exists. */
  cardCompromise?: CompromiseSuggestion | null;
  /** Cheapest car in the highest fulfilled tier (used for "afdækkende søgning" savings line). */
  cheapestTopMatch?: MatchResult | null;
  /** Minimum % threshold to highlight a savings line as a "Smart kompromis". */
  compromiseMinSavingsPct?: number;
  onOpenDetail: (match: MatchResult) => void;
  onToggleFavorite: (carId: string) => void;
  onToggleCompare: (carId: string) => void;
  onInspectCompromise?: (compromise: CompromiseSuggestion) => void;
  onComparePair?: (baseCarId: string, altCarId: string) => void;
}

const FUEL_BADGE_STYLES: Record<string, string> = {
  el: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]/80',
  phev: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]/85',
  hybrid: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]/85',
  benzin: 'bg-[#F0F9FF] text-[#0369A1] border border-[#BAE6FD]/80',
  diesel: 'bg-slate-100 text-slate-700 border border-slate-200',
};

function CriterionPill({ result }: { result: CriterionResult }) {
  const def = CRITERIA_BY_ID[result.criterionId];
  const shortLabel = def?.shortLabelDa ?? result.criterionId;

  if (result.status === 'met') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0]/70 bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-medium text-[#065F46]"
      >
        <CriterionIcon criterionId={result.criterionId} size={13} tone="current" />
        <span>{shortLabel}</span>
        {result.mustHave ? (
          <Lock className="h-3 w-3 shrink-0 opacity-75" strokeWidth={2} />
        ) : (
          <Check className="h-3 w-3 shrink-0 text-[#059669]" strokeWidth={2.3} />
        )}
      </span>
    );
  }

  if (result.status === 'met_via_option') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#BAE6FD]/90 bg-[#F0F9FF] px-2.5 py-0.5 text-xs font-medium text-[#0369A1]"
      >
        <CriterionIcon criterionId={result.criterionId} size={13} tone="current" />
        <span>{shortLabel}</span>
        <PlusCircle className="h-3 w-3 shrink-0 opacity-85" strokeWidth={2.1} />
      </span>
    );
  }

  if (result.status === 'near_miss') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#FDBA74]/80 bg-[#FFF7ED] px-2.5 py-0.5 text-xs font-medium text-[#9A3412]"
      >
        <CriterionIcon criterionId={result.criterionId} size={13} tone="current" />
        <span>{shortLabel}:</span>
        <span className="font-normal">{result.detailDa}</span>
        <AlertCircle className="h-3 w-3 shrink-0 opacity-80" strokeWidth={2} />
      </span>
    );
  }

  return (
    <span
      title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600"
    >
      <CriterionIcon criterionId={result.criterionId} size={13} tone="current" className="opacity-65" />
      <span className="line-through decoration-slate-400">{shortLabel}</span>
      <X className="h-3 w-3 shrink-0 text-rose-600/75" strokeWidth={2} />
    </span>
  );
}

export function CarMatchCard({
  match,
  marketMode,
  rank,
  isTopMatch,
  isFavorite,
  isCompared,
  canAddCompare,
  highlighted = false,
  cardCompromise,
  cheapestTopMatch = null,
  compromiseMinSavingsPct = 10,
  onOpenDetail,
  onToggleFavorite,
  onToggleCompare,
  onInspectCompromise,
  onComparePair,
}: CarMatchCardProps) {
  const [showAllPills, setShowAllPills] = useState(false);
  const { car } = match;
  const bilbasenUrl = buildBilbasenUrl(car, marketMode);

  const pricing = getOptionPricingBreakdown(match);
  const paidPackageCount = pricing.paidPackageCount;

  const maxVisiblePills = 8;
  const visibleResults = showAllPills
    ? match.criterionResults
    : match.criterionResults.slice(0, maxVisiblePills);
  const hiddenCount = Math.max(0, match.criterionResults.length - maxVisiblePills);

  const showTopMatchBadge =
    isTopMatch !== undefined ? isTopMatch : rank === 1 && match.totalCount > 0;
  const isSameCarTip =
    cardCompromise?.alternativeMatch.car.id === match.car.id;
  const droppedLabels = cardCompromise
    ? cardCompromise.criteriaDropped
        .map((id) => formatCriterionInlineDa(CRITERIA_BY_ID[id]?.shortLabelDa ?? id))
        .join(' og ')
    : '';

  // "Afdækkende søgning" savings insight vs. cheapestTopMatch
  const exploratorySavings = (() => {
    if (
      !cheapestTopMatch ||
      match.totalCount < 2 ||
      match.fulfilledCount >= cheapestTopMatch.fulfilledCount
    ) {
      return null;
    }
    const savingsDkk = cheapestTopMatch.effectivePriceDkk - match.effectivePriceDkk;
    if (savingsDkk < 5000 || cheapestTopMatch.effectivePriceDkk <= 0) {
      return null;
    }
    const savingsPct = (savingsDkk / cheapestTopMatch.effectivePriceDkk) * 100;

    const baseFulfilled = new Set(
      cheapestTopMatch.criterionResults
        .filter((cr) => isCriterionFulfilled(cr.status))
        .map((cr) => cr.criterionId),
    );
    const missingFromBase = match.criterionResults
      .filter(
        (cr) => baseFulfilled.has(cr.criterionId) && !isCriterionFulfilled(cr.status),
      )
      .map((cr) => CRITERIA_BY_ID[cr.criterionId]?.shortLabelDa ?? cr.criterionId);

    const missingFallback =
      missingFromBase.length > 0
        ? missingFromBase
        : match.criterionResults
            .filter((cr) => !isCriterionFulfilled(cr.status))
            .map((cr) => CRITERIA_BY_ID[cr.criterionId]?.shortLabelDa ?? cr.criterionId);

    const benchmarkLabel =
      cheapestTopMatch.fulfilledCount === cheapestTopMatch.totalCount
        ? `den billigste bil med alle ${cheapestTopMatch.totalCount}`
        : `billigste ${cheapestTopMatch.fulfilledCount} af ${cheapestTopMatch.totalCount}-match`;

    return {
      savingsDkk,
      savingsPct,
      benchmarkLabel,
      benchmarkShort:
        cheapestTopMatch.fulfilledCount === cheapestTopMatch.totalCount
          ? `billigste ${cheapestTopMatch.totalCount}/${cheapestTopMatch.totalCount}`
          : `billigste ${cheapestTopMatch.fulfilledCount}/${cheapestTopMatch.totalCount}`,
      missingLabels: missingFallback.slice(0, 3),
      extraMissingCount: Math.max(0, missingFallback.length - 3),
      isStrongCompromise: savingsPct >= compromiseMinSavingsPct - 1e-6,
    };
  })();

  return (
    <article
      id={`car-card-${car.id}`}
      className={`scroll-mt-24 group rounded-[18px] border bg-white transition-all duration-200 hover:-translate-y-0.5 ${
        highlighted
          ? 'border-[#059669] ring-2 ring-[#10B981]/25 shadow-[0_14px_34px_rgba(5,150,105,0.14)]'
          : isCompared
            ? 'border-[#0F766E]/70 ring-1 ring-[#0F766E]/20 shadow-[0_8px_24px_rgba(15,23,42,0.07)]'
            : 'border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)]'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* Top Row: Showroom Pedestal Silhouette + Identity + Bold Price + Score Ring */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => onOpenDetail(match)}
              aria-label={`Åbn detaljer for ${car.brand} ${car.model} ${car.trim}`}
              className="flex shrink-0 items-center justify-center rounded-[14px] border border-slate-200/70 bg-gradient-to-b from-[#F8FAFC] to-[#EEF2F6] px-3 py-2 hover:border-slate-300 transition-colors cursor-pointer"
            >
              <CarSilhouette
                {...extractCarVisualProps(car)}
                size="md"
                selected={isCompared || highlighted}
                interactive
              />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                {showTopMatchBadge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white">
                    <Sparkles className="h-3 w-3 text-[#34D399]" strokeWidth={2.2} />
                    <span>Bedste match</span>
                  </span>
                )}
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${
                    FUEL_BADGE_STYLES[car.fuelType] ??
                    'bg-slate-100 text-slate-700'
                  }`}
                >
                  {FUEL_TYPE_LABELS_DA[car.fuelType]}
                </span>
                <span className="text-xs font-medium text-slate-600">
                  {BODY_TYPE_LABELS_DA[car.bodyType]} · {car.year}
                </span>
                {car.drivetrain === 'awd' && (
                  <span className="rounded-full bg-slate-100 border border-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    AWD
                  </span>
                )}
                {pricing.hasRequiredOptions && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-0.5 text-[11px] font-semibold text-[#0369A1]">
                    <PlusCircle className="h-3 w-3 shrink-0" strokeWidth={2.1} />
                    <span>Kræver tilvalg</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenDetail(match)}
                className="text-left group/title cursor-pointer"
              >
                <h3 className="text-[17.5px] font-bold tracking-[-0.02em] text-[#0F172A] group-hover/title:text-[#0F766E] transition-colors">
                  {car.brand} {car.model}
                </h3>
                <p className="text-[13.5px] font-medium text-slate-700">
                  {car.trim}
                  <span className="text-slate-500 font-normal">
                    {' '}
                    · {car.powerHp} hk · {DRIVETRAIN_LABELS_DA[car.drivetrain]} ·{' '}
                    {car.warrantyYears} års garanti
                  </span>
                </p>
              </button>
            </div>
          </div>

          {/* Right: Bold Display Price + Animated MatchScoreRing */}
          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
            <div className="text-left sm:text-right">
              <span className="text-[21px] font-bold tracking-[-0.025em] text-[#0F172A] tabular-nums">
                ca. {formatDkk(match.effectivePriceDkk)}
              </span>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                {match.priceBasis === 'new'
                  ? pricing.hasRequiredOptions
                    ? 'Ny bil · inkl. tilvalg'
                    : 'Ny bil'
                  : pricing.hasRequiredOptions
                    ? 'Let brugt (1–3 år) · inkl. tilvalg'
                    : 'Let brugt (1–3 år)'}
              </p>
            </div>

            {match.totalCount > 0 && (
              <MatchScoreRing
                fulfilled={match.fulfilledCount}
                total={match.totalCount}
                nearMiss={match.nearMissCount}
                size="md"
              />
            )}
          </div>
        </div>

        {/* Spec Meters Strip (all 4 aligned via SpecMeter compact) */}
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-[12px] border border-slate-200/75 bg-[#F8FAFC] px-3.5 py-3 lg:grid-cols-4">
          <RangeMeter
            wltpRangeKm={car.wltpRangeKm}
            realWorldRangeKm={car.realWorldRangeKm}
            fuelConsumptionKmL={car.fuelConsumptionKmL}
            compact
          />
          {car.dcChargeKw !== undefined || car.acChargeKw !== undefined ? (
            <ChargeMeter
              dcChargeKw={car.dcChargeKw}
              dc10to80Min={car.dc10to80Min}
              acChargeKw={car.acChargeKw}
              compact
            />
          ) : (
            <SpecMeter
              label="Garanti (DK)"
              valueText={`${car.warrantyYears} år`}
              ratio={car.warrantyYears / 7}
              tone={car.warrantyYears >= 5 ? 'emerald' : 'spruce'}
              compact
            />
          )}
          <TrunkMeter
            trunkLiters={car.trunkLiters}
            trunkMaxLiters={car.trunkMaxLiters}
            frunkLiters={car.frunkLiters}
            compact
          />
          <TowMeter towWeightKg={car.towWeightKg} compact />
        </div>

        {/* Optional Equipment Price Breakdown Transparency Box ("Kræver tilvalg") */}
        {pricing.hasRequiredOptions && (
          <div className="mt-3.5 rounded-[12px] border border-[#BAE6FD] bg-[#F0F9FF]/75 px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369A1]">
                <PlusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
                <span>
                  Kræver tilvalg ({paidPackageCount}{' '}
                  {paidPackageCount === 1 ? 'pakke/tilkøb' : 'pakker/tilkøb'})
                </span>
              </span>
              <span className="text-xs font-medium text-[#0369A1]/90 tabular-nums">
                Basis + tilvalg = samlet ca.-pris
              </span>
            </div>

            <dl className="space-y-1.5 text-xs tabular-nums">
              <div className="flex items-baseline justify-between gap-3 text-slate-700">
                <dt>
                  Basispris (
                  {match.priceBasis === 'new' ? 'ny bil' : 'let brugt 1–3 år'})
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
                      size={13}
                      withBadge
                    />
                    <span className="min-w-0 truncate font-medium">
                      + {pkg.nameDa}
                      {pkg.criteriaLabelsDa.length > 1 && (
                        <span className="text-slate-600 font-normal">
                          {' '}
                          (dækker {pkg.criteriaLabelsDa.join(' + ')})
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

              <div className="flex items-baseline justify-between gap-3 border-t border-[#BAE6FD] pt-1.5 font-bold text-[#0F172A]">
                <dt>Samlet ca.-pris inkl. tilvalg</dt>
                <dd className="text-[13.5px] text-[#0369A1]">
                  ca. {formatDkk(match.effectivePriceDkk)}
                </dd>
              </div>
            </dl>

            {pricing.isUsedOptionEstimate && (
              <p className="mt-2 text-[11.5px] text-slate-600">
                Estimeret brugtværdi for tilvalg (~50 % på pakker / ~75 % på træk) —
                faktisk udstyr varierer mellem brugte biler.
              </p>
            )}
          </div>
        )}

        {/* Criteria Breakdown Pills with CriterionIcon */}
        {match.criterionResults.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {visibleResults.map((res) => (
              <CriterionPill key={res.criterionId} result={res} />
            ))}
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllPills((v) => !v)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                {showAllPills ? (
                  <>
                    <span>Vis færre</span>
                    <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} />
                  </>
                ) : (
                  <>
                    <span>+{hiddenCount} flere</span>
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} />
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Highlights preview when no criteria selected yet */}
        {match.criterionResults.length === 0 && car.highlightsDa.length > 0 && (
          <p className="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-2 text-pretty">
            {car.highlightsDa.slice(0, 2).join(' · ')}
          </p>
        )}

        {/* "Afdækkende søgning" savings callout vs. cheapest top-tier match */}
        {exploratorySavings && cheapestTopMatch && (
          <div
            className={`mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[12px] border px-3.5 py-2.5 ${
              exploratorySavings.isStrongCompromise
                ? 'border-[#FDBA74]/85 bg-[#FFF7ED]'
                : 'border-[#A7F3D0] bg-[#ECFDF5]'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              <TrendingDown
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  exploratorySavings.isStrongCompromise
                    ? 'text-[#EA580C]'
                    : 'text-[#059669]'
                }`}
                strokeWidth={2.2}
              />
              <p
                className={`text-xs leading-relaxed text-pretty ${
                  exploratorySavings.isStrongCompromise
                    ? 'text-[#9A3412]'
                    : 'text-[#065F46]'
                }`}
              >
                <strong className="font-bold tabular-nums">
                  Opfylder {match.fulfilledCount} af {match.totalCount} kriterier
                </strong>{' '}
                ·{' '}
                <strong className="font-bold tabular-nums">
                  {formatDkk(exploratorySavings.savingsDkk)} (
                  {formatSavingsPct(exploratorySavings.savingsPct)}) billigere
                </strong>{' '}
                end {exploratorySavings.benchmarkLabel}
                {exploratorySavings.missingLabels.length > 0 && (
                  <span>
                    {' '}
                    — du undværer{' '}
                    {exploratorySavings.missingLabels
                      .map((l) => formatCriterionInlineDa(l))
                      .join(', ')}
                    {exploratorySavings.extraMissingCount > 0
                      ? ` (+${exploratorySavings.extraMissingCount})`
                      : ''}
                  </span>
                )}
                .
              </p>
            </div>

            {onComparePair && (
              <button
                type="button"
                onClick={() =>
                  onComparePair(cheapestTopMatch.car.id, match.car.id)
                }
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-start sm:self-center rounded-[9px] border bg-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  exploratorySavings.isStrongCompromise
                    ? 'border-[#FDBA74] text-[#9A3412] hover:bg-[#FFF7ED]'
                    : 'border-[#A7F3D0] text-[#065F46] hover:bg-[#ECFDF5]'
                }`}
              >
                <Scale className="h-3.5 w-3.5" strokeWidth={1.9} />
                <span>Sammenlign mod {exploratorySavings.benchmarkShort}</span>
              </button>
            )}
          </div>
        )}

        {/* Inline Smart Compromise Tip Strip (only when NOT already duplicated by SmartCompromiseBanner) */}
        {cardCompromise && (
          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[12px] border border-[#FDBA74]/85 bg-[#FFF7ED] px-3.5 py-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <Sparkles
                className="h-4 w-4 shrink-0 text-[#EA580C] mt-0.5"
                strokeWidth={2}
              />
              <p className="text-xs leading-relaxed text-[#9A3412] text-pretty">
                <strong className="font-bold">Smart kompromis-tip:</strong>{' '}
                {isSameCarTip ? (
                  <>
                    Fravælg tilvalget{' '}
                    <strong className="font-semibold">{droppedLabels}</strong> på
                    denne bil og spar{' '}
                    <strong className="font-bold tabular-nums">
                      {formatDkk(cardCompromise.savingsDkk)} (
                      {formatSavingsPct(cardCompromise.savingsPct)})
                    </strong>
                    .
                  </>
                ) : (
                  <>
                    Spar{' '}
                    <strong className="font-bold tabular-nums">
                      {formatDkk(cardCompromise.savingsDkk)} (
                      {formatSavingsPct(cardCompromise.savingsPct)})
                    </strong>{' '}
                    med{' '}
                    <strong className="font-bold">
                      {cardCompromise.alternativeMatch.car.brand}{' '}
                      {cardCompromise.alternativeMatch.car.model}{' '}
                      {cardCompromise.alternativeMatch.car.trim}
                    </strong>{' '}
                    <span className="tabular-nums">
                      ({cardCompromise.alternativeMatch.fulfilledCount} af{' '}
                      {cardCompromise.alternativeMatch.totalCount})
                    </span>
                    {droppedLabels ? ` — du undværer ${droppedLabels}.` : '.'}
                  </>
                )}
              </p>
            </div>
            {onInspectCompromise && (
              <button
                type="button"
                onClick={() => onInspectCompromise(cardCompromise)}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 self-start sm:self-center rounded-[9px] border border-[#FDBA74] bg-white px-3 py-1.5 text-xs font-semibold text-[#9A3412] hover:bg-[#FFF7ED] transition-colors cursor-pointer"
              >
                <span>Se alternativ</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>
        )}

        {/* Action Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(match)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#0B0F14] px-3.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            >
              <Info className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={2} />
              <span>Detaljer</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(car.id)}
              disabled={!isCompared && !canAddCompare}
              aria-pressed={isCompared}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors ${
                isCompared
                  ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] cursor-pointer'
                  : !canAddCompare
                    ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A] cursor-pointer'
              }`}
            >
              <Scale className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>{isCompared ? 'Valgt til sammenligning' : 'Sammenlign'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(car.id)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Fjern fra favoritter' : 'Gem favorit'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Heart
                className="h-3.5 w-3.5"
                strokeWidth={1.85}
                fill={isFavorite ? 'currentColor' : 'none'}
              />
              <span className="hidden sm:inline">
                {isFavorite ? 'Favorit' : 'Gem favorit'}
              </span>
            </button>
          </div>

          <a
            href={bilbasenUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDFA] transition-colors"
          >
            <span>Se på Bilbasen</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.85} />
          </a>
        </div>
      </div>
    </article>
  );
}
