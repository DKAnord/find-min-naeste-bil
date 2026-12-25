import { APP_CONFIG } from '../config/appConfig';
import { DEFAULT_SEARCH_STATE } from '../data/criteria';
import type {
  CriterionId,
  MarketMode,
  SearchState,
  SelectedCriterion,
  SortOption,
} from '../types/criteria';
import {
  buildEncodedEntries,
  type DecodedUrlState,
  encodeCriteriaQueryValue,
  type EncodeUrlOptions,
  MAX_COMPARE_IDS,
  normalizeOptions,
  parseCriterionToken,
  VALID_MARKET_MODES,
  VALID_SORT_OPTIONS,
} from './urlCodecTokens';

export type { DecodedUrlState, EncodeUrlOptions };

/**
 * Encodes a SearchState (plus optional compareIds and preserved `?navn=`) into URLSearchParams.
 */
export function encodeSearchStateToParams(
  state: SearchState,
  options?: readonly string[] | EncodeUrlOptions,
): URLSearchParams {
  const entries = buildEncodedEntries(state, options);
  const params = new URLSearchParams();

  if (entries.name) params.set(APP_CONFIG.NAME_QUERY_PARAM, entries.name);
  if (entries.m) params.set('m', entries.m);
  if (entries.s) params.set('s', entries.s);
  if (entries.cp) params.set('cp', entries.cp);
  if (entries.cd) params.set('cd', entries.cd);
  if (entries.c) params.set('c', entries.c);
  if (entries.cmp) params.set('cmp', entries.cmp);

  return params;
}

/**
 * Encodes a SearchState into a compact, human-readable query string (without leading `?`).
 * Returns `''` when state equals defaults, no cars are compared, and no `?navn=` is preserved.
 *
 * Example: `m=used&c=fuelType!:el,trunkLiters!:470,wltpRangeKm:450,heatPump,sunroofOpenable`
 */
export function encodeSearchState(
  state: SearchState,
  options?: readonly string[] | EncodeUrlOptions,
): string {
  const entries = buildEncodedEntries(state, options);
  const parts: string[] = [];

  if (entries.name) {
    parts.push(`${APP_CONFIG.NAME_QUERY_PARAM}=${encodeURIComponent(entries.name)}`);
  }
  if (entries.m) parts.push(`m=${entries.m}`);
  if (entries.s) parts.push(`s=${entries.s}`);
  if (entries.cp) parts.push(`cp=${entries.cp}`);
  if (entries.cd) parts.push(`cd=${entries.cd}`);
  if (entries.c) parts.push(`c=${encodeCriteriaQueryValue(entries.c)}`);
  if (entries.cmp) parts.push(`cmp=${entries.cmp}`);

  return parts.join('&');
}

/**
 * Decodes URLSearchParams or a query string (with or without leading `?`) into a safe
 * SearchState, compareIds list, and optional preserved `?navn=`.
 * Never throws on malformed or tampered URLs.
 */
export function decodeSearchStateFromParams(
  paramsOrSearch: URLSearchParams | string,
): DecodedUrlState {
  let params: URLSearchParams;
  try {
    params =
      typeof paramsOrSearch === 'string'
        ? new URLSearchParams(paramsOrSearch)
        : paramsOrSearch;
  } catch {
    return {
      state: { ...DEFAULT_SEARCH_STATE, criteria: [] },
      compareIds: [],
      name: null,
      hasQueryState: false,
    };
  }

  const rawName = params.get(APP_CONFIG.NAME_QUERY_PARAM)?.trim();
  const name = rawName ? rawName.slice(0, 32) : null;

  const rawMarket = params.get('m');
  const marketMode: MarketMode =
    rawMarket && VALID_MARKET_MODES.has(rawMarket as MarketMode)
      ? (rawMarket as MarketMode)
      : DEFAULT_SEARCH_STATE.marketMode;

  const rawSort = params.get('s');
  const sortBy: SortOption =
    rawSort && VALID_SORT_OPTIONS.has(rawSort as SortOption)
      ? (rawSort as SortOption)
      : DEFAULT_SEARCH_STATE.sortBy;

  let compromiseMinSavingsPct = DEFAULT_SEARCH_STATE.compromiseMinSavingsPct;
  const rawCp = params.get('cp');
  if (rawCp !== null && rawCp.trim() !== '') {
    const parsedCp = Number(rawCp);
    if (Number.isFinite(parsedCp) && parsedCp >= 0 && parsedCp <= 100) {
      compromiseMinSavingsPct = Math.round(parsedCp);
    }
  }

  let maxCompromiseDrop: 1 | 2 = DEFAULT_SEARCH_STATE.maxCompromiseDrop;
  const rawCd = params.get('cd');
  if (rawCd === '1') maxCompromiseDrop = 1;
  else if (rawCd === '2') maxCompromiseDrop = 2;

  // Duplicate criterionIds keep the last valid occurrence
  const criteriaMap = new Map<CriterionId, SelectedCriterion>();
  const rawCriteria = params.get('c');
  if (rawCriteria) {
    for (const token of rawCriteria.split(',')) {
      const parsed = parseCriterionToken(token);
      if (parsed) {
        criteriaMap.set(parsed.criterionId, parsed);
      }
    }
  }

  const rawCompare = params.get('cmp');
  const compareIds = rawCompare
    ? Array.from(
        new Set(
          rawCompare
            .split(',')
            .map((id) => id.trim())
            .filter((id) => /^[a-z0-9-]+$/i.test(id)),
        ),
      ).slice(0, MAX_COMPARE_IDS)
    : [];

  const hasQueryState = Boolean(
    params.has('m') ||
      params.has('s') ||
      params.has('cp') ||
      params.has('cd') ||
      params.has('c') ||
      params.has('cmp'),
  );

  return {
    state: {
      marketMode,
      criteria: Array.from(criteriaMap.values()),
      compromiseMinSavingsPct,
      maxCompromiseDrop,
      sortBy,
    },
    compareIds,
    name,
    hasQueryState,
  };
}

/**
 * Convenience alias for `decodeSearchStateFromParams`.
 */
export function decodeSearchState(search: string): DecodedUrlState {
  return decodeSearchStateFromParams(search);
}

/**
 * Builds a complete shareable URL for the current SearchState, preserving `?navn=`
 * and handling non-HTTP Capacitor webview origins gracefully.
 */
export function buildShareableUrl(
  state: SearchState,
  options?: EncodeUrlOptions & { baseHref?: string },
): string {
  const fallbackBase =
    options?.baseHref ??
    (typeof window !== 'undefined' && window.location ? window.location.href : '');

  let baseWithoutQuery = '';
  let existingSearch = options?.existingSearch;

  if (fallbackBase) {
    try {
      const parsed = new URL(fallbackBase);
      if (existingSearch === undefined) {
        existingSearch = parsed.search;
      }
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        baseWithoutQuery = `${parsed.origin}${parsed.pathname}`;
      } else {
        // Capacitor webview (capacitor://localhost) or file:// — return relative query string
        baseWithoutQuery = '';
      }
    } catch {
      baseWithoutQuery = '';
    }
  }

  const query = encodeSearchState(state, {
    ...options,
    existingSearch,
  });

  if (!baseWithoutQuery) {
    return query ? `?${query}` : '';
  }

  return query ? `${baseWithoutQuery}?${query}` : baseWithoutQuery;
}

/**
 * Safely syncs SearchState into `window.history.replaceState` without page reload,
 * preserving `?navn=...` and URL hash. Safe no-op in SSR or restricted Capacitor webviews.
 */
export function syncSearchStateToUrl(
  state: SearchState,
  options?: readonly string[] | EncodeUrlOptions,
): void {
  if (typeof window === 'undefined' || !window.location || !window.history) {
    return;
  }

  try {
    const opts = normalizeOptions(options);
    const query = encodeSearchState(state, {
      ...opts,
      existingSearch: opts.existingSearch ?? window.location.search,
    });
    const hash = window.location.hash ?? '';
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${hash}`;
    window.history.replaceState(null, '', nextUrl);
  } catch {
    // Gracefully ignore in restricted webviews (e.g., Capacitor or sandboxed iframes)
  }
}
