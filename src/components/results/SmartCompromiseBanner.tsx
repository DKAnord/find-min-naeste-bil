import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Eye,
  Scale,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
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
import {
  CarSilhouette,
  CriterionIcon,
  MatchScoreRing,
  ParetoValueChart,
  extractCarVisualProps,
} from '../visuals';

export interface SmartCompromiseBannerProps {
  compromises: CompromiseSuggestion[];
  matches: MatchResult[];
  compromiseMinSavingsPct: number;
  selectedCarId?: string | null;
  onSelectCar: (carId: string) => void;
  onInspectMatch: (match: MatchResult) => void;
  onComparePair: (baseCarId: string, altCarId: string) => void;
  onDropCriteria: (criteriaIds: CriterionId[]) => void;
}

function getShortCriterionLabel(id: CriterionId): string {
  return CRITERIA_BY_ID[id]?.shortLabelDa ?? id;
}

/**
 * Awwwards V2 Carbon/Obsidian Bento Showcase for "Kloge kompromiser".
 * Compares the cheapest top-matching benchmark car side-by-side against Pareto-optimal
 * cheaper alternatives, with ember-orange savings highlights, CriterionIcons on dropped
 * criteria, and a 1-click collapsible obsidian ParetoValueChart so Car #1 stays above the fold.
 */
export function SmartCompromiseBanner({
  compromises,
  matches,
  compromiseMinSavingsPct,
  selectedCarId = null,
  onSelectCar,
  onInspectMatch,
  onComparePair,
  onDropCriteria,
}: SmartCompromiseBannerProps) {
  const topSuggestions = compromises.slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showChart, setShowChart] = useState(false);

  useEffect(() => {
    if (activeIndex >= topSuggestions.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, topSuggestions.length]);

  if (topSuggestions.length === 0) {
    return null;
  }

  const active = topSuggestions[activeIndex] ?? topSuggestions[0]!;
  const { baseMatch, alternativeMatch, criteriaDropped, savingsDkk, savingsPct } =
    active;
  const isSameCarOptionDrop = baseMatch.car.id === alternativeMatch.car.id;
  const sameCarSuffix = isSameCarOptionDrop
    ? alternativeMatch.addedOptions.length === 0
      ? ' · uden tilvalg'
      : ' · færre tilvalg'
    : '';

  const droppedDetails = criteriaDropped.map((cid) => {
    const res = alternativeMatch.criterionResults.find(
      (r) => r.criterionId === cid,
    );
    return {
      id: cid,
      label: getShortCriterionLabel(cid),
      status: res?.status ?? 'missed',
      detailDa: res?.detailDa ?? '',
    };
  });

  const maxSavingsDkk = Math.max(...topSuggestions.map((s) => s.savingsDkk));
  const maxSavingsPct = Math.max(...topSuggestions.map((s) => s.savingsPct));

  const benchmarkLabel =
    baseMatch.fulfilledCount === baseMatch.totalCount
      ? `Billigste bil med alle ${baseMatch.totalCount} kriterier`
      : `Billigste ${baseMatch.fulfilledCount} af ${baseMatch.totalCount}-match`;
  const benchmarkPhrase =
    baseMatch.fulfilledCount === baseMatch.totalCount
      ? `den billigste bil med alle ${baseMatch.totalCount} kriterier`
      : `den billigste bil med ${baseMatch.fulfilledCount} af ${baseMatch.totalCount} kriterier`;

  const baseOptionsTotal = baseMatch.addedOptions.reduce(
    (sum, o) => sum + o.priceDkk,
    0,
  );

  return (
    <section
      aria-label="Kloge kompromiser"
      className="relative overflow-hidden rounded-[20px] border border-white/12 bg-gradient-to-br from-[#0B0F14] via-[#111824] to-[#161E2C] text-white shadow-[0_20px_50px_rgba(11,15,20,0.22)]"
    >
      {/* Radiant 2px Ember -> Amber -> Emerald top showroom hairline */}
      <div
        className="h-[2px] w-full bg-gradient-to-r from-[#FF5A1F] via-[#F59E0B] to-[#10B981]"
        aria-hidden="true"
      />

      <div className="p-4 sm:p-5">
        {/* Top Header + Suggestion Switcher */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF5A1F]/40 bg-[#FF5A1F]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FF854F]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Kloge kompromiser</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5A1F] px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums shadow-[0_4px_14px_rgba(255,90,31,0.35)]">
                <TrendingDown className="h-3 w-3" strokeWidth={2.25} />
                <span>
                  Spar op til {formatDkk(maxSavingsDkk)} (
                  {formatSavingsPct(maxSavingsPct)})
                </span>
              </span>
            </div>

            <h2 className="mt-2 text-base sm:text-[17px] font-bold tracking-[-0.02em] text-white text-balance">
              Giv slip på{' '}
              {criteriaDropped.length === 1 ? 'ét ønske' : 'to ønsker'} — og spar
              stort mod {benchmarkPhrase}
            </h2>
          </div>

          {topSuggestions.length > 1 && (
            <div
              role="tablist"
              aria-label="Vælg kompromis-forslag"
              className="flex flex-wrap items-center gap-1.5 shrink-0"
            >
              {topSuggestions.map((suggestion, idx) => {
                const isSelected = idx === activeIndex;
                const tabLabel = suggestion.criteriaDropped
                  .map((id) => formatCriterionInlineDa(getShortCriterionLabel(id)))
                  .join(' + ');
                return (
                  <button
                    key={`${suggestion.alternativeMatch.car.id}-${suggestion.criteriaDropped.join('-')}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIndex(idx)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white shadow-[0_4px_14px_rgba(255,90,31,0.3)]'
                        : 'border-white/15 bg-white/[0.06] text-slate-200 hover:border-white/25 hover:bg-white/[0.11]'
                    }`}
                  >
                    <span className="truncate max-w-[140px]">Uden {tabLabel}</span>
                    <span
                      className={`tabular-nums font-bold ${
                        isSelected ? 'text-amber-100' : 'text-[#FF854F]'
                      }`}
                    >
                      {formatSavingsPct(suggestion.savingsPct)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bento Side-by-Side Comparison */}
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

        {/* Explicit What You Give Up + Action Bar (stacked cleanly until xl to prevent 768px squeeze) */}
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
              {active.explanationDa}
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
                  ? `"${getShortCriterionLabel(criteriaDropped[0]!)}"`
                  : 'disse ønsker'}
              </span>
            </button>
          </div>
        </div>

        {/* Sleek Collapsible Obsidian Pareto Value Chart (collapsed by default so Car #1 peeks above the fold) */}
        {matches.length >= 2 && (
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowChart((prev) => !prev)}
                aria-expanded={showChart}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-[10px] border border-white/12 bg-white/[0.05] px-3 text-xs font-semibold text-slate-200 hover:border-white/25 hover:bg-white/[0.1] hover:text-white transition-colors cursor-pointer"
              >
                <BarChart3 className="h-4 w-4 text-[#34D399]" strokeWidth={1.9} />
                <span>
                  {showChart
                    ? 'Skjul interaktiv Pris vs. Kriterier-graf'
                    : 'Vis interaktiv Pris vs. Kriterier-graf'}
                </span>
                {showChart ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" strokeWidth={2} />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" strokeWidth={2} />
                )}
              </button>
              <span className="hidden sm:inline text-xs text-slate-400">
                Klik på et punkt i grafen for at hoppe direkte til bilen
              </span>
            </div>

            {showChart && (
              <div className="mt-3">
                <ParetoValueChart
                  matches={matches}
                  compromises={topSuggestions}
                  selectedCarId={selectedCarId}
                  onSelectCar={onSelectCar}
                  compromiseMinSavingsPct={compromiseMinSavingsPct}
                  theme="obsidian"
                  className="border-white/10 shadow-none"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
