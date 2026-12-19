import { APP_CONFIG } from '../config/appConfig';
import { CRITERIA_BY_ID, DEFAULT_SEARCH_STATE } from '../data/criteria';
import type {
  CriterionId,
  CriterionValue,
  MarketMode,
  SearchState,
  SelectedCriterion,
  SortOption,
} from '../types/criteria';

const VALID_MARKET_MODES = new Set<MarketMode>(['new', 'used', 'both']);
const VALID_SORT_OPTIONS = new Set<SortOption>([
  'best_match',
  'lowest_price',
  'best_value',
  'highest_range',
  'largest_trunk',
  'highest_tow',
]);

const MAX_COMPARE_IDS = 3;

export interface EncodeUrlOptions {
  /** Optional car IDs currently pinned for side-by-side comparison (max 3). */
  compareIds?: readonly string[];
  /** Explicit `?navn=` override to preserve in the encoded URL. */
  preserveName?: string | null;
  /** Existing query string (e.g. `window.location.search`) from which `?navn=` is preserved. */
  existingSearch?: string;
}

export interface DecodedUrlState {
  state: SearchState;
  compareIds: string[];
  /** Value of `?navn=...` if present in the URL. */
  name: string | null;
  /** True when at least one search/filter/compare parameter was present in the URL. */
  hasQueryState: boolean;
}

function extractNameFromSearch(search?: string): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search);
    const val = params.get(APP_CONFIG.NAME_QUERY_PARAM)?.trim();
    return val ? val.slice(0, 32) : null;
  } catch {
    return null;
  }
}

function resolvePreservedName(options?: EncodeUrlOptions): string | null {
  if (options?.preserveName !== undefined) {
    const trimmed = options.preserveName?.trim() ?? '';
    return trimmed ? trimmed.slice(0, 32) : null;
  }
  if (options?.existingSearch !== undefined) {
    return extractNameFromSearch(options.existingSearch);
  }
  if (typeof window !== 'undefined' && window.location?.search) {
    return extractNameFromSearch(window.location.search);
  }
  return null;
}

function encodeCriterionToken(item: SelectedCriterion): string | null {
  const def = CRITERIA_BY_ID[item.criterionId];
  if (!def) return null;

  const lock = item.mustHave ? '!' : '';

  if (def.type === 'boolean') {
    if (item.value === false) {
      return `${item.criterionId}${lock}:0`;
    }
    return `${item.criterionId}${lock}`;
  }

  if (def.type === 'minNumber' || def.type === 'maxNumber') {
    const num = typeof item.value === 'number' ? item.value : Number(item.value);
    if (!Number.isFinite(num) || num < 0) return null;
    return `${item.criterionId}${lock}:${num}`;
  }

  // enumMulti
  if (!Array.isArray(item.value) || item.value.length === 0) {
    return null;
  }
  const validValues = new Set((def.enumOptions ?? []).map((o) => o.value));
  const filtered = Array.from(
    new Set(item.value.filter((v): v is string => typeof v === 'string' && validValues.has(v))),
  );
  if (filtered.length === 0) return null;
  return `${item.criterionId}${lock}:${filtered.join('|')}`;
}

function encodeCriteriaQueryValue(raw: string): string {
  // Keep structural delimiters `,`, `:`, `|`, `!`, `-` human-readable while
  // percent-encoding non-ASCII characters (e.g. Škoda, Citroën) and spaces safely.
  return encodeURIComponent(raw)
    .replace(/%2C/gi, ',')
    .replace(/%3A/gi, ':')
    .replace(/%7C/gi, '|')
    .replace(/%21/gi, '!');
}

function normalizeOptions(options?: readonly string[] | EncodeUrlOptions): EncodeUrlOptions {
  if (!options) return {};
  if (Array.isArray(options)) {
    return { compareIds: options };
  }
  return options as EncodeUrlOptions;
}

interface EncodedEntries {
  name: string | null;
  m?: string;
  s?: string;
  cp?: string;
  cd?: string;
  c?: string;
  cmp?: string;
}

function buildEncodedEntries(
  state: SearchState,
  options?: readonly string[] | EncodeUrlOptions,
): EncodedEntries {
  const opts = normalizeOptions(options);
  const entries: EncodedEntries = {
    name: resolvePreservedName(opts),
  };

  if (state.marketMode !== DEFAULT_SEARCH_STATE.marketMode) {
    entries.m = state.marketMode;
  }

  if (state.sortBy !== DEFAULT_SEARCH_STATE.sortBy) {
    entries.s = state.sortBy;
  }

  const roundedSavings = Math.round(state.compromiseMinSavingsPct);
  if (
    Number.isFinite(roundedSavings) &&
    roundedSavings >= 0 &&
    roundedSavings <= 100 &&
    roundedSavings !== DEFAULT_SEARCH_STATE.compromiseMinSavingsPct
  ) {
    entries.cp = String(roundedSavings);
  }

  if (
    (state.maxCompromiseDrop === 1 || state.maxCompromiseDrop === 2) &&
    state.maxCompromiseDrop !== DEFAULT_SEARCH_STATE.maxCompromiseDrop
  ) {
    entries.cd = String(state.maxCompromiseDrop);
  }

  // Deduplicate criteria by ID (keeping last) while preserving order
  const dedupedCriteria = new Map<CriterionId, SelectedCriterion>();
  for (const item of state.criteria) {
    dedupedCriteria.set(item.criterionId, item);
  }
  const tokens: string[] = [];
  for (const item of dedupedCriteria.values()) {
    const token = encodeCriterionToken(item);
    if (token) tokens.push(token);
  }
  if (tokens.length > 0) {
    entries.c = tokens.join(',');
  }

  if (opts.compareIds && opts.compareIds.length > 0) {
    const cleanCompare = Array.from(
      new Set(
        opts.compareIds
          .map((id) => id.trim())
          .filter((id) => /^[a-z0-9-]+$/i.test(id)),
      ),
    ).slice(0, MAX_COMPARE_IDS);
    if (cleanCompare.length > 0) {
      entries.cmp = cleanCompare.join(',');
    }
  }

  return entries;
}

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

function parseCriterionToken(rawToken: string): SelectedCriterion | null {
  const token = rawToken.trim();
  if (!token) return null;

  const colonIdx = token.indexOf(':');
  const head = colonIdx === -1 ? token : token.slice(0, colonIdx);
  const rawVal = colonIdx === -1 ? undefined : token.slice(colonIdx + 1);

  const mustHave = head.endsWith('!');
  const rawId = mustHave ? head.slice(0, -1) : head;

  if (!Object.prototype.hasOwnProperty.call(CRITERIA_BY_ID, rawId)) {
    return null;
  }

  const criterionId = rawId as CriterionId;
  const def = CRITERIA_BY_ID[criterionId];
  if (!def) return null;

  let value: CriterionValue;

  if (def.type === 'boolean') {
    if (rawVal === undefined || rawVal === '' || rawVal === '1' || rawVal === 'true') {
      value = true;
    } else if (rawVal === '0' || rawVal === 'false') {
      value = false;
    } else {
      return null;
    }
  } else if (def.type === 'minNumber' || def.type === 'maxNumber') {
    if (rawVal === undefined || rawVal.trim() === '') return null;
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed) || parsed < 0) return null;
    value = parsed;
  } else {
    // enumMulti
    if (!rawVal) return null;
    const validSet = new Set((def.enumOptions ?? []).map((o) => o.value));
    const parsedValues = Array.from(
      new Set(
        rawVal
          .split('|')
          .map((v) => v.trim())
          .filter((v) => validSet.has(v)),
      ),
    );
    if (parsedValues.length === 0) return null;
    value = parsedValues;
  }

  return {
    criterionId,
    value,
    mustHave,
  };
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
