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
import {
  parseSuggestedEnumValue,
  parseSuggestedNumericValue,
} from './searchValueParsers';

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
