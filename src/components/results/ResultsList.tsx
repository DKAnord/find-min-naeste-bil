import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  BarChart3,
  Heart,
  LockOpen,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { BlockingCriterionSummary } from '../../engine/matcher';
import type {
  CompromiseSuggestion,
  CriterionId,
  MatchResult,
  PresetDefinition,
  SearchState,
  SortOption,
} from '../../types/criteria';
import { PresetBar } from '../criteria/PresetBar';
import { ParetoValueChart } from '../visuals/ParetoValueChart';
import { CarMatchCard } from './CarMatchCard';

export type UiSortMode = SortOption | 'best_value';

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

function sortByValueForMoney(results: readonly MatchResult[]): MatchResult[] {
  return [...results].sort((a, b) => {
    const scoreA =
      a.totalCount > 0
        ? (a.fulfilledCount + a.nearMissCount * 0.25) /
          Math.max(1, a.effectivePriceDkk / 100_000)
        : (a.car.warrantyYears * 0.5 + (a.car.wltpRangeKm ?? 400) / 200) /
          Math.max(1, a.effectivePriceDkk / 100_000);
    const scoreB =
      b.totalCount > 0
        ? (b.fulfilledCount + b.nearMissCount * 0.25) /
          Math.max(1, b.effectivePriceDkk / 100_000)
        : (b.car.warrantyYears * 0.5 + (b.car.wltpRangeKm ?? 400) / 200) /
          Math.max(1, b.effectivePriceDkk / 100_000);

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
  onOpenMobileFilters,
}: ResultsListProps) {
  const [useValueSort, setUseValueSort] = useState(false);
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

  const displayedMatches = useMemo(() => {
    const base = onlyFavorites
      ? matches.filter((m) => favoriteIds.has(m.car.id))
      : matches;
    return useValueSort ? sortByValueForMoney(base) : base;
  }, [matches, onlyFavorites, favoriteIds, useValueSort]);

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

  // Ensure a highlighted car (clicked from Pareto chart or Compromise banner) is visible
  const highlightedIndex = highlightedCarId
    ? displayedMatches.findIndex((m) => m.car.id === highlightedCarId)
    : -1;
  const effectiveLimit =
    highlightedIndex >= visibleLimit ? highlightedIndex + 4 : visibleLimit;

  const visibleMatches = displayedMatches.slice(0, effectiveLimit);
  const remainingCount = Math.max(0, displayedMatches.length - visibleMatches.length);

  return (
    <div className="space-y-4">
      {/* Editorial Zero-Criteria Quick-Start Welcome */}
      {!hasCriteria && (
        <section className="rounded-[16px] border border-border-subtle bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-spruce-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-spruce-700">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Afdækkende søgning · ikke bare et filter</span>
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-ink">
                Start med dine ønsker — se både bedste match og hvad du sparer ved kompromiser
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                Vælg frit blandt dine ønsker i panelet. Intet gemmes væk som standard —
                vi rangerer alle{' '}
                <strong className="font-semibold text-ink tabular-nums">
                  {eligibleCount}
                </strong>{' '}
                danske bilvarianter og viser direkte på hver model, hvor meget
                billigere en 4 af 5- eller 6 af 8-bil er sammenlignet med den
                billigste bil, der opfylder alle ønsker.
              </p>
            </div>

            {onOpenMobileFilters && (
              <button
                type="button"
                onClick={onOpenMobileFilters}
                className="lg:hidden inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-spruce-700 px-4 text-sm font-medium text-white hover:bg-spruce-600 transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.85} />
                <span>Vælg kriterier</span>
              </button>
            )}
          </div>

          <PresetBar
            searchState={searchState}
            onApplyPreset={onApplyPreset}
            variant="grid"
            className="mt-5"
          />
        </section>
      )}

      {/* Results Summary & Sort Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-[13px] border border-border-subtle bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-ink tabular-nums">
            {onlyFavorites
              ? `${displayedMatches.length} ${displayedMatches.length === 1 ? 'favorit' : 'favoritter'}`
              : hasCriteria
                ? `${displayedMatches.length} ${displayedMatches.length === 1 ? 'bilvariant' : 'bilvarianter'} matcher dine krav`
                : `Alle ${displayedMatches.length} kuraterede danske bilvarianter`}
          </p>

          {hasCriteria && matches.length > 0 && (
            <span className="text-xs text-ink-muted tabular-nums">
              (bedste opfylder {matches[0]?.fulfilledCount} af{' '}
              {matches[0]?.totalCount})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Favorites quick filter pill */}
          {favoriteIds.size > 0 && (
            <button
              type="button"
              onClick={onToggleOnlyFavorites}
              aria-pressed={onlyFavorites}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-xs font-medium transition-colors cursor-pointer ${
                onlyFavorites
                  ? 'border-missed-ink/30 bg-missed-bg text-missed-ink'
                  : 'border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              <Heart
                className="h-3.5 w-3.5"
                strokeWidth={1.85}
                fill={onlyFavorites ? 'currentColor' : 'none'}
              />
              <span className="tabular-nums">Favoritter ({favoriteIds.size})</span>
            </button>
          )}

          {/* Optional standalone Pareto chart toggle when criteria active but no compromises banner is shown */}
          {hasCriteria &&
            searchState.criteria.length >= 2 &&
            compromises.length === 0 &&
            matches.length >= 2 && (
              <button
                type="button"
                onClick={() => setShowStandaloneChart((prev) => !prev)}
                aria-pressed={showStandaloneChart}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  showStandaloneChart
                    ? 'border-spruce-700 bg-spruce-50 text-spruce-700'
                    : 'border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Pris-graf</span>
              </button>
            )}

          {/* Sort dropdown */}
          <label className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-border-subtle bg-canvas px-2.5 text-xs text-ink-secondary">
            <ArrowDownUp className="h-3.5 w-3.5 text-ink-muted shrink-0" strokeWidth={1.85} />
            <span className="sr-only">Sortér resultater</span>
            <select
              value={activeUiSort}
              onChange={(e) => handleSortSelect(e.target.value as UiSortMode)}
              className="bg-transparent pr-1 text-xs font-medium text-ink focus:outline-none cursor-pointer"
            >
              {SORT_LABELS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.labelDa}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Optional standalone Pareto chart when user opens it with 0 compromises */}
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
          />
        )}

      {/* Empty state: favorites filter active with 0 matches */}
      {onlyFavorites && displayedMatches.length === 0 && (
        <div className="rounded-[14px] border border-border-subtle bg-surface p-6 text-center">
          <p className="text-sm font-semibold text-ink">
            Ingen af dine gemte favoritter matcher de nuværende krav
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Slå favorit-filteret fra for at se alle {matches.length} matchende
            bilvarianter.
          </p>
          <button
            type="button"
            onClick={onToggleOnlyFavorites}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-spruce-700 px-4 text-xs font-semibold text-white hover:bg-spruce-600 transition-colors cursor-pointer"
          >
            Vis alle resultater
          </button>
        </div>
      )}

      {/* Empty state: 0 cars pass all must-have locks */}
      {!onlyFavorites && hasCriteria && displayedMatches.length === 0 && (
        <section className="space-y-4">
          <div className="rounded-[16px] border border-amber-border bg-surface p-5 sm:p-6">
            <h3 className="text-base font-semibold tracking-tight text-ink">
              Ingen bilvarianter opfylder alle dine låste krav samtidigt
            </h3>
            <p className="mt-1 text-sm text-ink-secondary">
              Du kan ændre et låst <strong className="font-semibold text-ink">Skal have</strong>-krav
              til et blødt <strong className="font-semibold text-ink">Ønske</strong> med ét klik — så
              ser du straks de nærmeste biler og smarte kompromiser:
            </p>

            {blockingCriteria.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {blockingCriteria.map((blocker) => (
                  <button
                    key={blocker.criterionId}
                    type="button"
                    onClick={() => onRelaxMustHave(blocker.criterionId)}
                    className="inline-flex items-center gap-2 rounded-[10px] border border-amber-border bg-amber-bg px-3.5 py-2 text-xs font-semibold text-amber-ink hover:bg-amber-border/40 transition-colors cursor-pointer"
                  >
                    <LockOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>Gør &ldquo;{blocker.labelDa}&rdquo; til ønske</span>
                    <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10.5px] font-medium text-ink-secondary tabular-nums">
                      frasorterer {blocker.failedCount}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-border-subtle">
              <button
                type="button"
                onClick={onResetCriteria}
                className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-border-strong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Nulstil alle kriterier</span>
              </button>
            </div>
          </div>

          {blockedByMustHave.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted px-1">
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
        <div className="space-y-3">
          {visibleMatches.map((match, idx) => (
            <CarMatchCard
              key={match.car.id}
              match={match}
              marketMode={searchState.marketMode}
              rank={idx + 1}
              isFavorite={favoriteIds.has(match.car.id)}
              isCompared={compareSet.has(match.car.id)}
              canAddCompare={canAddCompare}
              highlighted={highlightedCarId === match.car.id}
              cardCompromise={
                idx < 3 &&
                (!cheapestTopMatch ||
                  match.fulfilledCount >= cheapestTopMatch.fulfilledCount)
                  ? cardCompromiseMap.get(match.car.id) ?? null
                  : null
              }
              cheapestTopMatch={cheapestTopMatch}
              compromiseMinSavingsPct={searchState.compromiseMinSavingsPct}
              onOpenDetail={onOpenDetail}
              onToggleFavorite={onToggleFavorite}
              onToggleCompare={onToggleCompare}
              onInspectCompromise={onInspectCompromise}
              onComparePair={onComparePair}
            />
          ))}

          {remainingCount > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="inline-flex h-10 items-center justify-center rounded-[10px] border border-border-strong bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                Vis flere ({Math.min(PAGE_SIZE, remainingCount)} af{' '}
                {remainingCount} tilbage)
              </button>
              {remainingCount > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleLimit(displayedMatches.length)}
                  className="inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors cursor-pointer"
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
