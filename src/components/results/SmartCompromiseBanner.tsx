import { useEffect, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  Sparkles,
  TrendingDown,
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
import { ParetoValueChart } from '../visuals';
import {
  SmartCompromiseBentoComparison,
  SmartCompromiseTradeoffBar,
} from './SmartCompromiseCards';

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

        <SmartCompromiseBentoComparison
          baseMatch={baseMatch}
          alternativeMatch={alternativeMatch}
          benchmarkLabel={benchmarkLabel}
          baseOptionsTotal={baseOptionsTotal}
          sameCarSuffix={sameCarSuffix}
          savingsDkk={savingsDkk}
          savingsPct={savingsPct}
          onSelectCar={onSelectCar}
          onInspectMatch={onInspectMatch}
        />

        <SmartCompromiseTradeoffBar
          droppedDetails={droppedDetails}
          explanationDa={active.explanationDa}
          isSameCarOptionDrop={isSameCarOptionDrop}
          baseMatch={baseMatch}
          alternativeMatch={alternativeMatch}
          criteriaDropped={criteriaDropped}
          singleDroppedLabel={
            criteriaDropped[0] ? getShortCriterionLabel(criteriaDropped[0]) : ''
          }
          onInspectMatch={onInspectMatch}
          onComparePair={onComparePair}
          onDropCriteria={onDropCriteria}
        />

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
