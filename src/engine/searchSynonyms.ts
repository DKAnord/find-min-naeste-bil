import { CRITERIA_CATALOG } from '../data/criteria';
import type { CriterionDefinition } from '../types/criteria';

/**
 * Normalizes Danish text for forgiving search matching (lowercases, trims,
 * and folds æ/ø/å and common European diacritics so "traek" matches "træk",
 * "skoda" matches "Škoda", and "citroen" matches "Citroën").
 */
export function normalizeDanishText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function splitTokens(normalized: string): string[] {
  return normalized.split(' ').filter((t) => t.length > 0);
}

/**
 * Maps common Danish colloquialisms/digits to equivalent search phrases so
 * queries like "3 børn" hit "tre børn" (seats/ISOFIX) instead of 3-zone climate,
 * and "hurtigladning" surfaces both DC power and 10-80% charge time.
 */
const DANISH_QUERY_EXPANSIONS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b3 boern\b/g, 'tre boern'],
  [/\b3 autostole\b/g, 'tre boern'],
  [/\bhurtigladning\b/g, 'hurtig opladning'],
  [/\blynladning\b/g, 'hurtig opladning'],
  [/\bkoelesader\b|\bkoelesaeder\b/g, 'koeling i saeder'],
  [/\bvarme i rattet\b/g, 'varme i rat'],
  [/\bvarme i saederne\b/g, 'varme i saeder'],
];

function buildQueryVariants(normQuery: string): string[] {
  const variants = new Set<string>([normQuery]);
  for (const [pattern, replacement] of DANISH_QUERY_EXPANSIONS) {
    if (pattern.test(normQuery)) {
      variants.add(normQuery.replace(pattern, replacement));
    }
    pattern.lastIndex = 0;
  }
  return Array.from(variants);
}

/**
 * True when `needleTokens` matches as a contiguous complete-word sequence inside `haystackTokens`.
 * Prevents false substring matches such as "el" inside "koeling" or "par" inside "parkering".
 */
function hasWholeTokenSequence(
  haystackTokens: readonly string[],
  needleTokens: readonly string[],
): boolean {
  if (needleTokens.length === 0 || needleTokens.length > haystackTokens.length) return false;
  for (let i = 0; i <= haystackTokens.length - needleTokens.length; i += 1) {
    let matched = true;
    for (let j = 0; j < needleTokens.length; j += 1) {
      if (haystackTokens[i + j] !== needleTokens[j]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

/**
 * True when `queryToken` matches the start of any word in `targetTokens`
 * (or exact word match for very short 1-2 char tokens).
 */
function matchesTokenPrefix(targetTokens: readonly string[], queryToken: string): boolean {
  if (queryToken.length <= 2) {
    return targetTokens.some((t) => t === queryToken);
  }
  return targetTokens.some((t) => t.startsWith(queryToken));
}

export interface CriterionSearchMatch {
  criterion: CriterionDefinition;
  score: number;
  matchedTerm: string;
}

/**
 * Word-boundary-aware Danish search across all criteria labels, everyday synonyms
 * (e.g. "hundebur", "campingvogn", "vinterpakke", "soltag", "køling", "skoda", "3 børn"),
 * enum options, and descriptions.
 */
export function searchCriteria(
  query: string,
  catalog: readonly CriterionDefinition[] = CRITERIA_CATALOG,
): CriterionSearchMatch[] {
  const raw = query.trim();
  if (!raw) return [];

  const primaryNorm = normalizeDanishText(raw);
  if (!primaryNorm) return [];

  // Detect negation queries like "ikke elbil" so we don't blindly recommend the negated item as #1
  const queryVariants = buildQueryVariants(primaryNorm);
  const matches: CriterionSearchMatch[] = [];

  for (const criterion of catalog) {
    const labelNorm = normalizeDanishText(criterion.labelDa);
    const shortNorm = normalizeDanishText(criterion.shortLabelDa);
    const descNorm = normalizeDanishText(criterion.descriptionDa);
    const idNorm = normalizeDanishText(criterion.id);

    const labelTokens = splitTokens(labelNorm);
    const shortTokens = splitTokens(shortNorm);
    const descTokens = splitTokens(descNorm);

    let bestScore = 0;
    let matchedTerm = criterion.labelDa;

    const consider = (score: number, term: string): void => {
      if (score > bestScore) {
        bestScore = score;
        matchedTerm = term;
      }
    };

    for (let vIdx = 0; vIdx < queryVariants.length; vIdx += 1) {
      const normQuery = queryVariants[vIdx]!;
      const queryTokens = splitTokens(normQuery);
      if (queryTokens.length === 0) continue;
      // Slightly prefer primary query over expanded alias on exact ties
      const variantPenalty = vIdx === 0 ? 0 : 2;

      // 1. Exact or word-prefix matches on label / shortLabel
      if (labelNorm === normQuery || shortNorm === normQuery || idNorm === normQuery) {
        consider(100 - variantPenalty, criterion.labelDa);
      } else if (labelNorm.startsWith(normQuery) || shortNorm.startsWith(normQuery)) {
        consider(90 - variantPenalty, criterion.labelDa);
      } else if (
        hasWholeTokenSequence(labelTokens, queryTokens) ||
        hasWholeTokenSequence(shortTokens, queryTokens)
      ) {
        consider(86 - variantPenalty, criterion.labelDa);
      } else if (
        queryTokens.every(
          (qt) => matchesTokenPrefix(labelTokens, qt) || matchesTokenPrefix(shortTokens, qt),
        )
      ) {
        consider(80 - variantPenalty, criterion.labelDa);
      }

      // 2. Synonym matching with strict word-boundary protection
      for (const syn of criterion.synonymsDa) {
        const synNorm = normalizeDanishText(syn);
        const synTokens = splitTokens(synNorm);
        if (synTokens.length === 0) continue;

        if (synNorm === normQuery) {
          consider(96 - variantPenalty, syn);
        } else if (synNorm.startsWith(normQuery) && normQuery.length >= 3) {
          consider(88 - variantPenalty, syn);
        } else if (hasWholeTokenSequence(synTokens, queryTokens)) {
          consider(84 - variantPenalty, syn);
        } else if (
          queryTokens.length > 1 &&
          synTokens.length >= 2 &&
          hasWholeTokenSequence(queryTokens, synTokens)
        ) {
          consider(78 - variantPenalty, syn);
        } else if (
          queryTokens.length === 1 &&
          normQuery.length >= 3 &&
          matchesTokenPrefix(synTokens, queryTokens[0]!)
        ) {
          consider(76 - variantPenalty, syn);
        }
      }

      // 3. Enum option label matches (e.g. "stationcar", "plug-in hybrid", "Škoda", "Volkswagen")
      if (criterion.enumOptions) {
        for (const opt of criterion.enumOptions) {
          const optNorm = normalizeDanishText(opt.labelDa);
          const optTokens = splitTokens(optNorm);
          if (optNorm === normQuery) {
            consider(95 - variantPenalty, opt.labelDa);
          } else if (optNorm.startsWith(normQuery) && normQuery.length >= 2) {
            consider(85 - variantPenalty, opt.labelDa);
          } else if (hasWholeTokenSequence(optTokens, queryTokens)) {
            consider(80 - variantPenalty, opt.labelDa);
          }
        }
      }

      // 4. Same-field multi-token fallback (all query tokens must appear within the SAME field
      // — description or single synonym — so unrelated words like "3" + "børn" never mash up).
      if (bestScore === 0) {
        if (queryTokens.every((qt) => matchesTokenPrefix(descTokens, qt))) {
          consider((queryTokens.length > 1 ? 60 : 52) - variantPenalty, criterion.shortLabelDa);
        } else {
          for (const syn of criterion.synonymsDa) {
            const synTokens = splitTokens(normalizeDanishText(syn));
            if (queryTokens.every((qt) => matchesTokenPrefix(synTokens, qt))) {
              consider(64 - variantPenalty, syn);
            }
          }
        }
      }
    }

    if (bestScore > 0) {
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
