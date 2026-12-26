import { useEffect, useMemo } from 'react';
import { ALL_CARS } from '../data/cars';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import {
  decodeSearchStateFromParams,
  findCompromiseForMatch,
  findTopCompromises,
  matchCarsDetailed,
  syncSearchStateToUrl,
} from '../engine';
import type {
  CompromiseSuggestion,
  MatchResult,
  SearchState,
} from '../types/criteria';

export const FAVORITES_STORAGE_KEY = 'find-min-naeste-bil:favorites:v1';
export const MAX_COMPARE_CARS = 3;

const VALID_CAR_IDS = new Set(ALL_CARS.map((car) => car.id));

export function loadInitialUrlState(): {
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
  const validCompareIds = decoded.compareIds.filter((id) => VALID_CAR_IDS.has(id));
  return {
    searchState: decoded.state,
    compareIds: validCompareIds,
  };
}

export function loadFavoritesFromStorage(): Set<string> {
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
        (id): id is string => typeof id === 'string' && VALID_CAR_IDS.has(id),
      ),
    );
  } catch {
    return new Set();
  }
}

export interface UseAppPersistenceOptions {
  onPopState?: (next: { searchState: SearchState; compareIds: string[] }) => void;
}

export function useAppPersistence(
  appTitle: string,
  searchState: SearchState,
  compareIds: string[],
  favoriteIds: Set<string>,
  options?: UseAppPersistenceOptions,
): void {
  const onPopState = options?.onPopState;

  useEffect(() => {
    document.title = appTitle;
  }, [appTitle]);

  useEffect(() => {
    syncSearchStateToUrl(searchState, { compareIds });
  }, [searchState, compareIds]);

  useEffect(() => {
    if (typeof window === 'undefined' || !onPopState) return;
    const handlePopState = () => {
      onPopState(loadInitialUrlState());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [onPopState]);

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
}

export function useCarMatchDerivations(
  searchState: SearchState,
  showCompromises: boolean,
  compareIds: string[],
  favoriteIds: Set<string>,
  activeDetailMatch: MatchResult | null,
) {
  const matchOutput = useMemo(() => matchCarsDetailed(ALL_CARS, searchState), [searchState]);

  const matchById = useMemo(() => {
    const map = new Map<string, MatchResult>();
    for (const m of matchOutput.allEligible) {
      map.set(m.car.id, m);
    }
    return map;
  }, [matchOutput.allEligible]);

  const compromises = useMemo(() => {
    if (!showCompromises) return [];
    return findTopCompromises(matchOutput.matches, {
      compromiseMinSavingsPct: searchState.compromiseMinSavingsPct,
      maxCompromiseDrop: searchState.maxCompromiseDrop,
      maxResults: 3,
      criteria: searchState.criteria,
    });
  }, [
    showCompromises,
    matchOutput.matches,
    searchState.compromiseMinSavingsPct,
    searchState.maxCompromiseDrop,
    searchState.criteria,
  ]);

  const cardCompromiseMap = useMemo(() => {
    const map = new Map<string, CompromiseSuggestion>();
    if (!showCompromises || searchState.criteria.length < 2) {
      return map;
    }
    for (const match of matchOutput.matches.slice(0, 3)) {
      const tip = findCompromiseForMatch(match, matchOutput.matches, {
        compromiseMinSavingsPct: searchState.compromiseMinSavingsPct,
        maxCompromiseDrop: searchState.maxCompromiseDrop,
        criteria: searchState.criteria,
      });
      if (tip) {
        map.set(match.car.id, tip);
      }
    }
    return map;
  }, [
    showCompromises,
    searchState.criteria,
    searchState.compromiseMinSavingsPct,
    searchState.maxCompromiseDrop,
    matchOutput.matches,
  ]);

  const compareMatches = useMemo(() => {
    const resolved: MatchResult[] = [];
    for (const id of compareIds) {
      const m = matchById.get(id);
      if (m) resolved.push(m);
    }
    return resolved;
  }, [compareIds, matchById]);

  const resolvedDetailMatch = useMemo(() => {
    if (!activeDetailMatch) return null;
    const live = matchById.get(activeDetailMatch.car.id);
    if (!live) return activeDetailMatch;
    if (
      live.effectivePriceDkk !== activeDetailMatch.effectivePriceDkk &&
      activeDetailMatch.totalCount === live.totalCount
    ) {
      return activeDetailMatch;
    }
    return live;
  }, [activeDetailMatch, matchById]);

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

  return {
    matchOutput,
    compromises,
    cardCompromiseMap,
    compareMatches,
    resolvedDetailMatch,
    mustHaveCount,
    activeFavoritesInMode,
  };
}
