import {
  ArrowUpRight,
  PlusCircle,
  Scale,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import {
  formatDroppedListDa,
  isCriterionFulfilled,
  type OptionPricingBreakdown,
} from '../../engine';
import type {
  CompromiseSuggestion,
  CriterionId,
  MatchResult,
} from '../../types/criteria';
import {
  formatCriterionInlineDa,
  formatDkk,
  formatSavingsPct,
} from '../../utils/deepLinks';
import { CriterionIcon } from '../visuals';

export interface ExploratorySavingsInfo {
  savingsDkk: number;
  savingsPct: number;
  benchmarkLabel: string;
  benchmarkShort: string;
  missingLabels: string[];
  extraMissingCount: number;
  isStrongCompromise: boolean;
}

export function computeExploratorySavings(
  match: MatchResult,
  cheapestTopMatch: MatchResult | null,
  compromiseMinSavingsPct: number,
): ExploratorySavingsInfo | null {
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
    .filter((cr) => baseFulfilled.has(cr.criterionId) && !isCriterionFulfilled(cr.status))
    .map((cr) => CRITERIA_BY_ID[cr.criterionId]?.shortLabelDa ?? cr.criterionId);

  const missingFallback =
    missingFromBase.length > 0
      ? missingFromBase
      : match.criterionResults
          .filter((cr) => !isCriterionFulfilled(cr.status))
          .map((cr) => CRITERIA_BY_ID[cr.criterionId]?.shortLabelDa ?? cr.criterionId);

  return {
    savingsDkk,
    savingsPct,
    benchmarkLabel:
      cheapestTopMatch.fulfilledCount === cheapestTopMatch.totalCount
        ? `den billigste bil med alle ${cheapestTopMatch.totalCount}`
        : `billigste ${cheapestTopMatch.fulfilledCount} af ${cheapestTopMatch.totalCount}-match`,
    benchmarkShort:
      cheapestTopMatch.fulfilledCount === cheapestTopMatch.totalCount
        ? `billigste ${cheapestTopMatch.totalCount}/${cheapestTopMatch.totalCount}`
        : `billigste ${cheapestTopMatch.fulfilledCount}/${cheapestTopMatch.totalCount}`,
    missingLabels: missingFallback.slice(0, 3),
    extraMissingCount: Math.max(0, missingFallback.length - 3),
    isStrongCompromise: savingsPct >= compromiseMinSavingsPct - 1e-6,
  };
}

export function CarOptionBreakdownBox({
  match,
  pricing,
}: {
  match: MatchResult;
  pricing: OptionPricingBreakdown;
}) {
  if (!pricing.hasRequiredOptions) return null;
  const paidCount = pricing.paidPackageCount;
  return (
    <div className="mt-3.5 rounded-[12px] border border-[#BAE6FD] bg-[#F0F9FF]/75 px-3.5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369A1]">
          <PlusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
          <span>
            Kræver tilvalg ({paidCount} {paidCount === 1 ? 'pakke/tilkøb' : 'pakker/tilkøb'})
          </span>
        </span>
        <span className="text-xs font-medium text-[#0369A1]/90 tabular-nums">
          Basis + tilvalg = samlet ca.-pris
        </span>
      </div>

      <dl className="space-y-1.5 text-xs tabular-nums">
        <div className="flex items-baseline justify-between gap-3 text-slate-700">
          <dt>Basispris ({match.priceBasis === 'new' ? 'ny bil' : 'let brugt 1–3 år'})</dt>
          <dd className="font-semibold text-[#0F172A]">{formatDkk(match.basePriceDkk)}</dd>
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
              {pkg.priceDkk > 0 ? `+${formatDkk(pkg.priceDkk)}` : 'Inkl. i pakke'}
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
          Estimeret brugtværdi for tilvalg (~50 % på pakker / ~75 % på træk) — faktisk udstyr
          varierer mellem brugte biler.
        </p>
      )}
    </div>
  );
}

export function OptionSavingsTipStrip({
  tip,
  onInspect,
  onDropCriteria,
}: {
  tip: CompromiseSuggestion;
  onInspect: (tip: CompromiseSuggestion) => void;
  onDropCriteria?: (criteriaIds: CriterionId[]) => void;
}) {
  const droppedDa = formatDroppedListDa(tip.criteriaDropped);
  return (
    <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5]/85 px-3.5 py-2.5">
      <div className="flex items-start gap-2 min-w-0">
        <TrendingDown className="h-4 w-4 shrink-0 text-[#059669] mt-0.5" strokeWidth={2.2} />
        <p className="text-xs leading-relaxed text-[#065F46] text-pretty">
          <strong className="font-bold">Tilvalgs-tip:</strong> Fravælg tilvalget{' '}
          <strong className="font-semibold">{droppedDa}</strong> på denne bil og spar{' '}
          <strong className="font-bold tabular-nums">
            {formatDkk(tip.savingsDkk)} ({formatSavingsPct(tip.savingsPct)})
          </strong>{' '}
          <span className="tabular-nums">
            — opfylder stadig {tip.alternativeMatch.fulfilledCount} af{' '}
            {tip.alternativeMatch.totalCount} kriterier.
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0 self-start sm:self-center">
        {onDropCriteria && (
          <button
            type="button"
            onClick={() => onDropCriteria(tip.criteriaDropped)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[9px] border border-[#A7F3D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#065F46] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Fravælg {droppedDa}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onInspect(tip)}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-[9px] border border-[#A7F3D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#065F46] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
        >
          <span>Se uden tilvalg</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

export function ExploratorySavingsStrip({
  match,
  info,
  cheapestTopMatch,
  onComparePair,
}: {
  match: MatchResult;
  info: ExploratorySavingsInfo;
  cheapestTopMatch: MatchResult;
  onComparePair?: (baseCarId: string, altCarId: string) => void;
}) {
  return (
    <div
      className={`mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[12px] border px-3.5 py-2.5 ${
        info.isStrongCompromise
          ? 'border-[#FDBA74]/85 bg-[#FFF7ED]'
          : 'border-[#A7F3D0] bg-[#ECFDF5]'
      }`}
    >
      <div className="flex items-start gap-2 min-w-0">
        <TrendingDown
          className={`h-4 w-4 shrink-0 mt-0.5 ${
            info.isStrongCompromise ? 'text-[#EA580C]' : 'text-[#059669]'
          }`}
          strokeWidth={2.2}
        />
        <p
          className={`text-xs leading-relaxed text-pretty ${
            info.isStrongCompromise ? 'text-[#9A3412]' : 'text-[#065F46]'
          }`}
        >
          <strong className="font-bold tabular-nums">
            Opfylder {match.fulfilledCount} af {match.totalCount} kriterier
          </strong>{' '}
          ·{' '}
          <strong className="font-bold tabular-nums">
            {formatDkk(info.savingsDkk)} ({formatSavingsPct(info.savingsPct)}) billigere
          </strong>{' '}
          end {info.benchmarkLabel}
          {info.missingLabels.length > 0 && (
            <span>
              {' '}
              — du undværer{' '}
              {info.missingLabels.map((l) => formatCriterionInlineDa(l)).join(', ')}
              {info.extraMissingCount > 0 ? ` (+${info.extraMissingCount})` : ''}
            </span>
          )}
          .
        </p>
      </div>

      {onComparePair && (
        <button
          type="button"
          onClick={() => onComparePair(cheapestTopMatch.car.id, match.car.id)}
          className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-start sm:self-center rounded-[9px] border bg-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            info.isStrongCompromise
              ? 'border-[#FDBA74] text-[#9A3412] hover:bg-[#FFF7ED]'
              : 'border-[#A7F3D0] text-[#065F46] hover:bg-[#ECFDF5]'
          }`}
        >
          <Scale className="h-3.5 w-3.5" strokeWidth={1.9} />
          <span>Sammenlign mod {info.benchmarkShort}</span>
        </button>
      )}
    </div>
  );
}

export function InlineCompromiseStrip({
  match,
  cardCompromise,
  onInspectCompromise,
}: {
  match: MatchResult;
  cardCompromise: CompromiseSuggestion;
  onInspectCompromise?: (compromise: CompromiseSuggestion) => void;
}) {
  const isSameCarTip = cardCompromise.alternativeMatch.car.id === match.car.id;
  const droppedLabels = cardCompromise.criteriaDropped
    .map((id) => formatCriterionInlineDa(CRITERIA_BY_ID[id]?.shortLabelDa ?? id))
    .join(' og ');

  return (
    <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[12px] border border-[#FDBA74]/85 bg-[#FFF7ED] px-3.5 py-2.5">
      <div className="flex items-start gap-2 min-w-0">
        <Sparkles className="h-4 w-4 shrink-0 text-[#EA580C] mt-0.5" strokeWidth={2} />
        <p className="text-xs leading-relaxed text-[#9A3412] text-pretty">
          <strong className="font-bold">Smart kompromis-tip:</strong>{' '}
          {isSameCarTip ? (
            <>
              Fravælg tilvalget <strong className="font-semibold">{droppedLabels}</strong> på denne
              bil og spar{' '}
              <strong className="font-bold tabular-nums">
                {formatDkk(cardCompromise.savingsDkk)} ({formatSavingsPct(cardCompromise.savingsPct)}
                )
              </strong>
              .
            </>
          ) : (
            <>
              Spar{' '}
              <strong className="font-bold tabular-nums">
                {formatDkk(cardCompromise.savingsDkk)} ({formatSavingsPct(cardCompromise.savingsPct)}
                )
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
  );
}
