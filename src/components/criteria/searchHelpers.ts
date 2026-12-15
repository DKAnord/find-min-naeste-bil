import { CRITERIA_BY_ID, CRITERIA_CATALOG } from '../../data/criteria';
import { normalizeDanishText, searchCriteria } from '../../engine/searchSynonyms';
import type {
  CriterionDefinition,
  CriterionId,
  CriterionValue,
  PresetDefinition,
  SearchState,
  SelectedCriterion,
} from '../../types/criteria';

const DA_INT = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 });
const DA_DEC = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 1 });

export function formatDaNumber(value: number, noGrouping = false): string {
  if (noGrouping) {
    return String(value);
  }
  return Number.isInteger(value) ? DA_INT.format(value) : DA_DEC.format(value);
}

/**
 * Formats a criterion's current value into crisp, natural Danish for chips & headers.
 */
export function formatCriterionValueDa(
  def: CriterionDefinition,
  value: CriterionValue,
): string {
  if (def.type === 'boolean') {
    return 'Valgt';
  }

  if (def.type === 'enumMulti' && Array.isArray(value)) {
    if (value.length === 0) {
      return def.id === 'brand' ? 'Alle mærker' : 'Alle';
    }
    const labels = value
      .map((val) => def.enumOptions?.find((opt) => opt.value === val)?.labelDa ?? val)
      .filter(Boolean);
    if (labels.length <= 2) {
      return labels.join(', ');
    }
    return `${labels[0]}, ${labels[1]} +${labels.length - 2}`;
  }

  if (typeof value === 'number') {
    if (def.id === 'minYear') {
      return `Fra ${value}`;
    }
    if (def.id === 'maxPriceDkk') {
      return `Maks. ${formatDaNumber(value)} kr.`;
    }
    if (def.id === 'seats') {
      return `Min. ${value} sæder`;
    }
    if (def.id === 'euroNcapStars') {
      return `Min. ${value} stjerner`;
    }
    const prefix = def.type === 'maxNumber' ? 'Maks.' : 'Min.';
    const formatted = formatDaNumber(value);
    return def.unitDa ? `${prefix} ${formatted} ${def.unitDa}` : `${prefix} ${formatted}`;
  }

  return String(value);
}

/**
 * Formats a compact number pill label (e.g. for quick-pick buttons).
 */
export function formatQuickPickDa(def: CriterionDefinition, val: number): string {
  if (def.id === 'minYear') {
    return String(val);
  }
  if (def.id === 'maxPriceDkk') {
    const thousands = val / 1000;
    return `${formatDaNumber(thousands)} t.kr.`;
  }
  if (def.unitDa) {
    return `${formatDaNumber(val)} ${def.unitDa}`;
  }
  return formatDaNumber(val);
}

export interface CriterionSearchMatch {
  definition: CriterionDefinition;
  score: number;
  matchedSynonym?: string;
  suggestedValue?: CriterionValue;
}

/**
 * Detects an explicit physical unit in a Danish query (e.g. "500 km", "1500 kg", "500 L", "350.000 kr").
 */
function detectExplicitQueryUnit(normQuery: string): 'km' | 'kg' | 'l' | 'kr' | 'kw' | 'min' | 'mm' | 'hk' | 'sek' | 'saeder' | 'aar' | null {
  if (/\bkm\s*\/\s*l\b|\bkml\b/.test(normQuery)) return null;
  if (/\bkm\b/.test(normQuery)) return 'km';
  if (/\bkg\b/.test(normQuery)) return 'kg';
  if (/\b(l|liter)\b/.test(normQuery)) return 'l';
  if (/\b(kr|dkk)\b/.test(normQuery)) return 'kr';
  if (/\bkw\b/.test(normQuery)) return 'kw';
  if (/\b(min|minutter)\b/.test(normQuery)) return 'min';
  if (/\b(mm|meter)\b/.test(normQuery)) return 'mm';
  if (/\b(hk|hestekraefter)\b/.test(normQuery)) return 'hk';
  if (/\b(sek|sekunder)\b/.test(normQuery)) return 'sek';
  if (/\b(saeder|saeders|personer)\b/.test(normQuery)) return 'saeder';
  if (/\b(aar|aars)\b/.test(normQuery)) return 'aar';
  return null;
}

function isUnitCompatible(
  queryUnit: ReturnType<typeof detectExplicitQueryUnit>,
  def: CriterionDefinition,
): boolean {
  if (!queryUnit) return true;
  const defUnit = def.unitDa ? normalizeDanishText(def.unitDa) : '';
  switch (queryUnit) {
    case 'km':
      return defUnit === 'km';
    case 'kg':
      return defUnit === 'kg';
    case 'l':
      return defUnit === 'l';
    case 'kr':
      return def.id === 'maxPriceDkk' || def.id === 'monthlyOwnerTaxDkk';
    case 'kw':
      return defUnit === 'kw';
    case 'min':
      return defUnit === 'min';
    case 'mm':
      return defUnit === 'mm';
    case 'hk':
      return defUnit === 'hk';
    case 'sek':
      return defUnit === 'sek';
    case 'saeder':
      return def.id === 'seats';
    case 'aar':
      return defUnit === 'aar' || def.id === 'minYear';
    default:
      return true;
  }
}

/**
 * Extracts a numeric hint from free-text Danish queries like "500 km", "1500 kg", "350.000 kr", "7 sæder".
 * Respects explicit units so "500 km" never suggests 500 L trunk, and snaps cleanly from 0 (so 500 stays 500).
 */
function parseSuggestedNumericValue(
  rawQuery: string,
  def: CriterionDefinition,
): number | undefined {
  if ((def.type !== 'minNumber' && def.type !== 'maxNumber') || !def.numberConfig) {
    return undefined;
  }

  const normQuery = normalizeDanishText(rawQuery);
  const explicitUnit = detectExplicitQueryUnit(normQuery);
  if (!isUnitCompatible(explicitUnit, def)) {
    return undefined;
  }

  const numMatch = rawQuery.match(/\b(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\b/);
  let rawNum = numMatch?.[1];
  if (!rawNum) return undefined;

  if (/^\d{1,3}(\.\d{3})+$/.test(rawNum)) {
    rawNum = rawNum.replace(/\./g, '');
  } else {
    rawNum = rawNum.replace(',', '.');
  }

  const parsed = Number(rawNum);
  if (!Number.isFinite(parsed)) return undefined;

  const { min, max, step } = def.numberConfig;
  if (parsed < min || parsed > max) {
    return undefined;
  }

  // Snap to clean multiples of `step` (not `min + k*step`, which shifted 500 -> 510 when min=50, step=20)
  const snapped = Math.round(parsed / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(2))));
}

const ENUM_ALIAS_MAPS: Partial<Record<CriterionId, Record<string, string>>> = {
  fuelType: {
    el: 'el',
    elbil: 'el',
    elbiler: 'el',
    elektrisk: 'el',
    phev: 'phev',
    'plug in': 'phev',
    plugin: 'phev',
    'plug in hybrid': 'phev',
    hybrid: 'hybrid',
    fuldhybrid: 'hybrid',
    benzin: 'benzin',
    benzinbil: 'benzin',
    diesel: 'diesel',
    dieselbil: 'diesel',
  },
  drivetrain: {
    awd: 'awd',
    '4x4': 'awd',
    firehjulstraek: 'awd',
    fwd: 'fwd',
    forhjulstraek: 'fwd',
    rwd: 'rwd',
    baghjulstraek: 'rwd',
  },
  bodyType: {
    bybil: 'bybil',
    mikrobil: 'bybil',
    hatchback: 'hatchback',
    stationcar: 'stationcar',
    kombi: 'stationcar',
    touring: 'stationcar',
    suv: 'suv',
    crossover: 'suv',
    sedan: 'sedan',
    mpv: 'mpv',
    familiebus: 'mpv',
  },
  brand: {
    vw: 'Volkswagen',
    volkswagen: 'Volkswagen',
    skoda: 'Škoda',
    mercedes: 'Mercedes-Benz',
    'mercedes benz': 'Mercedes-Benz',
    citroen: 'Citroën',
  },
};

/**
 * Extracts a direct enum option match when the user searches e.g. "skoda", "vw",
 * "benzin", "diesel", "phev", "plug-in", "bybil", "crossover", "awd", "4x4", "forhjulstræk".
 */
function parseSuggestedEnumValue(
  rawQuery: string,
  def: CriterionDefinition,
): string[] | undefined {
  if (def.type !== 'enumMulti' || !def.enumOptions) return undefined;
  const normQuery = normalizeDanishText(rawQuery);
  if (!normQuery) return undefined;

  const aliasMap = ENUM_ALIAS_MAPS[def.id];
  if (aliasMap) {
    const directAlias = aliasMap[normQuery];
    if (directAlias && def.enumOptions.some((o) => o.value === directAlias)) {
      return [directAlias];
    }
    // Check individual words in multi-word query (e.g. "stor stationcar" or "plug in")
    const tokens = normQuery.split(' ');
    for (const token of tokens) {
      const tokenAlias = aliasMap[token];
      if (tokenAlias && def.enumOptions.some((o) => o.value === tokenAlias)) {
        return [tokenAlias];
      }
    }
  }

  for (const opt of def.enumOptions) {
    const optNorm = normalizeDanishText(opt.labelDa);
    if (
      optNorm === normQuery ||
      opt.value.toLowerCase() === normQuery ||
      (normQuery.length >= 3 && optNorm.startsWith(normQuery))
    ) {
      return [opt.value];
    }
  }

  return undefined;
}

/**
 * Unified Danish criteria search powered by `src/engine/searchSynonyms.ts`
 * (strict word-boundary matching, zero false substring hits) plus smart inline
 * numeric & brand value extraction (e.g. "500 km" -> 500, "skoda" -> ["Škoda"]).
 */
export function searchCriteriaCatalog(
  rawQuery: string,
  catalog: CriterionDefinition[] = CRITERIA_CATALOG,
): CriterionSearchMatch[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const hasDigits = /\d/.test(trimmed);
  const normQuery = normalizeDanishText(trimmed);

  // Run the canonical word-boundary-safe engine search
  const primaryResults = searchCriteria(trimmed, catalog);
  const scoreMap = new Map<
    CriterionId,
    {
      definition: CriterionDefinition;
      score: number;
      matchedSynonym?: string;
      suggestedValue?: CriterionValue;
    }
  >();

  for (const hit of primaryResults) {
    const def = hit.criterion;
    const isLabelHit =
      normalizeDanishText(hit.matchedTerm) === normalizeDanishText(def.labelDa) ||
      normalizeDanishText(hit.matchedTerm) === normalizeDanishText(def.shortLabelDa);

    const suggestedNum = hasDigits ? parseSuggestedNumericValue(trimmed, def) : undefined;
    const suggestedEnum = parseSuggestedEnumValue(trimmed, def);
    const suggestedValue: CriterionValue | undefined = suggestedNum ?? suggestedEnum;

    scoreMap.set(def.id, {
      definition: def,
      score: hit.score + (suggestedValue !== undefined ? 10 : 0),
      matchedSynonym: isLabelHit ? undefined : hit.matchedTerm,
      suggestedValue,
    });
  }

  // Unit + number fallback for queries like "500 km", "1500 kg", "350.000 kr", "520 L"
  if (hasDigits) {
    for (const def of catalog) {
      const suggestedNum = parseSuggestedNumericValue(trimmed, def);
      if (suggestedNum === undefined) continue;

      const unitNorm = def.unitDa ? normalizeDanishText(def.unitDa) : '';
      const unitMatched =
        (unitNorm.length > 0 && normQuery.split(' ').includes(unitNorm)) ||
        (def.id === 'maxPriceDkk' &&
          (normQuery.includes('kr') || suggestedNum >= 100000)) ||
        (def.id === 'wltpRangeKm' && /\bkm\b/.test(normQuery)) ||
        (def.id === 'towWeightKg' && /\bkg\b/.test(normQuery)) ||
        (def.id === 'trunkLiters' && /\b(l|liter)\b/.test(normQuery));

      if (!unitMatched) continue;

      const existing = scoreMap.get(def.id);
      if (existing) {
        existing.score += 18;
        existing.suggestedValue = suggestedNum;
      } else {
        scoreMap.set(def.id, {
          definition: def,
          score: def.popular ? 96 : 86,
          suggestedValue: suggestedNum,
        });
      }
    }
  }

  return Array.from(scoreMap.values())
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.definition.labelDa.localeCompare(b.definition.labelDa, 'da');
    })
    .slice(0, 8);
}

/**
 * Checks whether the current search state matches one of the DANISH_PRESETS.
 */
export function isPresetActive(
  preset: PresetDefinition,
  state: SearchState,
): boolean {
  if (state.marketMode !== preset.marketMode) return false;
  if (state.criteria.length !== preset.criteria.length) return false;

  const byId = new Map<CriterionId, SelectedCriterion>(
    state.criteria.map((c) => [c.criterionId, c]),
  );

  for (const pc of preset.criteria) {
    const current = byId.get(pc.criterionId);
    if (!current) return false;
    if (current.mustHave !== pc.mustHave) return false;
    if (Array.isArray(pc.value) && Array.isArray(current.value)) {
      if (pc.value.length !== current.value.length) return false;
      const sortedA = [...pc.value].sort().join('|');
      const sortedB = [...current.value].sort().join('|');
      if (sortedA !== sortedB) return false;
    } else if (current.value !== pc.value) {
      return false;
    }
  }

  return true;
}

/**
 * Clones a criterion value safely (arrays are copied).
 */
export function cloneCriterionValue(value: CriterionValue): CriterionValue {
  return Array.isArray(value) ? [...value] : value;
}

/**
 * Builds a SelectedCriterion from a definition ID with optional value/mustHave overrides.
 */
export function createSelectedCriterion(
  criterionId: CriterionId,
  valueOverride?: CriterionValue,
  mustHave = false,
): SelectedCriterion {
  const def = CRITERIA_BY_ID[criterionId];
  return {
    criterionId,
    value: cloneCriterionValue(valueOverride ?? def.defaultValue),
    mustHave,
  };
}
