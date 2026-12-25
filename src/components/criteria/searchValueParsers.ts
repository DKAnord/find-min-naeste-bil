import { normalizeDanishText } from '../../engine/searchSynonyms';
import type { CriterionDefinition, CriterionId } from '../../types/criteria';

type QueryUnit =
  | 'km'
  | 'kg'
  | 'l'
  | 'kr'
  | 'kw'
  | 'min'
  | 'mm'
  | 'hk'
  | 'sek'
  | 'saeder'
  | 'aar'
  | null;

/**
 * Detects an explicit physical unit in a Danish query (e.g. "500 km", "1500 kg", "500 L", "350.000 kr").
 */
function detectExplicitQueryUnit(normQuery: string): QueryUnit {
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

function isUnitCompatible(queryUnit: QueryUnit, def: CriterionDefinition): boolean {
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
export function parseSuggestedNumericValue(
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
export function parseSuggestedEnumValue(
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
