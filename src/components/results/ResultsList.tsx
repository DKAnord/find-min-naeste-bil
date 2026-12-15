import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  BarChart3,
  Heart,
  LockOpen,
  RotateCcw,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { computeValueScore, type BlockingCriterionSummary } from '../../engine';
import type {
  CompromiseSuggestion,
  CriterionId,
  MatchResult,
  PresetDefinition,
  SearchState,
  SortOption,
} from '../../types/criteria';
import { PresetBar } from '../criteria/PresetBar';
import { CriterionIcon, ParetoValueChart } from '../visuals';
import { CarMatchCard } from './CarMatchCard';

export type UiSortMode = SortOption | 'best_value';
export type ResultsViewTab = 'all' | 'cheaper_compromises';

export interface ResultsListProps {
  matches: MatchResult[];
  blockedByMustHave: MatchResult[];
  blockingCriteria: BlockingCriterionSummary[];
  eligibleCount: number;
  searchState: SearchState;
  compromises: CompromiseSuggestion[];
  /** Per-card inline smart compromise tip map (carId -> CompromiseSuggestion). */
  cardCompromiseMap: Map<string, CompromiseSuggestion>;
  favoriteIds: Set<string>;
  /** Count of favorites eligible in the active market mode (matches HeaderHero). */
  activeFavoritesCount?: number;
  compareIds: string[];
  highlightedCarId: string | null;
  onlyFavorites: boolean;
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
  onOpenMobileFilters?: () => void;
}

const SORT_LABELS: Array<{ value: UiSortMode; labelDa: string }> = [
  { value: 'best_match', labelDa: 'Bedste match' },
  { value: 'lowest_price', labelDa: 'Laveste pris' },
  { value: 'best_value', labelDa: 'Mest værdi for pengene' },
  { value: 'highest_range', labelDa: 'Længst rækkevidde' },
  { value: 'largest_trunk', labelDa: 'Størst bagagerum' },
  { value: 'highest_tow', labelDa: 'Højest trækvægt' },
];

const PAGE_SIZE = 24;

function sortByValueForMoney(
  results: readonly MatchResult[],
  criteria: SearchState['criteria'],
): MatchResult[] {
  return [...results].sort((a, b) => {
    const scoreA = computeValueScore(a, criteria);
    const scoreB = computeValueScore(b, criteria);

    if (Math.abs(scoreB - scoreA) > 1e-6) {
      return scoreB - scoreA;
    }
    if (b.fulfilledCount !== a.fulfilledCount) {
      return b.fulfilledCount - a.fulfilledCount;
    }
    return a.effectivePriceDkk - b.effectivePriceDkk;
  });
}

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
}: ResultsListProps) {
  const [useValueSort, setUseValueSort] = useState(false);
  const [viewTab, setViewTab] = useState<ResultsViewTab>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [showStandaloneChart, setShowStandaloneChart] = useState(false);

  const activeUiSort: UiSortMode = useValueSort
    ? 'best_value'
    : searchState.sortBy;

  const handleSortSelect = (next: UiSortMode) => {
    setVisibleLimit(PAGE_SIZE);
    if (next === 'best_value') {
      setUseValueSort(true);
    } else {
      setUseValueSort(false);
      onChangeSort(next);
    }
  };

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);
  const canAddCompare = compareIds.length < 3;
  const hasCriteria = searchState.criteria.length > 0;

  // Cheapest car among the highest fulfilled tier (benchmark for "afdækkende søgning" savings lines)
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

  // All cheaper lower-tier matches (>= 5.000 kr. below cheapestTopMatch) for the 1-click tab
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

  // Reset tab if no cheaper compromises exist anymore
  useEffect(() => {
    if (viewTab === 'cheaper_compromises' && cheaperCompromiseMatches.length === 0) {
      setViewTab('all');
    }
  }, [viewTab, cheaperCompromiseMatches.length]);

  // If user clicks a Pareto dot that isn't in the active compromises tab, switch to 'all'
  useEffect(() => {
    if (!highlightedCarId || viewTab !== 'cheaper_compromises') return;
    const existsInTab = cheaperCompromiseMatches.some(
      (m) => m.car.id === highlightedCarId,
    );
    if (!existsInTab) {
      setViewTab('all');
    }
  }, [highlightedCarId, viewTab, cheaperCompromiseMatches]);

  // Deduplicate banner-featured compromises so Card #1 doesn't repeat SmartCompromiseBanner verbatim
  const bannerCompromiseKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const c of compromises.slice(0, 3)) {
      keys.add(`${c.baseMatch.car.id}->${c.alternativeMatch.car.id}`);
    }
    return keys;
  }, [compromises]);

  const displayedMatches = useMemo(() => {
    const source =
      viewTab === 'cheaper_compromises' ? cheaperCompromiseMatches : matches;
    const filtered = onlyFavorites
      ? source.filter((m) => favoriteIds.has(m.car.id))
      : source;
    return useValueSort
      ? sortByValueForMoney(filtered, searchState.criteria)
      : filtered;
  }, [
    viewTab,
    cheaperCompromiseMatches,
    matches,
    onlyFavorites,
    favoriteIds,
    useValueSort,
    searchState.criteria,
  ]);

  // Permanently expand visibleLimit when jumping to a car beyond PAGE_SIZE (so it never vanishes after highlight clears!)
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
      {/* Zero-Criteria Welcome: concise on desktop (no duplicate presets!), grid presets on mobile/tablet */}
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

          {/* Presets only on < lg where the left CriteriaBuilder sidebar is inside the mobile drawer */}
          <div className="mt-4 lg:hidden">
            <PresetBar
              searchState={searchState}
              onApplyPreset={onApplyPreset}
              variant="grid"
            />
          </div>
        </section>
      )}

      {/* Results Summary, 1-Click Compromise Tab & Sort Toolbar */}
      <div className="flex flex-col gap-3 rounded-[15px] border border-slate-200/90 bg-white px-4 py-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold text-[#0F172A] tabular-nums">
              {onlyFavorites
                ? `${displayedMatches.length} ${displayedMatches.length === 1 ? 'favorit' : 'favoritter'}`
                : viewTab === 'cheaper_compromises'
                  ? `${displayedMatches.length} billigere kompromis-${displayedMatches.length === 1 ? 'alternativ' : 'alternativer'}`
                  : hasCriteria
                    ? `${displayedMatches.length} ${displayedMatches.length === 1 ? 'bilvariant' : 'bilvarianter'} matcher dine krav`
                    : `Alle ${displayedMatches.length} kuraterede danske bilvarianter`}
            </p>

            {hasCriteria && matches.length > 0 && viewTab === 'all' && (
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                (bedste opfylder {matches[0]?.fulfilledCount} af{' '}
                {matches[0]?.totalCount})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {displayedFavoritesCount > 0 && (
              <button
                type="button"
                onClick={onToggleOnlyFavorites}
                aria-pressed={onlyFavorites}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  onlyFavorites
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300 hover:text-[#0F172A]'
                }`}
              >
                <Heart
                  className="h-3.5 w-3.5"
                  strokeWidth={1.9}
                  fill={onlyFavorites ? 'currentColor' : 'none'}
                />
                <span className="tabular-nums">
                  Favoritter ({displayedFavoritesCount})
                </span>
              </button>
            )}

            {/* Standalone Obsidian Pareto chart toggle when 0 banner compromises exist */}
            {hasCriteria &&
              searchState.criteria.length >= 2 &&
              compromises.length === 0 &&
              matches.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setShowStandaloneChart((prev) => !prev)}
                  aria-pressed={showStandaloneChart}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    showStandaloneChart
                      ? 'border-[#0B0F14] bg-[#0B0F14] text-white'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300 hover:text-[#0F172A]'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.9} />
                  <span>Pris-graf</span>
                </button>
              )}

            {/* Only display sort dropdown when there are results to sort */}
            {displayedMatches.length > 0 && (
              <label className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs text-slate-600">
                <ArrowDownUp className="h-3.5 w-3.5 text-slate-500 shrink-0" strokeWidth={1.9} />
                <span className="sr-only">Sortér resultater</span>
                <select
                  value={activeUiSort}
                  onChange={(e) => handleSortSelect(e.target.value as UiSortMode)}
                  className="bg-transparent pr-1 text-xs font-semibold text-[#0F172A] focus:outline-none cursor-pointer"
                >
                  {SORT_LABELS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.labelDa}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        {/* 1-Click Persona 6 View Tabs: Alle matches vs. Billigere kompromiser */}
        {hasCriteria && cheaperCompromiseMatches.length > 0 && (
          <div
            role="tablist"
            aria-label="Filtrér resultatvisning"
            className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'all'}
              onClick={() => {
                setViewTab('all');
                setVisibleLimit(PAGE_SIZE);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewTab === 'all'
                  ? 'border-[#0B0F14] bg-[#0B0F14] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>Alle matches</span>
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  viewTab === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {matches.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'cheaper_compromises'}
              onClick={() => {
                setViewTab('cheaper_compromises');
                setVisibleLimit(PAGE_SIZE);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewTab === 'cheaper_compromises'
                  ? 'border-[#EA580C] bg-[#FF5A1F] text-white shadow-[0_4px_14px_rgba(255,90,31,0.28)]'
                  : 'border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412] hover:bg-[#FFEDD5]'
              }`}
            >
              <TrendingDown className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
              <span>Billigere kompromiser</span>
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold ${
                  viewTab === 'cheaper_compromises'
                    ? 'bg-white/25 text-white'
                    : 'bg-white text-[#C2410C]'
                }`}
              >
                {cheaperCompromiseMatches.length}
              </span>
            </button>

            {viewTab === 'cheaper_compromises' && cheapestTopMatch && (
              <span className="text-xs text-slate-600 tabular-nums">
                Viser modeller der er mindst 5.000 kr. billigere end{' '}
                <strong className="font-semibold text-[#0F172A]">
                  {cheapestTopMatch.car.brand} {cheapestTopMatch.car.model}
                </strong>{' '}
                ({cheapestTopMatch.fulfilledCount}/{cheapestTopMatch.totalCount})
              </span>
            )}
          </div>
        )}
      </div>

      {/* Optional standalone Obsidian Pareto chart when user toggles it with 0 banner compromises */}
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

      {/* Empty state: favorites filter active with 0 matches */}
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

      {/* Empty state: 0 cars pass all must-have locks */}
      {!onlyFavorites && hasCriteria && displayedMatches.length === 0 && (
        <section className="space-y-4">
          <div className="rounded-[18px] border border-[#FDBA74] bg-white p-5 sm:p-6 shadow-[0_4px_16px_rgba(15,23,42,0.05)]">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] border border-[#FDBA74]/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#9A3412]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Ingen biler opfylder alle låste krav</span>
            </div>
            <h3 className="mt-2 text-base font-bold tracking-tight text-[#0F172A]">
              Lås et krav op til et ønske for at se de nærmeste biler
            </h3>
            <p className="mt-1 text-sm text-slate-600 max-w-[65ch] text-pretty">
              Du kan ændre et låst <strong className="font-semibold text-[#0F172A]">Skal have</strong>-krav
              til et blødt <strong className="font-semibold text-[#0F172A]">Ønske</strong> med ét klik — så
              ser du straks hele feltet og hvad du sparer:
            </p>

            {blockingCriteria.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {blockingCriteria.map((blocker) => (
                  <button
                    key={blocker.criterionId}
                    type="button"
                    onClick={() => onRelaxMustHave(blocker.criterionId)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#FDBA74] bg-[#FFF7ED] px-3.5 py-2 text-xs font-semibold text-[#9A3412] hover:bg-[#FFEDD5] transition-colors cursor-pointer"
                  >
                    <CriterionIcon
                      criterionId={blocker.criterionId}
                      size={14}
                      tone="current"
                    />
                    <LockOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>Gør &ldquo;{blocker.labelDa}&rdquo; til ønske</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                      frasorterer {blocker.failedCount}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onResetCriteria}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
                <span>Nulstil alle kriterier</span>
              </button>
            </div>
          </div>

          {blockedByMustHave.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
                Tættest på dine ønsker (mangler ét eller flere låste krav)
              </h4>
              {blockedByMustHave.slice(0, 3).map((match) => (
                <CarMatchCard
                  key={match.car.id}
                  match={match}
                  marketMode={searchState.marketMode}
                  isFavorite={favoriteIds.has(match.car.id)}
                  isCompared={compareSet.has(match.car.id)}
                  canAddCompare={canAddCompare}
                  highlighted={highlightedCarId === match.car.id}
                  onOpenDetail={onOpenDetail}
                  onToggleFavorite={onToggleFavorite}
                  onToggleCompare={onToggleCompare}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Ranked Car Cards */}
      {visibleMatches.length > 0 && (
        <div className="space-y-3.5">
          {visibleMatches.map((match, idx) => {
            const rawTip =
              viewTab === 'all' &&
              idx < 3 &&
              (!cheapestTopMatch ||
                match.fulfilledCount >= cheapestTopMatch.fulfilledCount)
                ? cardCompromiseMap.get(match.car.id) ?? null
                : null;

            // Suppress verbatim duplication on Card #1..3 if SmartCompromiseBanner already displays this exact pair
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
                rank={viewTab === 'all' ? idx + 1 : undefined}
                isFavorite={favoriteIds.has(match.car.id)}
                isCompared={compareSet.has(match.car.id)}
                canAddCompare={canAddCompare}
                highlighted={highlightedCarId === match.car.id}
                cardCompromise={deduplicatedTip}
                cheapestTopMatch={cheapestTopMatch}
                compromiseMinSavingsPct={searchState.compromiseMinSavingsPct}
                onOpenDetail={onOpenDetail}
                onToggleFavorite={onToggleFavorite}
                onToggleCompare={onToggleCompare}
                onInspectCompromise={onInspectCompromise}
                onComparePair={onComparePair}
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
                Vis flere ({Math.min(PAGE_SIZE, remainingCount)} af{' '}
                {remainingCount} tilbage)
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
