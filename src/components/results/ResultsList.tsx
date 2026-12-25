import { useEffect, useMemo, useState } from 'react';
import { type BlockingCriterionSummary } from '../../engine';
import type {
  CompromiseSuggestion,
  CriterionId,
  MatchResult,
  PresetDefinition,
  SearchState,
  SortOption,
} from '../../types/criteria';
import { PresetBar } from '../criteria/PresetBar';
import { ParetoValueChart } from '../visuals';
import { CarMatchCard } from './CarMatchCard';
import {
  MustHaveBlockedSection,
  ResultsToolbar,
} from './ResultsListSections';

export type UiSortMode = SortOption;
export type ResultsViewTab = 'all' | 'cheaper_compromises';

export interface ResultsListProps {
  matches: MatchResult[];
  blockedByMustHave: MatchResult[];
  blockingCriteria: BlockingCriterionSummary[];
  eligibleCount: number;
  searchState: SearchState;
  compromises: CompromiseSuggestion[];
  cardCompromiseMap: Map<string, CompromiseSuggestion>;
  favoriteIds: Set<string>;
  activeFavoritesCount?: number;
  compareIds: string[];
  highlightedCarId: string | null;
  onlyFavorites: boolean;
  showCompromises?: boolean;
  onToggleOnlyFavorites: () => void;
  onChangeSort: (sortBy: SortOption) => void;
  onApplyPreset: (nextState: SearchState, preset: PresetDefinition) => void;
  onRelaxMustHave: (criterionId: CriterionId) => void;
  onResetCriteria: () => void;
  onOpenDetail: (match: MatchResult) => void;
  onToggleFavorite: (carId: string) => void;
  onToggleCompare: (carId: string) => void;
  onSelectCarFromChart: (carId: string) => void;
  onInspectCompromise: (compromise: CompromiseSuggestion) => void;
  onComparePair: (baseCarId: string, altCarId: string) => void;
  onDropCriteria?: (criteriaIds: CriterionId[]) => void;
  onOpenMobileFilters?: () => void;
}

const PAGE_SIZE = 24;

export function ResultsList({
  matches,
  blockedByMustHave,
  blockingCriteria,
  eligibleCount,
  searchState,
  compromises,
  cardCompromiseMap,
  favoriteIds,
  activeFavoritesCount,
  compareIds,
  highlightedCarId,
  onlyFavorites,
  showCompromises = true,
  onToggleOnlyFavorites,
  onChangeSort,
  onApplyPreset,
  onRelaxMustHave,
  onResetCriteria,
  onOpenDetail,
  onToggleFavorite,
  onToggleCompare,
  onSelectCarFromChart,
  onInspectCompromise,
  onComparePair,
  onDropCriteria,
}: ResultsListProps) {
  const [viewTab, setViewTab] = useState<ResultsViewTab>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [showStandaloneChart, setShowStandaloneChart] = useState(false);

  const handleSortSelect = (next: SortOption) => {
    setVisibleLimit(PAGE_SIZE);
    onChangeSort(next);
  };

  const handleSelectTab = (tab: ResultsViewTab) => {
    setViewTab(tab);
    setVisibleLimit(PAGE_SIZE);
  };

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);
  const canAddCompare = compareIds.length < 3;
  const hasCriteria = searchState.criteria.length > 0;

  const cheapestTopMatch = useMemo<MatchResult | null>(() => {
    if (searchState.criteria.length < 2 || matches.length < 2) {
      return null;
    }
    let topFulfilled = 0;
    for (const m of matches) {
      if (m.fulfilledCount > topFulfilled) {
        topFulfilled = m.fulfilledCount;
      }
    }
    if (topFulfilled < 1) {
      return null;
    }
    const topTier = matches.filter((m) => m.fulfilledCount === topFulfilled);
    topTier.sort((a, b) => {
      if (a.effectivePriceDkk !== b.effectivePriceDkk) {
        return a.effectivePriceDkk - b.effectivePriceDkk;
      }
      if (b.nearMissCount !== a.nearMissCount) {
        return b.nearMissCount - a.nearMissCount;
      }
      return b.car.warrantyYears - a.car.warrantyYears;
    });
    return topTier[0] ?? null;
  }, [matches, searchState.criteria.length]);

  const cheaperCompromiseMatches = useMemo(() => {
    if (!cheapestTopMatch) return [];
    return matches
      .filter(
        (m) =>
          m.fulfilledCount < cheapestTopMatch.fulfilledCount &&
          m.effectivePriceDkk <= cheapestTopMatch.effectivePriceDkk - 5000,
      )
      .sort((a, b) => {
        if (b.fulfilledCount !== a.fulfilledCount) {
          return b.fulfilledCount - a.fulfilledCount;
        }
        return a.effectivePriceDkk - b.effectivePriceDkk;
      });
  }, [matches, cheapestTopMatch]);

  useEffect(() => {
    if (viewTab === 'cheaper_compromises' && cheaperCompromiseMatches.length === 0) {
      setViewTab('all');
    }
  }, [viewTab, cheaperCompromiseMatches.length]);

  useEffect(() => {
    if (!highlightedCarId || viewTab !== 'cheaper_compromises') return;
    const existsInTab = cheaperCompromiseMatches.some((m) => m.car.id === highlightedCarId);
    if (!existsInTab) {
      setViewTab('all');
    }
  }, [highlightedCarId, viewTab, cheaperCompromiseMatches]);

  const bannerCompromiseKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const c of compromises.slice(0, 3)) {
      keys.add(`${c.baseMatch.car.id}->${c.alternativeMatch.car.id}`);
    }
    return keys;
  }, [compromises]);

  const topFulfilledCount = useMemo(() => {
    let max = 0;
    for (const m of matches) {
      if (m.fulfilledCount > max) max = m.fulfilledCount;
    }
    return max;
  }, [matches]);

  const displayedMatches = useMemo(() => {
    const source = viewTab === 'cheaper_compromises' ? cheaperCompromiseMatches : matches;
    return onlyFavorites ? source.filter((m) => favoriteIds.has(m.car.id)) : source;
  }, [viewTab, cheaperCompromiseMatches, matches, onlyFavorites, favoriteIds]);

  const highlightedIndex = highlightedCarId
    ? displayedMatches.findIndex((m) => m.car.id === highlightedCarId)
    : -1;
  const effectiveLimit =
    highlightedIndex >= visibleLimit ? highlightedIndex + 4 : visibleLimit;

  useEffect(() => {
    if (!highlightedCarId || highlightedIndex < 0) return;

    if (highlightedIndex >= visibleLimit) {
      setVisibleLimit((prev) => Math.max(prev, highlightedIndex + 4));
    }

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const el = document.getElementById(`car-card-${highlightedCarId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [highlightedCarId, highlightedIndex, visibleLimit]);

  const displayedFavoritesCount = activeFavoritesCount ?? favoriteIds.size;
  const visibleMatches = displayedMatches.slice(0, effectiveLimit);
  const remainingCount = Math.max(0, displayedMatches.length - visibleMatches.length);

  return (
    <div className="space-y-4">
      {!hasCriteria && (
        <section className="rounded-[18px] border border-slate-200/90 bg-white p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
          <div className="max-w-[65ch]">
            <h2 className="text-base sm:text-[17px] font-bold tracking-[-0.02em] text-[#0F172A] text-balance">
              Udforsk alle {eligibleCount} danske bilvarianter — eller vælg dine ønsker
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 text-pretty">
              Tilføj krav i panelet (eller vælg en skabelon) for at se rangering,
              gennemsigtige tilvalgspriser og hvor meget du sparer ved et klogt
              kompromis.
            </p>
          </div>

          <div className="mt-3.5 border-t border-slate-200/75 pt-3 lg:hidden">
            <PresetBar
              searchState={searchState}
              onApplyPreset={onApplyPreset}
              variant="compact"
            />
          </div>
        </section>
      )}

      <ResultsToolbar
        matches={matches}
        displayedMatchesCount={displayedMatches.length}
        cheaperCompromiseCount={cheaperCompromiseMatches.length}
        cheapestTopMatch={cheapestTopMatch}
        topFulfilledCount={topFulfilledCount}
        hasCriteria={hasCriteria}
        criteriaCount={searchState.criteria.length}
        compromisesCount={compromises.length}
        viewTab={viewTab}
        onlyFavorites={onlyFavorites}
        displayedFavoritesCount={displayedFavoritesCount}
        showStandaloneChart={showStandaloneChart}
        sortBy={searchState.sortBy}
        onToggleOnlyFavorites={onToggleOnlyFavorites}
        onToggleStandaloneChart={() => setShowStandaloneChart((prev) => !prev)}
        onSelectSort={handleSortSelect}
        onSelectTab={handleSelectTab}
      />

      {showStandaloneChart &&
        hasCriteria &&
        compromises.length === 0 &&
        matches.length >= 2 && (
          <ParetoValueChart
            matches={matches}
            compromises={[]}
            selectedCarId={highlightedCarId}
            onSelectCar={onSelectCarFromChart}
            compromiseMinSavingsPct={searchState.compromiseMinSavingsPct}
            theme="obsidian"
          />
        )}

      {onlyFavorites && displayedMatches.length === 0 && (
        <div className="rounded-[16px] border border-slate-200 bg-white p-6 text-center">
          <p className="text-sm font-bold text-[#0F172A]">
            Ingen af dine gemte favoritter matcher de nuværende krav
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Slå favorit-filteret fra for at se alle {matches.length} matchende
            bilvarianter.
          </p>
          <button
            type="button"
            onClick={onToggleOnlyFavorites}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#0B0F14] px-4 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            Vis alle resultater
          </button>
        </div>
      )}

      {!onlyFavorites && hasCriteria && displayedMatches.length === 0 && (
        <MustHaveBlockedSection
          blockedByMustHave={blockedByMustHave}
          blockingCriteria={blockingCriteria}
          searchState={searchState}
          favoriteIds={favoriteIds}
          compareSet={compareSet}
          canAddCompare={canAddCompare}
          highlightedCarId={highlightedCarId}
          onRelaxMustHave={onRelaxMustHave}
          onResetCriteria={onResetCriteria}
          onOpenDetail={onOpenDetail}
          onToggleFavorite={onToggleFavorite}
          onToggleCompare={onToggleCompare}
        />
      )}

      {visibleMatches.length > 0 && (
        <div className="space-y-3.5">
          {visibleMatches.map((match, idx) => {
            const rawTip =
              viewTab === 'all' &&
              idx < 3 &&
              (!cheapestTopMatch || match.fulfilledCount >= cheapestTopMatch.fulfilledCount)
                ? cardCompromiseMap.get(match.car.id) ?? null
                : null;

            const deduplicatedTip =
              rawTip &&
              !bannerCompromiseKeys.has(
                `${rawTip.baseMatch.car.id}->${rawTip.alternativeMatch.car.id}`,
              )
                ? rawTip
                : null;

            return (
              <CarMatchCard
                key={match.car.id}
                match={match}
                marketMode={searchState.marketMode}
                selectedCriteria={searchState.criteria}
                rank={viewTab === 'all' ? idx + 1 : undefined}
                isTopMatch={
                  viewTab === 'all' &&
                  searchState.sortBy === 'best_match' &&
                  idx === 0 &&
                  match.totalCount > 0
                }
                isFavorite={favoriteIds.has(match.car.id)}
                isCompared={compareSet.has(match.car.id)}
                canAddCompare={canAddCompare}
                highlighted={highlightedCarId === match.car.id}
                showOptionSavingsTip={showCompromises}
                cardCompromise={deduplicatedTip}
                cheapestTopMatch={cheapestTopMatch}
                compromiseMinSavingsPct={searchState.compromiseMinSavingsPct}
                onOpenDetail={onOpenDetail}
                onToggleFavorite={onToggleFavorite}
                onToggleCompare={onToggleCompare}
                onInspectCompromise={onInspectCompromise}
                onComparePair={onComparePair}
                onDropCriteria={onDropCriteria}
              />
            );
          })}

          {remainingCount > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-[11px] border border-slate-300 bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Vis flere ({Math.min(PAGE_SIZE, remainingCount)} af {remainingCount} tilbage)
              </button>
              {remainingCount > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleLimit(displayedMatches.length)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-[11px] px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  Vis alle {displayedMatches.length}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
