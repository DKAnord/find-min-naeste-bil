import {
  ArrowDown,
  ArrowRight,
  Eye,
  Scale,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CriterionId,
  CriterionStatus,
  MatchResult,
} from '../../types/criteria';
import { formatDkk, formatSavingsPct } from '../../utils/deepLinks';
import {
  CarSilhouette,
  CriterionIcon,
  MatchScoreRing,
  extractCarVisualProps,
} from '../visuals';

export interface DroppedCriterionDetail {
  id: CriterionId;
  label: string;
  status: CriterionStatus;
  detailDa: string;
}

export function SmartCompromiseBentoComparison({
  baseMatch,
  alternativeMatch,
  benchmarkLabel,
  baseOptionsTotal,
  sameCarSuffix,
  savingsDkk,
  savingsPct,
  onSelectCar,
  onInspectMatch,
}: {
  baseMatch: MatchResult;
  alternativeMatch: MatchResult;
  benchmarkLabel: string;
  baseOptionsTotal: number;
  sameCarSuffix: string;
  savingsDkk: number;
  savingsPct: number;
  onSelectCar: (carId: string) => void;
  onInspectMatch: (match: MatchResult) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
      {/* Left Bento Module: Cheapest Top-Match Benchmark */}
      <div className="flex flex-col justify-between rounded-[14px] border border-white/10 bg-white/[0.04] p-3.5 sm:p-4 backdrop-blur-sm">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#34D399]">
              {benchmarkLabel}
            </span>
            <span className="text-xs font-medium text-slate-300 tabular-nums">
              {baseMatch.fulfilledCount} af {baseMatch.totalCount}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onInspectMatch(baseMatch)}
                className="text-left group cursor-pointer"
              >
                <p className="text-sm font-bold text-white group-hover:text-[#34D399] transition-colors truncate">
                  {baseMatch.car.brand} {baseMatch.car.model}
                </p>
                <p className="text-xs text-slate-300 truncate">
                  {baseMatch.car.trim} ({baseMatch.car.year})
                </p>
              </button>
              <p className="mt-1.5 text-lg font-bold tracking-[-0.025em] text-white tabular-nums">
                ca. {formatDkk(baseMatch.effectivePriceDkk)}
              </p>
              {baseOptionsTotal > 0 && (
                <p className="text-[11.5px] text-sky-300 tabular-nums">
                  Inkl. +{formatDkk(baseOptionsTotal)} tilvalg
                </p>
              )}
            </div>

            <MatchScoreRing
              fulfilled={baseMatch.fulfilledCount}
              total={baseMatch.totalCount}
              nearMiss={baseMatch.nearMissCount}
              surface="dark"
              size="md"
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
          <CarSilhouette
            {...extractCarVisualProps(baseMatch.car)}
            theme="dark"
            size="sm"
          />
          <button
            type="button"
            onClick={() => onSelectCar(baseMatch.car.id)}
            className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            Find i listen →
          </button>
        </div>
      </div>

      {/* Center Ember Savings Delta Bridge */}
      <div className="flex items-center justify-center py-0.5 lg:flex-col lg:px-1">
        <div className="flex items-center gap-2.5 rounded-full border border-[#FF5A1F]/45 bg-[#FF5A1F]/15 px-4 py-2 shadow-[0_8px_24px_rgba(255,90,31,0.18)] lg:flex-col lg:rounded-[14px] lg:px-3.5 lg:py-3">
          {/* Vertical arrow on mobile/tablet stacked layout, horizontal on desktop */}
          <ArrowDown
            className="h-4 w-4 text-[#FF854F] shrink-0 lg:hidden"
            strokeWidth={2.25}
          />
          <ArrowRight
            className="hidden h-4 w-4 text-[#FF854F] shrink-0 lg:block"
            strokeWidth={2.25}
          />
          <div className="text-center tabular-nums">
            <p className="text-xs font-bold text-white">
              Spar {formatDkk(savingsDkk)}
            </p>
            <p className="text-[11.5px] font-bold text-[#FBBF24]">
              {formatSavingsPct(savingsPct)}
            </p>
          </div>
        </div>
      </div>

      {/* Right Bento Module: Smart Compromise Winner */}
      <div className="flex flex-col justify-between rounded-[14px] border border-[#FF5A1F]/40 bg-[#FF5A1F]/[0.10] p-3.5 sm:p-4 backdrop-blur-sm">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5A1F]/25 border border-[#FF5A1F]/45 px-2.5 py-0.5 text-[11px] font-semibold text-[#FDBA74]">
              <Sparkles className="h-3 w-3" strokeWidth={2} />
              <span>Smart kompromis</span>
            </span>
            <span className="text-xs font-semibold text-[#FBBF24] tabular-nums">
              {alternativeMatch.fulfilledCount} af{' '}
              {alternativeMatch.totalCount} kriterier
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onInspectMatch(alternativeMatch)}
                className="text-left group cursor-pointer"
              >
                <p className="text-sm font-bold text-white group-hover:text-[#FDBA74] transition-colors truncate">
                  {alternativeMatch.car.brand} {alternativeMatch.car.model}
                </p>
                <p className="text-xs text-slate-200 truncate">
                  {alternativeMatch.car.trim} ({alternativeMatch.car.year})
                  {sameCarSuffix}
                </p>
              </button>
              <p className="mt-1.5 text-lg font-bold tracking-[-0.025em] text-[#34D399] tabular-nums">
                ca. {formatDkk(alternativeMatch.effectivePriceDkk)}
              </p>
              <p className="text-[11.5px] font-medium text-slate-200 tabular-nums">
                Beholder {alternativeMatch.fulfilledCount} af{' '}
                {alternativeMatch.totalCount} kriterier
              </p>
            </div>

            <MatchScoreRing
              fulfilled={alternativeMatch.fulfilledCount}
              total={alternativeMatch.totalCount}
              nearMiss={alternativeMatch.nearMissCount}
              variant="compromise"
              surface="dark"
              size="md"
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
          <CarSilhouette
            {...extractCarVisualProps(alternativeMatch.car)}
            theme="dark"
            size="sm"
          />
          <button
            type="button"
            onClick={() => onInspectMatch(alternativeMatch)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Se bilen</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function SmartCompromiseTradeoffBar({
  droppedDetails,
  explanationDa,
  isSameCarOptionDrop,
  baseMatch,
  alternativeMatch,
  criteriaDropped,
  singleDroppedLabel,
  onInspectMatch,
  onComparePair,
  onDropCriteria,
}: {
  droppedDetails: DroppedCriterionDetail[];
  explanationDa: string;
  isSameCarOptionDrop: boolean;
  baseMatch: MatchResult;
  alternativeMatch: MatchResult;
  criteriaDropped: CriterionId[];
  singleDroppedLabel: string;
  onInspectMatch: (match: MatchResult) => void;
  onComparePair: (baseCarId: string, altCarId: string) => void;
  onDropCriteria: (criteriaIds: CriterionId[]) => void;
}) {
  return (
    <div className="mt-3.5 flex flex-col gap-3 rounded-[13px] border border-white/10 bg-white/[0.04] p-3.5 xl:flex-row xl:items-center xl:justify-between">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-300">
            Du undværer:
          </span>
          {droppedDetails.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-200"
            >
              <CriterionIcon criterionId={item.id} size={13} tone="dark" />
              <span>{item.label}</span>
            </span>
          ))}
          {droppedDetails.some(
            (d) => d.status === 'near_miss' && d.detailDa,
          ) && (
            <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11.5px] font-medium text-amber-200">
              {
                droppedDetails.find((d) => d.status === 'near_miss')
                  ?.detailDa
              }
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-slate-300 text-pretty max-w-[68ch]">
          {explanationDa}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onInspectMatch(alternativeMatch)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#FF5A1F] px-3.5 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors cursor-pointer"
        >
          <span>Se denne bil</span>
        </button>

        {!isSameCarOptionDrop && (
          <button
            type="button"
            onClick={() =>
              onComparePair(baseMatch.car.id, alternativeMatch.car.id)
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-white/15 bg-white/[0.08] px-3 text-xs font-semibold text-white hover:bg-white/[0.15] transition-colors cursor-pointer"
          >
            <Scale className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={1.9} />
            <span>Sammenlign de to</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onDropCriteria(criteriaDropped)}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-[10px] border border-[#FF5A1F]/35 bg-[#FF5A1F]/10 px-3 text-xs font-semibold text-[#FDBA74] hover:bg-[#FF5A1F]/20 transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} />
          <span>
            Fjern{' '}
            {criteriaDropped.length === 1
              ? `"${singleDroppedLabel}"`
              : 'disse ønsker'}
          </span>
        </button>
      </div>
    </div>
  );
}
