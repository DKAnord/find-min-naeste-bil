import { CRITERIA_CATALOG } from '../data/criteria';
import type { CriterionDefinition } from '../types/criteria';

/**
 * Normalizes Danish text for forgiving search matching (lowercases, trims,
 * and folds æ/ø/å variants so "traek" matches "træk" and "soltag" matches "Soltag").
 */
export function normalizeDanishText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .replace(/[-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export interface CriterionSearchMatch {
  criterion: CriterionDefinition;
  score: number;
  matchedTerm: string;
}

/**
 * Searches the 51 Danish criteria by label, short label, everyday Danish synonyms
 * (e.g. "hundebur", "campingvogn", "vinterpakke", "soltag", "500 km"), and description.
 */
export function searchCriteria(
  query: string,
  catalog: readonly CriterionDefinition[] = CRITERIA_CATALOG,
): CriterionSearchMatch[] {
  const raw = query.trim();
  if (!raw) return [];

  const normQuery = normalizeDanishText(raw);
  const tokens = normQuery.split(' ').filter((t) => t.length > 0);
  if (tokens.length === 0) return [];

  const matches: CriterionSearchMatch[] = [];

  for (const criterion of catalog) {
    const labelNorm = normalizeDanishText(criterion.labelDa);
    const shortNorm = normalizeDanishText(criterion.shortLabelDa);
    const descNorm = normalizeDanishText(criterion.descriptionDa);
    const idNorm = normalizeDanishText(criterion.id);

    let bestScore = 0;
    let matchedTerm = criterion.labelDa;

    // 1. Exact or prefix matches on label / shortLabel
    if (labelNorm === normQuery || shortNorm === normQuery || idNorm === normQuery) {
      bestScore = 100;
      matchedTerm = criterion.labelDa;
    } else if (labelNorm.startsWith(normQuery) || shortNorm.startsWith(normQuery)) {
      bestScore = 88;
      matchedTerm = criterion.labelDa;
    } else if (labelNorm.includes(normQuery) || shortNorm.includes(normQuery)) {
      bestScore = 76;
      matchedTerm = criterion.labelDa;
    }

    // 2. Synonym matching (everyday Danish intent terms)
    for (const syn of criterion.synonymsDa) {
      const synNorm = normalizeDanishText(syn);
      if (synNorm === normQuery) {
        if (95 > bestScore) {
          bestScore = 95;
          matchedTerm = syn;
        }
      } else if (synNorm.startsWith(normQuery)) {
        if (84 > bestScore) {
          bestScore = 84;
          matchedTerm = syn;
        }
      } else if (synNorm.includes(normQuery) || normQuery.includes(synNorm)) {
        const score = synNorm.includes(normQuery) ? 72 : 66;
        if (score > bestScore) {
          bestScore = score;
          matchedTerm = syn;
        }
      }
    }

    // 3. Enum option label matches (e.g. "stationcar", "plug-in hybrid", "firehjulstræk")
    if (criterion.enumOptions) {
      for (const opt of criterion.enumOptions) {
        const optNorm = normalizeDanishText(opt.labelDa);
        if (optNorm.includes(normQuery) || normQuery.includes(optNorm)) {
          if (78 > bestScore) {
            bestScore = 78;
            matchedTerm = opt.labelDa;
          }
        }
      }
    }

    // 4. Multi-token fallback across combined searchable haystack
    if (bestScore === 0) {
      const haystack = [
        labelNorm,
        shortNorm,
        descNorm,
        ...criterion.synonymsDa.map(normalizeDanishText),
        ...(criterion.enumOptions?.map((o) => normalizeDanishText(o.labelDa)) ?? []),
      ].join(' ');

      const allTokensFound = tokens.every((token) => haystack.includes(token));
      if (allTokensFound) {
        bestScore = tokens.length > 1 ? 62 : 52;
        matchedTerm = criterion.shortLabelDa;
      }
    }

    if (bestScore > 0) {
      // Small boost for popular criteria on equal scores
      matches.push({
        criterion,
        score: bestScore + (criterion.popular ? 2 : 0),
        matchedTerm,
      });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.criterion.labelDa.localeCompare(b.criterion.labelDa, 'da');
  });

  return matches;
}
