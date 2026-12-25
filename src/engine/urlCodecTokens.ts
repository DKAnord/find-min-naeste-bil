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

export const VALID_MARKET_MODES = new Set<MarketMode>(['new', 'used', 'both']);
export const VALID_SORT_OPTIONS = new Set<SortOption>([
  'best_match',
  'lowest_price',
  'best_value',
  'highest_range',
  'largest_trunk',
  'highest_tow',
]);

export const MAX_COMPARE_IDS = 3;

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

export interface EncodedEntries {
  name: string | null;
  m?: string;
  s?: string;
  cp?: string;
  cd?: string;
  c?: string;
  cmp?: string;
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

export function encodeCriteriaQueryValue(raw: string): string {
  // Keep structural delimiters `,`, `:`, `|`, `!`, `-` human-readable while
  // percent-encoding non-ASCII characters (e.g. Škoda, Citroën) and spaces safely.
  return encodeURIComponent(raw)
    .replace(/%2C/gi, ',')
    .replace(/%3A/gi, ':')
    .replace(/%7C/gi, '|')
    .replace(/%21/gi, '!');
}

export function normalizeOptions(options?: readonly string[] | EncodeUrlOptions): EncodeUrlOptions {
  if (!options) return {};
  if (Array.isArray(options)) {
    return { compareIds: options };
  }
  return options as EncodeUrlOptions;
}

export function buildEncodedEntries(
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

export function parseCriterionToken(rawToken: string): SelectedCriterion | null {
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
