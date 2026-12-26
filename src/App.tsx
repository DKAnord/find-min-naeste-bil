import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CompareDrawer } from './components/compare/CompareDrawer';
import { CompareModal } from './components/compare/CompareModal';
import { CriteriaBuilder, MobileCriteriaDrawer } from './components/criteria';
import { HeaderHero } from './components/layout/HeaderHero';
import { UndoToast } from './components/layout/UndoToast';
import { CarDetailModal } from './components/results/CarDetailModal';
import { ResultsList } from './components/results/ResultsList';
import { SmartCompromiseBanner } from './components/results/SmartCompromiseBanner';
import { getAppTitle } from './config/appConfig';
import { ALL_CARS } from './data/cars';
import { DEFAULT_SEARCH_STATE } from './data/criteria';
import { buildShareableUrl, formatDroppedListDa } from './engine';
import {
  loadFavoritesFromStorage,
  loadInitialUrlState,
  MAX_COMPARE_CARS,
  useAppPersistence,
  useCarMatchDerivations,
} from './hooks/useAppPersistence';
import type {
  CompromiseSuggestion,
  CriterionId,
  MarketMode,
  MatchResult,
  PresetDefinition,
  SearchState,
  SelectedCriterion,
  SortOption,
} from './types/criteria';

interface DroppedUndoSnapshot {
  removed: Array<{ item: SelectedCriterion; index: number }>;
  messageDa: string;
}

export function App() {
  const initial = useMemo(() => loadInitialUrlState(), []);

  const [searchState, setSearchState] = useState<SearchState>(initial.searchState);
  const [compareIds, setCompareIds] = useState<string[]>(initial.compareIds);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => loadFavoritesFromStorage());
  const [showCompromises, setShowCompromises] = useState(true);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [activeDetailMatch, setActiveDetailMatch] = useState<MatchResult | null>(null);
  const [highlightedCarId, setHighlightedCarId] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<DroppedUndoSnapshot | null>(null);

  const highlightTimerRef = useRef<number | null>(null);
  const appTitle = getAppTitle();

  const handleUrlPopState = useCallback(
    ({
      searchState: nextSearchState,
      compareIds: nextCompareIds,
    }: {
      searchState: SearchState;
      compareIds: string[];
    }) => {
      setUndoSnapshot(null);
      setSearchState(nextSearchState);
      setCompareIds(nextCompareIds);
    },
    [],
  );

  useAppPersistence(appTitle, searchState, compareIds, favoriteIds, {
    onPopState: handleUrlPopState,
  });

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const {
    matchOutput,
    compromises,
    cardCompromiseMap,
    compareMatches,
    resolvedDetailMatch,
    mustHaveCount,
    activeFavoritesInMode,
  } = useCarMatchDerivations(
    searchState,
    showCompromises,
    compareIds,
    favoriteIds,
    activeDetailMatch,
  );

  const handleMarketModeChange = useCallback((marketMode: MarketMode) => {
    setSearchState((prev) => ({ ...prev, marketMode }));
  }, []);

  const handleSortChange = useCallback((sortBy: SortOption) => {
    setSearchState((prev) => ({ ...prev, sortBy }));
  }, []);

  const handleResetCriteria = useCallback(() => {
    setUndoSnapshot(null);
    setSearchState((prev) => ({
      ...prev,
      criteria: [],
      compromiseMinSavingsPct: DEFAULT_SEARCH_STATE.compromiseMinSavingsPct,
      maxCompromiseDrop: DEFAULT_SEARCH_STATE.maxCompromiseDrop,
    }));
  }, []);

  const handleApplyPreset = useCallback(
    (nextState: SearchState, _preset: PresetDefinition) => {
      setUndoSnapshot(null);
      setSearchState(nextState);
      setOnlyFavorites(false);
    },
    [],
  );

  const handleRelaxMustHave = useCallback((criterionId: CriterionId) => {
    setSearchState((prev) => ({
      ...prev,
      criteria: prev.criteria.map((c) =>
        c.criterionId === criterionId ? { ...c, mustHave: false } : c,
      ),
    }));
  }, []);

  const handleDropCriteria = useCallback(
    (criteriaIds: CriterionId[]) => {
      const dropSet = new Set(criteriaIds);
      const removed: Array<{ item: SelectedCriterion; index: number }> = [];
      searchState.criteria.forEach((c, index) => {
        if (dropSet.has(c.criterionId)) {
          removed.push({ item: c, index });
        }
      });
      if (removed.length === 0) return;

      const labelDa = formatDroppedListDa(removed.map((r) => r.item.criterionId));
      setUndoSnapshot({
        removed,
        messageDa: `Fjernede ${labelDa} fra dine kriterier`,
      });
      setSearchState((prev) => ({
        ...prev,
        criteria: prev.criteria.filter((c) => !dropSet.has(c.criterionId)),
      }));
    },
    [searchState.criteria],
  );

  const handleUndoDropCriteria = useCallback(() => {
    if (!undoSnapshot) return;
    const toRestore = undoSnapshot.removed;
    setUndoSnapshot(null);
    setSearchState((prev) => {
      const existingIds = new Set(prev.criteria.map((c) => c.criterionId));
      const next = [...prev.criteria];
      for (const { item, index } of [...toRestore].sort((a, b) => a.index - b.index)) {
        if (existingIds.has(item.criterionId)) continue;
        const insertAt = Math.min(Math.max(0, index), next.length);
        next.splice(insertAt, 0, item);
        existingIds.add(item.criterionId);
      }
      return { ...prev, criteria: next };
    });
  }, [undoSnapshot]);

  const handleToggleFavorite = useCallback((carId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(carId)) next.delete(carId);
      else next.add(carId);
      return next;
    });
  }, []);

  const handleToggleCompare = useCallback((carId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(carId)) return prev.filter((id) => id !== carId);
      if (prev.length >= MAX_COMPARE_CARS) return prev;
      return [...prev, carId];
    });
  }, []);

  const handleRemoveCompare = useCallback((carId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== carId);
      if (next.length === 0) setCompareModalOpen(false);
      return next;
    });
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  const handleComparePair = useCallback((baseCarId: string, altCarId: string) => {
    const next = Array.from(new Set([baseCarId, altCarId])).slice(0, MAX_COMPARE_CARS);
    setCompareIds(next);
    setCompareModalOpen(true);
  }, []);

  const handleJumpToCar = useCallback(
    (carId: string) => {
      if (onlyFavorites && !favoriteIds.has(carId)) {
        setOnlyFavorites(false);
      }
      setHighlightedCarId(carId);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedCarId(null);
      }, 3600);
    },
    [onlyFavorites, favoriteIds],
  );

  const handleInspectCompromise = useCallback((compromise: CompromiseSuggestion) => {
    setActiveDetailMatch(compromise.alternativeMatch);
  }, []);

  const getShareUrl = useCallback(
    () => buildShareableUrl(searchState, { compareIds }),
    [searchState, compareIds],
  );

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-[#0F172A] flex flex-col">
      <HeaderHero
        marketMode={searchState.marketMode}
        onMarketModeChange={handleMarketModeChange}
        totalCatalogCount={ALL_CARS.length}
        matchedCount={matchOutput.matches.length}
        activeCriteriaCount={searchState.criteria.length}
        mustHaveCount={mustHaveCount}
        favoritesCount={activeFavoritesInMode}
        showFavoritesOnly={onlyFavorites}
        onToggleFavoritesOnly={() => setOnlyFavorites((v) => !v)}
        compareCount={compareMatches.length}
        onOpenCompare={() => setCompareModalOpen(true)}
        getShareUrl={getShareUrl}
        title={appTitle}
        onOpenMobileCriteria={() => setMobileDrawerOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 pb-28 lg:pb-24">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
          <aside
            aria-label="Kriterie-panel"
            className="hidden lg:block sticky top-[68px] max-h-[calc(100vh-84px)] overflow-y-auto showroom-scrollbar pr-1"
          >
            <CriteriaBuilder
              searchState={searchState}
              onChange={setSearchState}
              onReset={handleResetCriteria}
              matchedCount={matchOutput.matches.length}
              showPresets={true}
              showCompromises={showCompromises}
              onToggleCompromises={setShowCompromises}
            />
          </aside>

          <div className="min-w-0 space-y-5">
            {showCompromises && compromises.length > 0 && (
              <SmartCompromiseBanner
                compromises={compromises}
                matches={matchOutput.matches}
                compromiseMinSavingsPct={searchState.compromiseMinSavingsPct}
                selectedCarId={highlightedCarId}
                onSelectCar={handleJumpToCar}
                onInspectMatch={setActiveDetailMatch}
                onComparePair={handleComparePair}
                onDropCriteria={handleDropCriteria}
              />
            )}

            <ResultsList
              matches={matchOutput.matches}
              blockedByMustHave={matchOutput.blockedByMustHave}
              blockingCriteria={matchOutput.blockingCriteria}
              eligibleCount={matchOutput.eligibleCount}
              searchState={searchState}
              compromises={compromises}
              cardCompromiseMap={cardCompromiseMap}
              favoriteIds={favoriteIds}
              activeFavoritesCount={activeFavoritesInMode}
              compareIds={compareIds}
              highlightedCarId={highlightedCarId}
              onlyFavorites={onlyFavorites}
              showCompromises={showCompromises}
              onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
              onChangeSort={handleSortChange}
              onApplyPreset={handleApplyPreset}
              onRelaxMustHave={handleRelaxMustHave}
              onResetCriteria={handleResetCriteria}
              onOpenDetail={setActiveDetailMatch}
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
              onSelectCarFromChart={handleJumpToCar}
              onInspectCompromise={handleInspectCompromise}
              onComparePair={handleComparePair}
              onDropCriteria={handleDropCriteria}
              onOpenMobileFilters={() => setMobileDrawerOpen(true)}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-border-subtle bg-surface/70 py-5 pb-24 lg:pb-6">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-1.5 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Vejledende danske 2025/2026-priser inkl. registreringsafgift. Tjek altid aktuelle
            kampagner og udstyrspakker på Bilbasen, Biltorvet eller hos importøren.
          </p>
          <p className="shrink-0 tabular-nums">
            {ALL_CARS.length} danske bilvarianter · 100 % lokal i browseren
          </p>
        </div>
      </footer>

      <MobileCriteriaDrawer
        isOpen={mobileDrawerOpen}
        onOpen={() => setMobileDrawerOpen(true)}
        onClose={() => setMobileDrawerOpen(false)}
        searchState={searchState}
        onChange={setSearchState}
        onReset={handleResetCriteria}
        matchedCount={matchOutput.matches.length}
        showCompromises={showCompromises}
        onToggleCompromises={setShowCompromises}
        compareCount={compareMatches.length}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      <div className="hidden lg:block">
        <CompareDrawer
          items={compareMatches}
          maxItems={MAX_COMPARE_CARS}
          onRemove={handleRemoveCompare}
          onClear={handleClearCompare}
          onOpenModal={() => setCompareModalOpen(true)}
        />
      </div>

      <UndoToast
        messageDa={undoSnapshot?.messageDa ?? null}
        onUndo={handleUndoDropCriteria}
        onDismiss={() => setUndoSnapshot(null)}
      />

      <CarDetailModal
        match={resolvedDetailMatch}
        marketMode={searchState.marketMode}
        selectedCriteria={searchState.criteria}
        isFavorite={resolvedDetailMatch ? favoriteIds.has(resolvedDetailMatch.car.id) : false}
        isCompared={resolvedDetailMatch ? compareIds.includes(resolvedDetailMatch.car.id) : false}
        canAddCompare={compareIds.length < MAX_COMPARE_CARS}
        onClose={() => setActiveDetailMatch(null)}
        onToggleFavorite={handleToggleFavorite}
        onToggleCompare={handleToggleCompare}
        onDropCriteria={handleDropCriteria}
        onInspectAlternative={setActiveDetailMatch}
      />

      <CompareModal
        open={compareModalOpen}
        items={compareMatches}
        selectedCriteria={searchState.criteria}
        marketMode={searchState.marketMode}
        onClose={() => setCompareModalOpen(false)}
        onRemove={handleRemoveCompare}
        onSelectCar={(match) => setActiveDetailMatch(match)}
      />
    </div>
  );
}
