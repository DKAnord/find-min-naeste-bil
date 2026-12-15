import { CRITERIA_BY_ID } from '../data/criteria';
import type {
  AddedOption,
  CompromiseSuggestion,
  CriterionId,
  CriterionResult,
  MatchResult,
} from '../types/criteria';
import { formatCarName, formatDkk } from './formatDa';
import { isCriterionFulfilled } from './matcher';

export interface CompromiseOptions {
  /** Minimum % savings required to surface a compromise (default 10). */
  compromiseMinSavingsPct?: number;
  /** Maximum number of criteria dropped compared to baseMatch (1 or 2, default 1). */
  maxCompromiseDrop?: 1 | 2;
  /** Maximum number of top compromise suggestions to return (default 3). */
  maxResults?: number;
}

const DEFAULT_MIN_SAVINGS_PCT = 10;
const DEFAULT_MAX_DROP: 1 | 2 = 1;
const DEFAULT_MAX_RESULTS = 3;

function formatCriterionDropLabelDa(criterionId: CriterionId): string {
  const shortLabel = CRITERIA_BY_ID[criterionId]?.shortLabelDa ?? criterionId;
  // Preserve leading acronyms (WLTP, DC, AC, V2L, ISOFIX, HUD) and proper nouns (Euro NCAP)
  if (/^[A-ZÆØÅ]{2,}/.test(shortLabel) || shortLabel.startsWith('Euro ')) {
    return shortLabel;
  }
  return shortLabel.charAt(0).toLowerCase() + shortLabel.slice(1);
}

function formatDroppedListDa(criteriaDropped: readonly CriterionId[]): string {
  const labels = criteriaDropped.map(formatCriterionDropLabelDa);
  if (labels.length === 0) return '';
  if (labels.length === 1) return labels[0]!;
  if (labels.length === 2) return `${labels[0]} og ${labels[1]}`;
  return `${labels.slice(0, -1).join(', ')} og ${labels[labels.length - 1]}`;
}

function buildExplanationDa(
  baseMatch: MatchResult,
  alt: MatchResult,
  criteriaDropped: readonly CriterionId[],
  savingsDkk: number,
  savingsPct: number,
): string {
  const droppedText = formatDroppedListDa(criteriaDropped);
  const roundedPct = Math.round(savingsPct);
  const carName = formatCarName(alt.car);

  if (alt.car.id === baseMatch.car.id) {
    return `Fravælg tilvalget ${droppedText} på ${carName} og spar ${formatDkk(savingsDkk)} (-${roundedPct} %) — opfylder stadig ${alt.fulfilledCount} af ${alt.totalCount} kriterier.`;
  }

  return `Opfylder ${alt.fulfilledCount} af ${alt.totalCount} kriterier (du undværer ${droppedText}) — men er ${roundedPct} % billigere med ${carName} (spar ${formatDkk(savingsDkk)}).`;
}

interface OptionBundleGroup {
  priceDkk: number;
  optionIndices: number[];
  criteriaIds: CriterionId[];
}

/**
 * Groups paid addedOptions on a baseMatch with any 0-kr. bundled options that
 * share the same package note, so dropping a paid package drops all criteria in it.
 */
function extractOptionBundleGroups(baseMatch: MatchResult): OptionBundleGroup[] {
  const groups: OptionBundleGroup[] = [];
  const bundleSuffix = ' (inkl. i valgt pakke)';

  const paidByNormNote = new Map<string, OptionBundleGroup>();

  baseMatch.addedOptions.forEach((opt: AddedOption, index: number) => {
    if (opt.priceDkk > 0) {
      const group: OptionBundleGroup = {
        priceDkk: opt.priceDkk,
        optionIndices: [index],
        criteriaIds: [opt.criterionId],
      };
      groups.push(group);
      const normNote = opt.noteDa?.trim().toLowerCase();
      if (normNote) {
        paidByNormNote.set(normNote, group);
      }
    }
  });

  // Attach any bundled 0-kr. secondary options to their parent paid package
  baseMatch.addedOptions.forEach((opt: AddedOption, index: number) => {
    if (opt.priceDkk === 0 && opt.noteDa?.endsWith(bundleSuffix)) {
      const baseNote = opt.noteDa.slice(0, -bundleSuffix.length).trim().toLowerCase();
      const parent = paidByNormNote.get(baseNote);
      if (parent) {
        parent.optionIndices.push(index);
        if (!parent.criteriaIds.includes(opt.criterionId)) {
          parent.criteriaIds.push(opt.criterionId);
        }
      }
    }
  });

  return groups;
}

/**
 * Generates synthetic same-car alternatives obtained by dropping 1 (or 2 when maxDrop === 2)
 * non-mustHave optional equipment packages from baseMatch.
 */
function buildSameCarOptionDropAlternatives(
  baseMatch: MatchResult,
  maxDrop: 1 | 2,
): MatchResult[] {
  if (baseMatch.addedOptions.length === 0) return [];

  const mustHaveIds = new Set(
    baseMatch.criterionResults
      .filter((cr) => cr.mustHave)
      .map((cr) => cr.criterionId),
  );

  // Only consider groups where no criterion in the bundle is marked mustHave
  const eligibleGroups = extractOptionBundleGroups(baseMatch).filter(
    (g) =>
      g.priceDkk > 0 &&
      g.criteriaIds.length <= maxDrop &&
      g.criteriaIds.every((id) => !mustHaveIds.has(id)),
  );

  if (eligibleGroups.length === 0) return [];

  const combinations: OptionBundleGroup[][] = [];
  for (let i = 0; i < eligibleGroups.length; i += 1) {
    const g1 = eligibleGroups[i]!;
    combinations.push([g1]);

    if (maxDrop === 2 && g1.criteriaIds.length === 1) {
      for (let j = i + 1; j < eligibleGroups.length; j += 1) {
        const g2 = eligibleGroups[j]!;
        if (g1.criteriaIds.length + g2.criteriaIds.length <= maxDrop) {
          combinations.push([g1, g2]);
        }
      }
    }
  }

  const results: MatchResult[] = [];

  for (const combo of combinations) {
    const droppedOptionIndices = new Set<number>();
    const droppedCriteriaIds = new Set<CriterionId>();
    let totalDroppedPrice = 0;

    for (const group of combo) {
      totalDroppedPrice += group.priceDkk;
      for (const idx of group.optionIndices) droppedOptionIndices.add(idx);
      for (const cid of group.criteriaIds) droppedCriteriaIds.add(cid);
    }

    const remainingOptions = baseMatch.addedOptions.filter(
      (_, idx) => !droppedOptionIndices.has(idx),
    );
    const newEffectivePrice = baseMatch.effectivePriceDkk - totalDroppedPrice;

    const updatedResults: CriterionResult[] = baseMatch.criterionResults.map((cr) => {
      if (!droppedCriteriaIds.has(cr.criterionId)) {
        return cr;
      }
      if (
        cr.criterionId === 'sunroofOpenable' &&
        baseMatch.car.features.panoramicFixedGlass?.status === 'standard'
      ) {
        return {
          criterionId: cr.criterionId,
          status: 'near_miss',
          detailDa: 'Har fast panoramaglastag (tilvalg fravalgt)',
          mustHave: cr.mustHave,
        };
      }
      return {
        criterionId: cr.criterionId,
        status: 'missed',
        detailDa: 'Tilvalg fravalgt for at spare',
        mustHave: cr.mustHave,
      };
    });

    let fulfilledCount = 0;
    let nearMissCount = 0;
    for (const cr of updatedResults) {
      if (isCriterionFulfilled(cr.status)) fulfilledCount += 1;
      else if (cr.status === 'near_miss') nearMissCount += 1;
    }

    results.push({
      ...baseMatch,
      fulfilledCount,
      nearMissCount,
      effectivePriceDkk: newEffectivePrice,
      addedOptions: remainingOptions,
      criterionResults: updatedResults,
      passedMustHaves: true,
    });
  }

  return results;
}

function isSubsetOf(subset: readonly CriterionId[], superset: readonly CriterionId[]): boolean {
  if (subset.length > superset.length) return false;
  const superSetLookup = new Set(superset);
  return subset.every((id) => superSetLookup.has(id));
}

function compareCompromiseRank(a: CompromiseSuggestion, b: CompromiseSuggestion): number {
  // 1. Fewer dropped criteria first (prefer dropping 1 wish over 2)
  if (a.criteriaDropped.length !== b.criteriaDropped.length) {
    return a.criteriaDropped.length - b.criteriaDropped.length;
  }
  // 2. Higher percentage savings first
  if (Math.abs(b.savingsPct - a.savingsPct) > 1e-6) {
    return b.savingsPct - a.savingsPct;
  }
  // 3. Higher fulfilled count first
  if (b.alternativeMatch.fulfilledCount !== a.alternativeMatch.fulfilledCount) {
    return b.alternativeMatch.fulfilledCount - a.alternativeMatch.fulfilledCount;
  }
  // 4. Higher near-miss count first
  if (b.alternativeMatch.nearMissCount !== a.alternativeMatch.nearMissCount) {
    return b.alternativeMatch.nearMissCount - a.alternativeMatch.nearMissCount;
  }
  // 5. Higher DKK savings first
  if (b.savingsDkk !== a.savingsDkk) {
    return b.savingsDkk - a.savingsDkk;
  }
  // 6. Better warranty as quality tie-breaker
  if (b.alternativeMatch.car.warrantyYears !== a.alternativeMatch.car.warrantyYears) {
    return b.alternativeMatch.car.warrantyYears - a.alternativeMatch.car.warrantyYears;
  }
  return a.alternativeMatch.car.id.localeCompare(b.alternativeMatch.car.id);
}

/**
 * Finds all Pareto-optimal, deduplicated compromise alternatives relative to a
 * specific `baseMatch` (comparing both competing cars/trims AND dropping an optional
 * equipment package on the same car model).
 */
export function findCompromisesForMatch(
  baseMatch: MatchResult,
  allMatches: readonly MatchResult[],
  options: CompromiseOptions = {},
): CompromiseSuggestion[] {
  const minSavingsPct = Math.max(0, options.compromiseMinSavingsPct ?? DEFAULT_MIN_SAVINGS_PCT);
  const maxDrop: 1 | 2 = options.maxCompromiseDrop === 2 ? 2 : DEFAULT_MAX_DROP;
  const maxResults = Math.max(1, options.maxResults ?? DEFAULT_MAX_RESULTS);

  if (!baseMatch.passedMustHaves) return [];
  if (baseMatch.totalCount < 2 || baseMatch.fulfilledCount < 2) return [];
  if (baseMatch.effectivePriceDkk <= 0) return [];

  const baseFulfilledIds = new Set<CriterionId>();
  const mustHaveIds = new Set<CriterionId>();

  for (const cr of baseMatch.criterionResults) {
    if (isCriterionFulfilled(cr.status)) {
      baseFulfilledIds.add(cr.criterionId);
    }
    if (cr.mustHave) {
      mustHaveIds.add(cr.criterionId);
    }
  }

  // Combine competing cars/trims + same-car optional package drop candidates
  const candidatePool: MatchResult[] = [
    ...allMatches.filter((m) => m.passedMustHaves && m.car.id !== baseMatch.car.id),
    ...buildSameCarOptionDropAlternatives(baseMatch, maxDrop),
  ];

  const rawSuggestions: CompromiseSuggestion[] = [];

  for (const alt of candidatePool) {
    if (!alt.passedMustHaves) continue;
    if (alt.fulfilledCount >= baseMatch.fulfilledCount) continue;
    if (alt.fulfilledCount < baseMatch.fulfilledCount - maxDrop) continue;
    if (alt.effectivePriceDkk >= baseMatch.effectivePriceDkk) continue;

    const savingsDkk = baseMatch.effectivePriceDkk - alt.effectivePriceDkk;
    const savingsPct = (savingsDkk / baseMatch.effectivePriceDkk) * 100;

    if (savingsPct < minSavingsPct - 1e-9) continue;

    const altFulfilledIds = new Set<CriterionId>(
      alt.criterionResults
        .filter((cr) => isCriterionFulfilled(cr.status))
        .map((cr) => cr.criterionId),
    );

    const criteriaDropped: CriterionId[] = [];
    for (const id of baseFulfilledIds) {
      if (!altFulfilledIds.has(id)) {
        criteriaDropped.push(id);
      }
    }

    if (criteriaDropped.length < 1 || criteriaDropped.length > maxDrop) continue;
    if (criteriaDropped.some((id) => mustHaveIds.has(id))) continue;

    rawSuggestions.push({
      baseMatch,
      alternativeMatch: alt,
      criteriaDropped,
      savingsDkk,
      savingsPct: Math.round(savingsPct * 10) / 10,
      explanationDa: buildExplanationDa(baseMatch, alt, criteriaDropped, savingsDkk, savingsPct),
    });
  }

  if (rawSuggestions.length === 0) return [];

  // Pareto dominance pruning: drop A if B achieves >= fulfilledCount, <= effectivePriceDkk,
  // drops a subset of A's dropped criteria, and is strictly better on at least one dimension.
  const paretoOptimal = rawSuggestions.filter((candA, idxA) => {
    for (let idxB = 0; idxB < rawSuggestions.length; idxB += 1) {
      if (idxA === idxB) continue;
      const candB = rawSuggestions[idxB]!;

      const betterOrEqualFulfilled =
        candB.alternativeMatch.fulfilledCount >= candA.alternativeMatch.fulfilledCount;
      const betterOrEqualPrice =
        candB.alternativeMatch.effectivePriceDkk <= candA.alternativeMatch.effectivePriceDkk;
      const subsetDrops = isSubsetOf(candB.criteriaDropped, candA.criteriaDropped);

      if (!betterOrEqualFulfilled || !betterOrEqualPrice || !subsetDrops) {
        continue;
      }

      const strictlyBetter =
        candB.alternativeMatch.fulfilledCount > candA.alternativeMatch.fulfilledCount ||
        candB.alternativeMatch.effectivePriceDkk < candA.alternativeMatch.effectivePriceDkk ||
        candB.criteriaDropped.length < candA.criteriaDropped.length;

      if (strictlyBetter) {
        return false;
      }
    }
    return true;
  });

  // Deduplicate by unique dropped-criteria signature so each suggestion offers a distinct trade-off
  const bestByDropSignature = new Map<string, CompromiseSuggestion>();
  for (const suggestion of paretoOptimal) {
    const signature = [...suggestion.criteriaDropped].sort().join('|');
    const existing = bestByDropSignature.get(signature);
    if (!existing || compareCompromiseRank(suggestion, existing) < 0) {
      bestByDropSignature.set(signature, suggestion);
    }
  }

  const deduped = Array.from(bestByDropSignature.values()).sort(compareCompromiseRank);

  // Deduplicate by alternative car ID so the same car isn't repeated with multiple drop sets
  const seenCarIds = new Set<string>();
  const diverse: CompromiseSuggestion[] = [];
  for (const item of deduped) {
    const key =
      item.alternativeMatch.car.id === baseMatch.car.id
        ? `same-car:${item.alternativeMatch.car.id}:${item.criteriaDropped.join(',')}`
        : item.alternativeMatch.car.id;
    if (seenCarIds.has(key)) continue;
    seenCarIds.add(key);
    diverse.push(item);
    if (diverse.length >= maxResults) break;
  }

  return diverse;
}

/**
 * Convenience helper for individual car cards: returns the single best smart compromise
 * alternative for `baseMatch`, or `null` if none meets the savings threshold.
 */
export function findCompromiseForMatch(
  baseMatch: MatchResult,
  allMatches: readonly MatchResult[],
  options: CompromiseOptions = {},
): CompromiseSuggestion | null {
  const results = findCompromisesForMatch(baseMatch, allMatches, {
    ...options,
    maxResults: 1,
  });
  return results[0] ?? null;
}

/**
 * Top-level Pareto Compromise Engine ("7 af 8" vs "6 af 8 til >=10 % lavere pris").
 *
 * Benchmarks against the CHEAPEST eligible car achieving the highest fulfilledCount
 * (`topFulfilled`), so every surfaced compromise represents a genuine saving over the
 * most affordable way to achieve top fulfillment.
 */
export function findTopCompromises(
  matches: readonly MatchResult[],
  options: CompromiseOptions = {},
): CompromiseSuggestion[] {
  const passed = matches.filter((m) => m.passedMustHaves);
  if (passed.length === 0) return [];

  const totalCount = passed[0]?.totalCount ?? 0;
  if (totalCount < 2) return [];

  let topFulfilled = 0;
  for (const m of passed) {
    if (m.fulfilledCount > topFulfilled) {
      topFulfilled = m.fulfilledCount;
    }
  }

  if (topFulfilled < 2) return [];

  // Pick the cheapest car at topFulfilled as the honest reference benchmark
  const topTier = passed.filter((m) => m.fulfilledCount === topFulfilled);
  topTier.sort((a, b) => {
    if (a.effectivePriceDkk !== b.effectivePriceDkk) {
      return a.effectivePriceDkk - b.effectivePriceDkk;
    }
    if (b.nearMissCount !== a.nearMissCount) {
      return b.nearMissCount - a.nearMissCount;
    }
    if (b.car.warrantyYears !== a.car.warrantyYears) {
      return b.car.warrantyYears - a.car.warrantyYears;
    }
    return a.car.id.localeCompare(b.car.id);
  });

  const baseMatch = topTier[0];
  if (!baseMatch) return [];

  return findCompromisesForMatch(baseMatch, passed, options);
}
