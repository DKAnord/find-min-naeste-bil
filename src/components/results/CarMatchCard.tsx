import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { findOptionSavingsTip, getOptionPricingBreakdown } from '../../engine';
import {
  BODY_TYPE_LABELS_DA,
  DRIVETRAIN_LABELS_DA,
  FUEL_TYPE_LABELS_DA,
} from '../../types/car';
import type {
  CompromiseSuggestion,
  CriterionId,
  MarketMode,
  MatchResult,
  SelectedCriterion,
} from '../../types/criteria';
import { buildBilbasenUrl, formatDkk } from '../../utils/deepLinks';
import {
  CarSilhouette,
  ChargeMeter,
  MatchScoreRing,
  RangeMeter,
  SpecMeter,
  TowMeter,
  TrunkMeter,
  extractCarVisualProps,
} from '../visuals';
import {
  CarCardActionRow,
  CriterionPill,
  FUEL_BADGE_STYLES,
} from './CarMatchCardParts';
import {
  CarOptionBreakdownBox,
  ExploratorySavingsStrip,
  InlineCompromiseStrip,
  OptionSavingsTipStrip,
  computeExploratorySavings,
} from './CarMatchCardSections';

export interface CarMatchCardProps {
  match: MatchResult;
  marketMode: MarketMode;
  selectedCriteria?: readonly SelectedCriterion[];
  rank?: number;
  isTopMatch?: boolean;
  isFavorite: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  highlighted?: boolean;
  showOptionSavingsTip?: boolean;
  cardCompromise?: CompromiseSuggestion | null;
  cheapestTopMatch?: MatchResult | null;
  compromiseMinSavingsPct?: number;
  onOpenDetail: (match: MatchResult) => void;
  onToggleFavorite: (carId: string) => void;
  onToggleCompare: (carId: string) => void;
  onInspectCompromise?: (compromise: CompromiseSuggestion) => void;
  onComparePair?: (baseCarId: string, altCarId: string) => void;
  onDropCriteria?: (criteriaIds: CriterionId[]) => void;
}

export function CarMatchCard({
  match,
  marketMode,
  selectedCriteria,
  rank,
  isTopMatch,
  isFavorite,
  isCompared,
  canAddCompare,
  highlighted = false,
  showOptionSavingsTip = true,
  cardCompromise,
  cheapestTopMatch = null,
  compromiseMinSavingsPct = 10,
  onOpenDetail,
  onToggleFavorite,
  onToggleCompare,
  onInspectCompromise,
  onComparePair,
  onDropCriteria,
}: CarMatchCardProps) {
  const [showAllPills, setShowAllPills] = useState(false);
  const { car } = match;
  const bilbasenUrl = buildBilbasenUrl(car, marketMode);
  const pricing = getOptionPricingBreakdown(match);

  const maxVisiblePills = 8;
  const visibleResults = showAllPills
    ? match.criterionResults
    : match.criterionResults.slice(0, maxVisiblePills);
  const hiddenCount = Math.max(0, match.criterionResults.length - maxVisiblePills);

  const showTopMatchBadge =
    isTopMatch !== undefined ? isTopMatch : rank === 1 && match.totalCount > 0;
  const hasSameCarCompromise = cardCompromise?.alternativeMatch.car.id === match.car.id;

  const optionSavingsTip = useMemo(() => {
    if (!showOptionSavingsTip || hasSameCarCompromise) return null;
    return findOptionSavingsTip(match, { criteria: selectedCriteria });
  }, [showOptionSavingsTip, hasSameCarCompromise, match, selectedCriteria]);

  const exploratorySavings = useMemo(
    () => computeExploratorySavings(match, cheapestTopMatch, compromiseMinSavingsPct),
    [match, cheapestTopMatch, compromiseMinSavingsPct],
  );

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
                    FUEL_BADGE_STYLES[car.fuelType] ?? 'bg-slate-100 text-slate-700'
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

        <CarOptionBreakdownBox match={match} pricing={pricing} />

        {optionSavingsTip && (
          <OptionSavingsTipStrip
            tip={optionSavingsTip}
            onInspect={(tip) =>
              onInspectCompromise
                ? onInspectCompromise(tip)
                : onOpenDetail(tip.alternativeMatch)
            }
            onDropCriteria={onDropCriteria}
          />
        )}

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

        {match.criterionResults.length === 0 && car.highlightsDa.length > 0 && (
          <p className="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-2 text-pretty">
            {car.highlightsDa.slice(0, 2).join(' · ')}
          </p>
        )}

        {exploratorySavings && cheapestTopMatch && (
          <ExploratorySavingsStrip
            match={match}
            info={exploratorySavings}
            cheapestTopMatch={cheapestTopMatch}
            onComparePair={onComparePair}
          />
        )}

        {cardCompromise && (
          <InlineCompromiseStrip
            match={match}
            cardCompromise={cardCompromise}
            onInspectCompromise={onInspectCompromise}
          />
        )}

        <CarCardActionRow
          match={match}
          bilbasenUrl={bilbasenUrl}
          isFavorite={isFavorite}
          isCompared={isCompared}
          canAddCompare={canAddCompare}
          onOpenDetail={onOpenDetail}
          onToggleCompare={onToggleCompare}
          onToggleFavorite={onToggleFavorite}
        />
      </div>
    </article>
  );
}
