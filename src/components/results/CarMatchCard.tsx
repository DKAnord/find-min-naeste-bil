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
  formatDkk,
  formatSavingsPct,
} from '../../utils/deepLinks';
import {
  CarSilhouette,
  extractCarVisualProps,
} from '../visuals/CarSilhouette';
import { MatchScoreRing } from '../visuals/MatchScoreRing';
import {
  ChargeMeter,
  RangeMeter,
  TowMeter,
  TrunkMeter,
} from '../visuals/SpecMeter';

export interface CarMatchCardProps {
  match: MatchResult;
  marketMode: MarketMode;
  rank?: number;
  isFavorite: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  highlighted?: boolean;
  /** Optional inline smart-compromise tip for top cards when a cheaper alternative exists. */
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
  el: 'bg-met-bg text-met-ink',
  phev: 'bg-amber-bg text-amber-ink',
  hybrid: 'bg-amber-bg text-amber-ink',
  benzin: 'bg-option-bg text-option-ink',
  diesel: 'bg-surface-subtle text-ink-secondary',
};

function CriterionPill({ result }: { result: CriterionResult }) {
  const def = CRITERIA_BY_ID[result.criterionId];
  const shortLabel = def?.shortLabelDa ?? result.criterionId;

  if (result.status === 'met') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1 rounded-full bg-met-bg px-2.5 py-0.5 text-[11.5px] font-medium text-met-ink"
      >
        <Check className="h-3 w-3 shrink-0" strokeWidth={2.2} />
        <span>{shortLabel}</span>
        {result.mustHave && (
          <Lock className="h-2.5 w-2.5 shrink-0 opacity-65" strokeWidth={2} />
        )}
      </span>
    );
  }

  if (result.status === 'met_via_option') {
    const priceSuffix =
      result.optionPriceDkk && result.optionPriceDkk > 0
        ? ` +${formatDkk(result.optionPriceDkk)}`
        : ' (tilvalg)';
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1 rounded-full bg-option-bg px-2.5 py-0.5 text-[11.5px] font-medium text-option-ink tabular-nums"
      >
        <PlusCircle className="h-3 w-3 shrink-0" strokeWidth={2} />
        <span>
          {shortLabel}
          <span className="opacity-80">{priceSuffix}</span>
        </span>
      </span>
    );
  }

  if (result.status === 'near_miss') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1 rounded-full border border-amber-border bg-amber-bg px-2.5 py-0.5 text-[11.5px] font-medium text-amber-ink"
      >
        <AlertCircle className="h-3 w-3 shrink-0" strokeWidth={2} />
        <span>{shortLabel}:</span>
        <span className="font-normal">{result.detailDa}</span>
      </span>
    );
  }

  return (
    <span
      title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
      className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-canvas px-2.5 py-0.5 text-[11.5px] font-medium text-ink-muted"
    >
      <X className="h-3 w-3 shrink-0 text-missed-ink/70" strokeWidth={2} />
      <span className="line-through decoration-ink-muted/50">{shortLabel}</span>
    </span>
  );
}

export function CarMatchCard({
  match,
  marketMode,
  rank,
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
  const optionsTotalDkk = pricing.addedOptionsTotalDkk;
  const firstOptionLabel =
    pricing.addedOptions.length === 1
      ? pricing.addedOptions[0]?.labelDa.toLowerCase()
      : `${pricing.addedOptions.length} tilvalg`;

  // Order pills so near-misses & options are easy to scan alongside met/missed
  const maxVisiblePills = 8;
  const visibleResults = showAllPills
    ? match.criterionResults
    : match.criterionResults.slice(0, maxVisiblePills);
  const hiddenCount = Math.max(0, match.criterionResults.length - maxVisiblePills);

  const isTopMatch = rank === 1 && match.totalCount > 0;
  const droppedLabels = cardCompromise
    ? cardCompromise.criteriaDropped
        .map((id) => CRITERIA_BY_ID[id]?.shortLabelDa ?? id)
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

    // Identify criteria fulfilled by cheapestTopMatch that this car does not fulfill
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
      className={`showroom-card-hover group rounded-[14px] border bg-surface transition-all ${
        highlighted
          ? 'border-spruce-700 ring-2 ring-spruce-700/20 shadow-[0_8px_24px_rgba(20,69,61,0.12)]'
          : isCompared
            ? 'border-spruce-600/60 ring-1 ring-spruce-600/15'
            : 'border-border-subtle hover:border-border-strong'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* Top Row: Silhouette + Identity + Price + Score Ring */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          {/* Left: Silhouette + Identity */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => onOpenDetail(match)}
              aria-label={`Åbn detaljer for ${car.brand} ${car.model} ${car.trim}`}
              className="flex shrink-0 items-center justify-center rounded-[12px] border border-border-subtle/80 bg-canvas px-3 py-2 hover:border-border-strong transition-colors cursor-pointer"
            >
              <CarSilhouette
                {...extractCarVisualProps(car)}
                size="md"
                selected={isCompared || highlighted}
                interactive
              />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                {isTopMatch && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-spruce-700 px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-white">
                    <Sparkles className="h-3 w-3" strokeWidth={2} />
                    Bedste match
                  </span>
                )}
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    FUEL_BADGE_STYLES[car.fuelType] ??
                    'bg-surface-subtle text-ink-secondary'
                  }`}
                >
                  {FUEL_TYPE_LABELS_DA[car.fuelType]}
                </span>
                <span className="text-xs text-ink-muted">
                  {BODY_TYPE_LABELS_DA[car.bodyType]} · {car.year}
                </span>
                {car.drivetrain === 'awd' && (
                  <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
                    AWD
                  </span>
                )}
                {match.addedOptions.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-option-ink/20 bg-option-bg px-2 py-0.5 text-[10.5px] font-semibold text-option-ink">
                    <PlusCircle className="h-3 w-3 shrink-0" strokeWidth={2} />
                    <span>Kræver tilvalg</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenDetail(match)}
                className="text-left group/title cursor-pointer"
              >
                <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-ink group-hover/title:text-spruce-700 transition-colors">
                  {car.brand} {car.model}
                </h3>
                <p className="text-[13.5px] font-medium text-ink-secondary">
                  {car.trim}
                  <span className="text-ink-muted font-normal">
                    {' '}
                    · {car.powerHp} hk · {DRIVETRAIN_LABELS_DA[car.drivetrain]} ·{' '}
                    {car.warrantyYears} års garanti
                  </span>
                </p>
              </button>
            </div>
          </div>

          {/* Right: Price + Animated MatchScoreRing */}
          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t border-border-subtle/70 pt-3 sm:border-t-0 sm:pt-0">
            <div className="text-left sm:text-right">
              <div className="flex items-baseline gap-1.5 sm:justify-end">
                <span className="text-[20px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
                  ca. {formatDkk(match.effectivePriceDkk)}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 sm:justify-end">
                <span className="text-[11.5px] text-ink-muted">
                  {match.priceBasis === 'new' ? 'Ny bil' : 'Let brugt (1–3 år)'}
                </span>
                {optionsTotalDkk > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-option-bg px-1.5 py-0.5 text-[11px] font-medium text-option-ink tabular-nums">
                    inkl. +{formatDkk(optionsTotalDkk)} {firstOptionLabel}
                  </span>
                )}
              </div>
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

        {/* Spec Meters Strip */}
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-[11px] border border-border-subtle/80 bg-canvas/70 px-3.5 py-3 lg:grid-cols-4">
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
            <div className="flex flex-col justify-between gap-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-medium text-ink-muted">
                  Garanti (DK)
                </span>
                <span className="text-[12.5px] font-semibold text-ink tabular-nums">
                  {car.warrantyYears} år
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-spruce-700"
                  style={{
                    width: `${Math.min(100, Math.round((car.warrantyYears / 7) * 100))}%`,
                  }}
                />
              </div>
            </div>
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
        {match.addedOptions.length > 0 && (
          <div className="mt-3.5 rounded-[11px] border border-option-ink/20 bg-option-bg/65 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-option-ink">
                <PlusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>
                  Kræver tilvalg for at opfylde dine krav ({match.addedOptions.length})
                </span>
              </span>
              <span className="text-[11px] font-medium text-option-ink/80 tabular-nums">
                Basis + tilvalg = samlet ca.-pris
              </span>
            </div>

            <dl className="space-y-1 text-xs tabular-nums">
              <div className="flex items-baseline justify-between gap-3 text-ink-secondary">
                <dt>
                  Basispris ({match.priceBasis === 'new' ? 'ny bil' : 'let brugt 1–3 år'})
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
                  <dt className="min-w-0 truncate">
                    + {opt.labelDa}
                    {opt.noteDa && (
                      <span className="text-option-ink/75 font-normal">
                        {' '}
                        ({opt.noteDa})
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

              <div className="flex items-baseline justify-between gap-3 border-t border-option-ink/15 pt-1.5 font-semibold text-ink">
                <dt>Samlet ca.-pris inkl. tilvalg</dt>
                <dd className="text-[13px] text-option-ink">
                  ca. {formatDkk(match.effectivePriceDkk)}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Criteria Breakdown Pills */}
        {match.criterionResults.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {visibleResults.map((res) => (
              <CriterionPill key={res.criterionId} result={res} />
            ))}
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllPills((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11.5px] font-medium text-ink-secondary hover:bg-surface-muted transition-colors"
              >
                {showAllPills ? (
                  <>
                    <span>Vis færre</span>
                    <ChevronUp className="h-3 w-3" strokeWidth={2} />
                  </>
                ) : (
                  <>
                    <span>+{hiddenCount} flere</span>
                    <ChevronDown className="h-3 w-3" strokeWidth={2} />
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Highlights preview when no criteria selected yet */}
        {match.criterionResults.length === 0 && car.highlightsDa.length > 0 && (
          <p className="mt-3 text-xs leading-relaxed text-ink-secondary line-clamp-2">
            {car.highlightsDa.slice(0, 2).join(' · ')}
          </p>
        )}

        {/* "Afdækkende søgning" savings callout vs. cheapest top-tier match */}
        {exploratorySavings && cheapestTopMatch && (
          <div
            className={`mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[11px] border px-3.5 py-2.5 ${
              exploratorySavings.isStrongCompromise
                ? 'border-amber-border bg-amber-bg/85'
                : 'border-spruce-200 bg-spruce-50/75'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              <TrendingDown
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  exploratorySavings.isStrongCompromise
                    ? 'text-amber-ink'
                    : 'text-spruce-700'
                }`}
                strokeWidth={2}
              />
              <p
                className={`text-xs leading-relaxed ${
                  exploratorySavings.isStrongCompromise
                    ? 'text-amber-ink'
                    : 'text-spruce-900'
                }`}
              >
                <strong className="font-semibold tabular-nums">
                  Opfylder {match.fulfilledCount} af {match.totalCount} kriterier
                </strong>{' '}
                ·{' '}
                <strong className="font-semibold tabular-nums">
                  {formatDkk(exploratorySavings.savingsDkk)} (
                  {formatSavingsPct(exploratorySavings.savingsPct)}) billigere
                </strong>{' '}
                end {exploratorySavings.benchmarkLabel}
                {exploratorySavings.missingLabels.length > 0 && (
                  <span className="opacity-90">
                    {' '}
                    — du undværer{' '}
                    {exploratorySavings.missingLabels
                      .map((l) =>
                        /^[A-ZÆØÅ]{2,}/.test(l) ? l : l.charAt(0).toLowerCase() + l.slice(1),
                      )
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
                className={`inline-flex shrink-0 items-center gap-1 self-start sm:self-center rounded-lg border bg-surface px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  exploratorySavings.isStrongCompromise
                    ? 'border-amber-border text-amber-ink hover:bg-amber-bg'
                    : 'border-spruce-200 text-spruce-700 hover:bg-spruce-50'
                }`}
              >
                <Scale className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Sammenlign mod {exploratorySavings.benchmarkShort}</span>
              </button>
            )}
          </div>
        )}

        {/* Inline Smart Compromise Tip Strip on top cards */}
        {cardCompromise && (
          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[11px] border border-amber-border bg-amber-bg/85 px-3.5 py-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <Sparkles
                className="h-4 w-4 shrink-0 text-amber-ink mt-0.5"
                strokeWidth={1.85}
              />
              <p className="text-xs leading-relaxed text-amber-ink">
                <strong className="font-semibold">Smart kompromis-tip:</strong>{' '}
                Spar{' '}
                <strong className="font-semibold tabular-nums">
                  {formatDkk(cardCompromise.savingsDkk)} (
                  {formatSavingsPct(cardCompromise.savingsPct)})
                </strong>{' '}
                med{' '}
                <strong className="font-semibold">
                  {cardCompromise.alternativeMatch.car.brand}{' '}
                  {cardCompromise.alternativeMatch.car.model}{' '}
                  {cardCompromise.alternativeMatch.car.trim}
                </strong>{' '}
                <span className="tabular-nums">
                  ({cardCompromise.alternativeMatch.fulfilledCount} af{' '}
                  {cardCompromise.alternativeMatch.totalCount})
                </span>
                {droppedLabels ? ` — du undværer ${droppedLabels.toLowerCase()}.` : '.'}
              </p>
            </div>
            {onInspectCompromise && (
              <button
                type="button"
                onClick={() => onInspectCompromise(cardCompromise)}
                className="inline-flex shrink-0 items-center gap-1 self-start sm:self-center rounded-lg border border-amber-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-amber-ink hover:bg-amber-bg transition-colors cursor-pointer"
              >
                <span>Se alternativ</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>
        )}

        {/* Action Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/80 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(match)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-spruce-700 px-3.5 text-xs font-semibold text-white hover:bg-spruce-600 transition-colors cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Detaljer</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(car.id)}
              disabled={!isCompared && !canAddCompare}
              aria-pressed={isCompared}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-xs font-medium transition-colors ${
                isCompared
                  ? 'border-spruce-700 bg-spruce-50 text-spruce-700 cursor-pointer'
                  : !canAddCompare
                    ? 'border-border-subtle bg-surface-subtle text-ink-muted cursor-not-allowed'
                    : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-ink cursor-pointer'
              }`}
            >
              <Scale className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isCompared ? 'Valgt til sammenligning' : 'Sammenlign'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(car.id)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Fjern fra favoritter' : 'Gem favorit'}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-xs font-medium transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-missed-ink/25 bg-missed-bg text-missed-ink'
                  : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              <Heart
                className="h-3.5 w-3.5"
                strokeWidth={1.75}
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
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] px-2.5 text-xs font-medium text-spruce-700 hover:bg-spruce-50 transition-colors"
          >
            <span>Se på Bilbasen</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </a>
        </div>
      </div>
    </article>
  );
}
