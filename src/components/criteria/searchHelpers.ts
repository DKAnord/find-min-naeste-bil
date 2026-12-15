import { CRITERIA_BY_ID, CRITERIA_CATALOG } from '../../data/criteria';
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
    if (value.length === 0) return 'Alle';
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

/**
 * Normalizes Danish strings so fast typing without æ/ø/å still matches reliably.
 */
function normalizeDa(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa');
}

export interface CriterionSearchMatch {
  definition: CriterionDefinition;
  score: number;
  matchedSynonym?: string;
  suggestedValue?: CriterionValue;
}

/**
 * Extracts a numeric hint from free-text Danish queries like "500 km", "1500 kg", "350.000 kr", "7 sæder".
 */
function parseSuggestedValue(
  rawQuery: string,
  def: CriterionDefinition,
): CriterionValue | undefined {
  if ((def.type !== 'minNumber' && def.type !== 'maxNumber') || !def.numberConfig) {
    return undefined;
  }

  // Match integers/decimals with optional thousand dots (e.g., 350.000 or 500 or 7,5)
  const numMatch = rawQuery.match(/\b(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\b/);
  let rawNum = numMatch?.[1];
  if (!rawNum) return undefined;
  // Danish thousands separator e.g. 350.000 -> 350000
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

  // Snap to step
  const snapped = Math.round((parsed - min) / step) * step + min;
  const clamped = Math.min(max, Math.max(min, Number(snapped.toFixed(2))));
  return clamped;
}

/**
 * Instant Danish synonym & intent search across all criteria definitions.
 */
export function searchCriteriaCatalog(
  rawQuery: string,
  catalog: CriterionDefinition[] = CRITERIA_CATALOG,
): CriterionSearchMatch[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const qLower = trimmed.toLowerCase();
  const qNorm = normalizeDa(trimmed);
  const tokens = qNorm.split(/\s+/).filter((t) => t.length >= 2);
  const hasDigits = /\d/.test(trimmed);

  const results: CriterionSearchMatch[] = [];

  for (const def of catalog) {
    const labelLower = def.labelDa.toLowerCase();
    const labelNorm = normalizeDa(def.labelDa);
    const shortNorm = normalizeDa(def.shortLabelDa);
    const descNorm = normalizeDa(def.descriptionDa);
    const unitNorm = def.unitDa ? normalizeDa(def.unitDa) : '';

    let score = 0;
    let matchedSynonym: string | undefined;

    if (labelLower === qLower || labelNorm === qNorm || shortNorm === qNorm) {
      score = 120;
    } else if (labelNorm.startsWith(qNorm) || shortNorm.startsWith(qNorm)) {
      score = 100;
    } else if (labelNorm.includes(qNorm) || shortNorm.includes(qNorm)) {
      score = 84;
    }

    // Synonym matching
    for (const syn of def.synonymsDa) {
      const synLower = syn.toLowerCase();
      const synNorm = normalizeDa(syn);
      if (synLower === qLower || synNorm === qNorm) {
        if (score < 110) {
          score = 110;
          matchedSynonym = syn;
        }
      } else if (synNorm.startsWith(qNorm) || qNorm.includes(synNorm)) {
        if (score < 92) {
          score = 92;
          matchedSynonym = syn;
        }
      } else if (synNorm.includes(qNorm)) {
        if (score < 78) {
          score = 78;
          matchedSynonym = syn;
        }
      }
    }

    // Enum option label matching (e.g. "stationcar", "plug-in hybrid", "firehjulstræk")
    if (def.enumOptions) {
      for (const opt of def.enumOptions) {
        const optNorm = normalizeDa(opt.labelDa);
        if (optNorm.includes(qNorm) || qNorm.includes(optNorm)) {
          if (score < 88) {
            score = 88;
            matchedSynonym = opt.labelDa;
          }
        }
      }
    }

    // Description match
    if (score === 0 && descNorm.includes(qNorm)) {
      score = 52;
    }

    // Multi-token fallback (e.g. "500 km rækkevidde" or "hundebur bagagerum")
    if (score === 0 && tokens.length > 0) {
      const haystack = [
        labelNorm,
        shortNorm,
        descNorm,
        unitNorm,
        ...def.synonymsDa.map(normalizeDa),
      ].join(' ');
      let matchedTokens = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) {
          matchedTokens += 1;
        }
      }
      if (matchedTokens > 0 && matchedTokens >= Math.ceil(tokens.length * 0.5)) {
        score = 45 + matchedTokens * 12;
      }
    }

    // Unit + numeric boost (e.g. "500 km" -> wltpRangeKm, "1500 kg" -> towWeightKg, "350.000 kr" -> maxPriceDkk)
    const suggestedValue = hasDigits ? parseSuggestedValue(trimmed, def) : undefined;
    if (suggestedValue !== undefined) {
      if (unitNorm && (qNorm.includes(unitNorm) || (def.id === 'maxPriceDkk' && (qNorm.includes('kr') || Number(suggestedValue) >= 100000)))) {
        score = Math.max(score + 25, 95);
      } else if (score > 0) {
        score += 12;
      }
    }

    if (score > 0) {
      // Slightly prefer popular criteria on ties
      if (def.popular) score += 2;
      results.push({
        definition: def,
        score,
        matchedSynonym,
        suggestedValue,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 8);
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
