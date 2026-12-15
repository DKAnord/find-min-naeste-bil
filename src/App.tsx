import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CompareDrawer } from './components/compare/CompareDrawer';
import { CompareModal } from './components/compare/CompareModal';
import {
  CriteriaBuilder,
  MobileCriteriaDrawer,
} from './components/criteria';
import { HeaderHero } from './components/layout/HeaderHero';
import { CarDetailModal } from './components/results/CarDetailModal';
import { ResultsList } from './components/results/ResultsList';
import { SmartCompromiseBanner } from './components/results/SmartCompromiseBanner';
import { getAppTitle } from './config/appConfig';
import { ALL_CARS } from './data/cars';
import { DEFAULT_SEARCH_STATE } from './data/criteria';
import {
  buildShareableUrl,
  decodeSearchStateFromParams,
  findCompromiseForMatch,
  findTopCompromises,
  matchCarsDetailed,
  syncSearchStateToUrl,
} from './engine';
import type {
  CompromiseSuggestion,
  CriterionId,
  MarketMode,
  MatchResult,
  PresetDefinition,
  SearchState,
  SortOption,
} from './types/criteria';

const FAVORITES_STORAGE_KEY = 'find-min-naeste-bil:favorites:v1';
const MAX_COMPARE_CARS = 3;

const VALID_CAR_IDS = new Set(ALL_CARS.map((car) => car.id));

function loadInitialUrlState(): {
  searchState: SearchState;
  compareIds: string[];
} {
  if (typeof window === 'undefined') {
    return {
      searchState: { ...DEFAULT_SEARCH_STATE, criteria: [] },
      compareIds: [],
    };
  }
  const decoded = decodeSearchStateFromParams(window.location.search);
  const validCompareIds = decoded.compareIds.filter((id) =>
    VALID_CAR_IDS.has(id),
  );
  return {
    searchState: decoded.state,
    compareIds: validCompareIds,
  };
}

function loadFavoritesFromStorage(): Set<string> {
  if (typeof window === 'undefined') {
    return new Set();
  }
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (id): id is string =>
          typeof id === 'string' && VALID_CAR_IDS.has(id),
      ),
    );
  } catch {
    return new Set();
  }
}

export function App() {
  const initial = useMemo(() => loadInitialUrlState(), []);

  const [searchState, setSearchState] = useState<SearchState>(
    initial.searchState,
  );
  const [compareIds, setCompareIds] = useState<string[]>(initial.compareIds);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() =>
    loadFavoritesFromStorage(),
  );
  const [showCompromises, setShowCompromises] = useState(true);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [activeDetailMatch, setActiveDetailMatch] =
    useState<MatchResult | null>(null);
  const [highlightedCarId, setHighlightedCarId] = useState<string | null>(null);

  const highlightTimerRef = useRef<number | null>(null);
  const appTitle = getAppTitle();

  // Keep document.title synced with personalized title ("Find Ronni's næste bil" by default)
  useEffect(() => {
    document.title = appTitle;
  }, [appTitle]);

  // Keep URL query string synced cleanly without reload (preserving ?navn=...)
  useEffect(() => {
    syncSearchStateToUrl(searchState, { compareIds });
  }, [searchState, compareIds]);

  // Persist favorites locally
  useEffect(() => {
    try {
      window.localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(Array.from(favoriteIds)),
      );
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [favoriteIds]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Core matching engine evaluation
  const matchOutput = useMemo(
    () => matchCarsDetailed(ALL_CARS, searchState),
    [searchState],
  );

  // Lookup map across all eligible matches (for compare modal & detail sync)
  const matchById = useMemo(() => {
    const map = new Map<string, MatchResult>();
    for (const m of matchOutput.allEligible) {
      map.set(m.car.id, m);
    }
    return map;
  }, [matchOutput.allEligible]);

  // Top Pareto Smart Compromises
  const compromises = useMemo(() => {
    if (!showCompromises) return [];
    return findTopCompromises(matchOutput.matches, {
      compromiseMinSavingsPct: searchState.compromiseMinSavingsPct,
      maxCompromiseDrop: searchState.maxCompromiseDrop,
      maxResults: 3,
    });
  }, [
    showCompromises,
    matchOutput.matches,
    searchState.compromiseMinSavingsPct,
    searchState.maxCompromiseDrop,
  ]);

  // Per-card inline smart compromise tips for the top 3 matching cars
  const cardCompromiseMap = useMemo(() => {
    const map = new Map<string, CompromiseSuggestion>();
    if (!showCompromises || searchState.criteria.length < 2) {
      return map;
    }
    const topThree = matchOutput.matches.slice(0, 3);
    for (const match of topThree) {
      const tip = findCompromiseForMatch(match, matchOutput.matches, {
        compromiseMinSavingsPct: searchState.compromiseMinSavingsPct,
        maxCompromiseDrop: searchState.maxCompromiseDrop,
      });
      if (tip) {
        map.set(match.car.id, tip);
      }
    }
    return map;
  }, [
    showCompromises,
    searchState.criteria.length,
    searchState.compromiseMinSavingsPct,
    searchState.maxCompromiseDrop,
    matchOutput.matches,
  ]);

  // Resolve pinned compare cars against current evaluation
  const compareMatches = useMemo(() => {
    const resolved: MatchResult[] = [];
    for (const id of compareIds) {
      const m = matchById.get(id);
      if (m) resolved.push(m);
    }
    return resolved;
  }, [compareIds, matchById]);

  // Keep detail modal synced if user tweaks criteria while viewing a car
  const resolvedDetailMatch = useMemo(() => {
    if (!activeDetailMatch) return null;
    // If this was a synthetic same-car option-drop compromise preview, keep it as-is
    const live = matchById.get(activeDetailMatch.car.id);
    if (!live) return activeDetailMatch;
    if (live.effectivePriceDkk !== activeDetailMatch.effectivePriceDkk) {
      return activeDetailMatch;
    }
    return live;
  }, [activeDetailMatch, matchById]);

  const handleMarketModeChange = useCallback((marketMode: MarketMode) => {
    setSearchState((prev) => ({ ...prev, marketMode }));
  }, []);

  const handleSortChange = useCallback((sortBy: SortOption) => {
    setSearchState((prev) => ({ ...prev, sortBy }));
  }, []);

  const handleResetCriteria = useCallback(() => {
    setSearchState((prev) => ({
      ...prev,
      criteria: [],
      compromiseMinSavingsPct: DEFAULT_SEARCH_STATE.compromiseMinSavingsPct,
      maxCompromiseDrop: DEFAULT_SEARCH_STATE.maxCompromiseDrop,
    }));
  }, []);

  const handleApplyPreset = useCallback(
    (nextState: SearchState, _preset: PresetDefinition) => {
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

  const handleDropCriteria = useCallback((criteriaIds: CriterionId[]) => {
    const dropSet = new Set(criteriaIds);
    setSearchState((prev) => ({
      ...prev,
      criteria: prev.criteria.filter((c) => !dropSet.has(c.criterionId)),
    }));
  }, []);

  const handleToggleFavorite = useCallback((carId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(carId)) {
        next.delete(carId);
      } else {
        next.add(carId);
      }
      return next;
    });
  }, []);

  const handleToggleCompare = useCallback((carId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(carId)) {
        return prev.filter((id) => id !== carId);
      }
      if (prev.length >= MAX_COMPARE_CARS) {
        return prev;
      }
      return [...prev, carId];
    });
  }, []);

  const handleRemoveCompare = useCallback((carId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== carId);
      if (next.length === 0) {
        setCompareModalOpen(false);
      }
      return next;
    });
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  const handleComparePair = useCallback(
    (baseCarId: string, altCarId: string) => {
      const next = Array.from(new Set([baseCarId, altCarId])).slice(
        0,
        MAX_COMPARE_CARS,
      );
      setCompareIds(next);
      setCompareModalOpen(true);
    },
    [],
  );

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

      // Scroll smoothly after React expands visible list if needed
      window.requestAnimationFrame(() => {
        const el = document.getElementById(`car-card-${carId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    },
    [onlyFavorites, favoriteIds],
  );

  const handleInspectCompromise = useCallback(
    (compromise: CompromiseSuggestion) => {
      setActiveDetailMatch(compromise.alternativeMatch);
    },
    [],
  );

  const getShareUrl = useCallback(
    () => buildShareableUrl(searchState, { compareIds }),
    [searchState, compareIds],
  );

  const mustHaveCount = useMemo(
    () => searchState.criteria.filter((c) => c.mustHave).length,
    [searchState.criteria],
  );

  const activeFavoritesInMode = useMemo(() => {
    let count = 0;
    for (const id of favoriteIds) {
      if (matchById.has(id)) count += 1;
    }
    return count;
  }, [favoriteIds, matchById]);

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Bespoke Scandinavian Showroom Header + Sticky Sub-Header */}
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

      {/* Main 2-Column Responsive Workspace */}
      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 pb-28 lg:pb-24">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
          {/* Desktop Sticky Criteria Sidebar */}
          <aside
            aria-label="Kriterie-panel"
            className="hidden lg:block sticky top-[68px] max-h-[calc(100vh-84px)] overflow-y-auto showroom-scrollbar rounded-[16px] border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)]"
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

          {/* Right Content Column: Smart Kompromis Showcase + Ranked Results */}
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
              compareIds={compareIds}
              highlightedCarId={highlightedCarId}
              onlyFavorites={onlyFavorites}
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
              onOpenMobileFilters={() => setMobileDrawerOpen(true)}
            />
          </div>
        </div>
      </main>

      {/* Subtle Editorial Footer */}
      <footer className="border-t border-border-subtle bg-surface/70 py-5 pb-24 lg:pb-6">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-1.5 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Vejledende danske 2025/2026-priser inkl. registreringsafgift. Tjek
            altid aktuelle kampagner og udstyrspakker på Bilbasen, Biltorvet
            eller hos importøren.
          </p>
          <p className="shrink-0 tabular-nums">
            {ALL_CARS.length} danske bilvarianter · 100 % lokal i browseren
          </p>
        </div>
      </footer>

      {/* Mobile Slide-Up Criteria Sheet + Floating Mobile CTA Bar */}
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

      {/* Floating Bottom Comparison Tray (desktop & tablet; mobile uses compact bottom pill) */}
      <div className="hidden lg:block">
        <CompareDrawer
          items={compareMatches}
          maxItems={MAX_COMPARE_CARS}
          onRemove={handleRemoveCompare}
          onClear={handleClearCompare}
          onOpenModal={() => setCompareModalOpen(true)}
        />
      </div>

      {/* Car Detail Slide-Over Modal */}
      <CarDetailModal
        match={resolvedDetailMatch}
        marketMode={searchState.marketMode}
        isFavorite={
          resolvedDetailMatch
            ? favoriteIds.has(resolvedDetailMatch.car.id)
            : false
        }
        isCompared={
          resolvedDetailMatch
            ? compareIds.includes(resolvedDetailMatch.car.id)
            : false
        }
        canAddCompare={compareIds.length < MAX_COMPARE_CARS}
        onClose={() => setActiveDetailMatch(null)}
        onToggleFavorite={handleToggleFavorite}
        onToggleCompare={handleToggleCompare}
      />

      {/* Side-by-Side Comparison Modal */}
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
