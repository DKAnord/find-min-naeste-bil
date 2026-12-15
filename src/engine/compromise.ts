import { CRITERIA_BY_ID } from '../data/criteria';
import type {
  AddedOption,
  CompromiseSuggestion,
  CriterionId,
  CriterionResult,
  MatchResult,
  SelectedCriterion,
} from '../types/criteria';
import { formatCarName, formatDkk } from './formatDa';
import {
  BUNDLE_INCLUDED_SUFFIX,
  evaluateNumericCriterion,
  getNumericShortfallRatio,
  isCriterionFulfilled,
} from './matcher';

export interface CompromiseOptions {
  /** Minimum % savings required to surface a compromise (default 10). */
  compromiseMinSavingsPct?: number;
  /** Maximum number of criteria dropped compared to baseMatch (1 or 2, default 1). */
  maxCompromiseDrop?: 1 | 2;
  /** Maximum number of top compromise suggestions to return (default 3). */
  maxResults?: number;
  /** Optional active criteria list (SearchState is directly assignable to CompromiseOptions). */
  criteria?: readonly SelectedCriterion[];
}

const DEFAULT_MIN_SAVINGS_PCT = 10;
const DEFAULT_MAX_DROP: 1 | 2 = 1;
const DEFAULT_MAX_RESULTS = 3;

/** Numeric criteria where dropping >35% below target produces absurd category mismatches (e.g. Aygo X for 500 L family). */
const EXTREME_GAP_SENSITIVE_CRITERIA = new Set<CriterionId>([
  'trunkLiters',
  'trunkMaxLiters',
  'towWeightKg',
  'wltpRangeKm',
  'realWorldRangeKm',
  'seats',
  'isofixCount',
]);

const MIN_ACCEPTABLE_NUMERIC_PROXIMITY = 0.65;

/**
 * Formats a criterion's Danish short label for mid-sentence usage while preserving
 * acronyms (WLTP, DC, AC, V2L, ISOFIX, HUD, LED) and proper nouns (Euro NCAP, CarPlay).
 */
export function formatCriterionDropLabelDa(criterionId: CriterionId): string {
  const shortLabel = CRITERIA_BY_ID[criterionId]?.shortLabelDa ?? criterionId;
  if (/^[A-ZÆØÅ][A-ZÆØÅ0-9]/.test(shortLabel) || shortLabel.startsWith('Euro ')) {
    return shortLabel;
  }
  return shortLabel.charAt(0).toLowerCase() + shortLabel.slice(1);
}

/**
 * Formats 1 or more dropped criterion IDs into natural Danish (e.g. "åbent soltag og trækvægt").
 */
export function formatDroppedListDa(criteriaDropped: readonly CriterionId[]): string {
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
  budgetNowMet = false,
): string {
  const droppedText = formatDroppedListDa(criteriaDropped);
  const roundedPct = Math.round(savingsPct);
  const carName = formatCarName(alt.car);

  if (alt.car.id === baseMatch.car.id) {
    const budgetSuffix = budgetNowMet ? ' og kommer inden for dit budget' : '';
    return `Fravælg tilvalget ${droppedText} på ${carName} og spar ${formatDkk(savingsDkk)} (-${roundedPct} %)${budgetSuffix} — opfylder stadig ${alt.fulfilledCount} af ${alt.totalCount} kriterier.`;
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
  const paidByNormNote = new Map<string, OptionBundleGroup>();

  baseMatch.addedOptions.forEach((opt: AddedOption, index: number) => {
    const isBundled = Boolean(opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX));
    if (opt.priceDkk > 0 && !isBundled) {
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

  baseMatch.addedOptions.forEach((opt: AddedOption, index: number) => {
    if (opt.priceDkk === 0 && opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX)) {
      const baseNote = opt.noteDa
        .slice(0, -BUNDLE_INCLUDED_SUFFIX.length)
        .trim()
        .toLowerCase();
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

function parseDanishInt(text: string): number | null {
  const digits = text.replace(/\./g, '').replace(',', '.');
  const num = Number(digits);
  return Number.isFinite(num) ? num : null;
}

/**
 * Resolves the user's active maxPriceDkk SelectedCriterion from options.criteria,
 * or infers it defensively from baseMatch's maxPriceDkk detailDa if omitted.
 */
function resolveMaxPriceCriterion(
  baseMatch: MatchResult,
  criteria?: readonly SelectedCriterion[],
): SelectedCriterion | null {
  const fromState = criteria?.find((c) => c.criterionId === 'maxPriceDkk');
  if (fromState) return fromState;

  const baseRes = baseMatch.criterionResults.find((cr) => cr.criterionId === 'maxPriceDkk');
  if (!baseRes) return null;

  // Fallback inference from detailDa e.g. "209.990 kr. (+14.990 kr. over budget)" -> target 195.000
  const overMatch = baseRes.detailDa.match(
    /([\d.]+)\s*kr\.\s*\(\+([\d.]+)\s*kr\.\s*over budget\)/i,
  );
  if (overMatch) {
    const actual = parseDanishInt(overMatch[1]!);
    const diff = parseDanishInt(overMatch[2]!);
    if (actual !== null && diff !== null && actual > diff) {
      return {
        criterionId: 'maxPriceDkk',
        value: actual - diff,
        mustHave: baseRes.mustHave,
      };
    }
  }

  return null;
}

interface SameCarDropAlternative {
  match: MatchResult;
  droppedOptionIds: CriterionId[];
  budgetFlippedToMet: boolean;
}

/**
 * Generates synthetic same-car alternatives obtained by dropping 1 (or 2 when maxDrop === 2)
 * non-mustHave optional equipment packages from baseMatch, re-evaluating maxPriceDkk honestly.
 */
function buildSameCarOptionDropAlternatives(
  baseMatch: MatchResult,
  maxDrop: 1 | 2,
  criteria?: readonly SelectedCriterion[],
): SameCarDropAlternative[] {
  if (baseMatch.addedOptions.length === 0) return [];

  const mustHaveIds = new Set(
    baseMatch.criterionResults
      .filter((cr) => cr.mustHave)
      .map((cr) => cr.criterionId),
  );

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

  const maxPriceCriterion = resolveMaxPriceCriterion(baseMatch, criteria);
  const maxPriceDef = CRITERIA_BY_ID.maxPriceDkk;
  const baseMaxPriceRes = baseMatch.criterionResults.find(
    (cr) => cr.criterionId === 'maxPriceDkk',
  );
  const baseMetBudget = baseMaxPriceRes ? isCriterionFulfilled(baseMaxPriceRes.status) : false;

  const results: SameCarDropAlternative[] = [];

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
    let budgetFlippedToMet = false;

    const updatedResults: CriterionResult[] = baseMatch.criterionResults.map((cr) => {
      if (cr.criterionId === 'maxPriceDkk') {
        if (maxPriceCriterion && maxPriceDef) {
          const reEvaluated = evaluateNumericCriterion(
            baseMatch.car,
            maxPriceCriterion,
            maxPriceDef,
            newEffectivePrice,
            remainingOptions.length,
          );
          if (!baseMetBudget && isCriterionFulfilled(reEvaluated.status)) {
            budgetFlippedToMet = true;
          }
          return reEvaluated;
        }
        // Even if budget was already met on baseMatch, update displayed price text
        if (baseMetBudget) {
          return {
            ...cr,
            detailDa:
              remainingOptions.length > 0
                ? `${formatDkk(newEffectivePrice)} inkl. tilvalg`
                : formatDkk(newEffectivePrice),
          };
        }
        return cr;
      }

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
      match: {
        ...baseMatch,
        fulfilledCount,
        nearMissCount,
        effectivePriceDkk: newEffectivePrice,
        addedOptions: remainingOptions,
        criterionResults: updatedResults,
        passedMustHaves: true,
      },
      droppedOptionIds: Array.from(droppedCriteriaIds),
      budgetFlippedToMet,
    });
  }

  return results;
}

/**
 * Estimates proximity (0..1) of a dropped numeric criterion on `alt`.
 * Uses exact target from options.criteria when available, else infers cleanly from detailDa.
 */
function estimateDroppedProximity(
  alt: MatchResult,
  criterionId: CriterionId,
  criteriaById: Map<CriterionId, SelectedCriterion>,
): number | null {
  if (!EXTREME_GAP_SENSITIVE_CRITERIA.has(criterionId)) return null;

  const selected = criteriaById.get(criterionId);
  if (selected && typeof selected.value === 'number') {
    return getNumericShortfallRatio(alt.car, criterionId, selected.value, alt.effectivePriceDkk);
  }

  // Fallback inference from alt's CriterionResult detailDa
  const res = alt.criterionResults.find((cr) => cr.criterionId === criterionId);
  if (!res) return null;

  if (/\(0\s*(?:kg|L)\)/i.test(res.detailDa) || /ikke relevant/i.test(res.detailDa)) {
    return 0;
  }

  // e.g. "231 L (269 L under dit krav)" or "475 km WLTP (25 km under dit krav)"
  const underMatch = res.detailDa.match(
    /^([\d.,]+)\s*[^\d(]*\(([\d.,]+)\s*[^)]*under dit krav\)/i,
  );
  if (underMatch) {
    const actual = parseDanishInt(underMatch[1]!);
    const diff = parseDanishInt(underMatch[2]!);
    if (actual !== null && diff !== null && actual + diff > 0) {
      return Math.max(0, Math.min(1, actual / (actual + diff)));
    }
  }

  // e.g. "5 sæder (krav: min. 7)"
  const minMatch = res.detailDa.match(/^([\d.,]+)\s*[^\d(]*\(krav:\s*min\.\s*([\d.,]+)\)/i);
  if (minMatch) {
    const actual = parseDanishInt(minMatch[1]!);
    const target = parseDanishInt(minMatch[2]!);
    if (actual !== null && target !== null && target > 0) {
      return Math.max(0, Math.min(1, actual / target));
    }
  }

  return null;
}

interface ScoredCompromise {
  suggestion: CompromiseSuggestion;
  droppedNearMissCount: number;
  avgNumericProximity: number;
  minNumericProximity: number;
}

function isSubsetOf(subset: readonly CriterionId[], superset: readonly CriterionId[]): boolean {
  if (subset.length > superset.length) return false;
  const superSetLookup = new Set(superset);
  return subset.every((id) => superSetLookup.has(id));
}

function compareWithinDropSignature(a: ScoredCompromise, b: ScoredCompromise): number {
  // Within the same dropped criterion (e.g. both drop trunkLiters):
  // 1. Prefer candidates that are a near_miss on the dropped criterion (e.g. 470 L vs 500 L)
  if (b.droppedNearMissCount !== a.droppedNearMissCount) {
    return b.droppedNearMissCount - a.droppedNearMissCount;
  }
  // 2. Prefer higher fulfillment
  if (b.suggestion.alternativeMatch.fulfilledCount !== a.suggestion.alternativeMatch.fulfilledCount) {
    return b.suggestion.alternativeMatch.fulfilledCount - a.suggestion.alternativeMatch.fulfilledCount;
  }
  // 3. Higher percentage savings
  if (Math.abs(b.suggestion.savingsPct - a.suggestion.savingsPct) > 1e-6) {
    return b.suggestion.savingsPct - a.suggestion.savingsPct;
  }
  // 4. Closer proximity to requirement
  if (Math.abs(b.avgNumericProximity - a.avgNumericProximity) > 0.02) {
    return b.avgNumericProximity - a.avgNumericProximity;
  }
  return b.suggestion.alternativeMatch.car.warrantyYears - a.suggestion.alternativeMatch.car.warrantyYears;
}

function compareOverallCompromiseRank(a: ScoredCompromise, b: ScoredCompromise): number {
  // 1. Fewer dropped criteria first (prefer dropping 1 wish over 2)
  if (a.suggestion.criteriaDropped.length !== b.suggestion.criteriaDropped.length) {
    return a.suggestion.criteriaDropped.length - b.suggestion.criteriaDropped.length;
  }
  // 2. Higher percentage savings first
  if (Math.abs(b.suggestion.savingsPct - a.suggestion.savingsPct) > 1e-6) {
    return b.suggestion.savingsPct - a.suggestion.savingsPct;
  }
  // 3. Near-miss on dropped criterion (barely gave anything up)
  if (b.droppedNearMissCount !== a.droppedNearMissCount) {
    return b.droppedNearMissCount - a.droppedNearMissCount;
  }
  // 4. Higher fulfilled count
  if (b.suggestion.alternativeMatch.fulfilledCount !== a.suggestion.alternativeMatch.fulfilledCount) {
    return b.suggestion.alternativeMatch.fulfilledCount - a.suggestion.alternativeMatch.fulfilledCount;
  }
  // 5. Higher DKK savings
  if (b.suggestion.savingsDkk !== a.suggestion.savingsDkk) {
    return b.suggestion.savingsDkk - a.suggestion.savingsDkk;
  }
  // 6. Better warranty as quality tie-breaker
  if (b.suggestion.alternativeMatch.car.warrantyYears !== a.suggestion.alternativeMatch.car.warrantyYears) {
    return b.suggestion.alternativeMatch.car.warrantyYears - a.suggestion.alternativeMatch.car.warrantyYears;
  }
  return a.suggestion.alternativeMatch.car.id.localeCompare(b.suggestion.alternativeMatch.car.id);
}

/**
 * Finds all Pareto-optimal, gap-aware, deduplicated compromise alternatives relative
 * to a specific `baseMatch` (comparing both competing cars/trims AND dropping an optional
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

  const criteriaById = new Map<CriterionId, SelectedCriterion>(
    (options.criteria ?? []).map((c) => [c.criterionId, c]),
  );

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

  interface RawCandidateInput {
    alt: MatchResult;
    budgetFlippedToMet: boolean;
    isSameCarDrop: boolean;
  }

  const candidatePool: RawCandidateInput[] = [
    ...allMatches
      .filter((m) => m.passedMustHaves && m.car.id !== baseMatch.car.id)
      .map((alt) => ({ alt, budgetFlippedToMet: false, isSameCarDrop: false })),
    ...buildSameCarOptionDropAlternatives(baseMatch, maxDrop, options.criteria).map((item) => ({
      alt: item.match,
      budgetFlippedToMet: item.budgetFlippedToMet,
      isSameCarDrop: true,
    })),
  ];

  const scoredCandidates: ScoredCompromise[] = [];

  for (const { alt, budgetFlippedToMet, isSameCarDrop } of candidatePool) {
    if (!alt.passedMustHaves) continue;
    if (alt.effectivePriceDkk >= baseMatch.effectivePriceDkk) continue;

    // Allow same-car drop with equal fulfilledCount ONLY when dropping an option flipped maxPriceDkk to 'met'
    const allowedEqualFulfilled = isSameCarDrop && budgetFlippedToMet;
    if (!allowedEqualFulfilled && alt.fulfilledCount >= baseMatch.fulfilledCount) continue;
    if (alt.fulfilledCount < baseMatch.fulfilledCount - maxDrop) continue;

    const savingsDkk = baseMatch.effectivePriceDkk - alt.effectivePriceDkk;
    const savingsPct = (savingsDkk / baseMatch.effectivePriceDkk) * 100;

    if (savingsPct < minSavingsPct - 1e-9) continue;

    const altResultsById = new Map<CriterionId, CriterionResult>(
      alt.criterionResults.map((cr) => [cr.criterionId, cr]),
    );

    const criteriaDropped: CriterionId[] = [];
    for (const id of baseFulfilledIds) {
      const altRes = altResultsById.get(id);
      if (!altRes || !isCriterionFulfilled(altRes.status)) {
        criteriaDropped.push(id);
      }
    }

    if (criteriaDropped.length < 1 || criteriaDropped.length > maxDrop) continue;
    if (criteriaDropped.some((id) => mustHaveIds.has(id))) continue;

    // Gap-awareness: measure near-misses and reject absurd numeric category mismatches (>35% below requirement)
    let droppedNearMissCount = 0;
    const numericProximities: number[] = [];
    let hasExtremeGap = false;

    for (const droppedId of criteriaDropped) {
      const altRes = altResultsById.get(droppedId);
      if (altRes?.status === 'near_miss') {
        droppedNearMissCount += 1;
      }

      const prox = estimateDroppedProximity(alt, droppedId, criteriaById);
      if (prox !== null) {
        numericProximities.push(prox);
        if (prox < MIN_ACCEPTABLE_NUMERIC_PROXIMITY) {
          hasExtremeGap = true;
        }
      }
    }

    if (hasExtremeGap) continue;

    const minNumericProximity =
      numericProximities.length > 0 ? Math.min(...numericProximities) : 1;
    const avgNumericProximity =
      numericProximities.length > 0
        ? numericProximities.reduce((sum, p) => sum + p, 0) / numericProximities.length
        : 1;

    scoredCandidates.push({
      suggestion: {
        baseMatch,
        alternativeMatch: alt,
        criteriaDropped,
        savingsDkk,
        savingsPct: Math.round(savingsPct * 10) / 10,
        explanationDa: buildExplanationDa(
          baseMatch,
          alt,
          criteriaDropped,
          savingsDkk,
          savingsPct,
          budgetFlippedToMet,
        ),
      },
      droppedNearMissCount,
      avgNumericProximity,
      minNumericProximity,
    });
  }

  if (scoredCandidates.length === 0) return [];

  // Pareto dominance pruning (protecting near-miss quality on dropped criteria so
  // e.g. a 470 L near-miss family SUV is not dominated by a cheaper 350 L hatchback)
  const paretoOptimal = scoredCandidates.filter((candA, idxA) => {
    for (let idxB = 0; idxB < scoredCandidates.length; idxB += 1) {
      if (idxA === idxB) continue;
      const candB = scoredCandidates[idxB]!;

      const betterOrEqualFulfilled =
        candB.suggestion.alternativeMatch.fulfilledCount >=
        candA.suggestion.alternativeMatch.fulfilledCount;
      const betterOrEqualPrice =
        candB.suggestion.alternativeMatch.effectivePriceDkk <=
        candA.suggestion.alternativeMatch.effectivePriceDkk;
      const subsetDrops = isSubsetOf(
        candB.suggestion.criteriaDropped,
        candA.suggestion.criteriaDropped,
      );
      const betterOrEqualNearMiss = candB.droppedNearMissCount >= candA.droppedNearMissCount;

      if (
        !betterOrEqualFulfilled ||
        !betterOrEqualPrice ||
        !subsetDrops ||
        !betterOrEqualNearMiss
      ) {
        continue;
      }

      const strictlyBetter =
        candB.suggestion.alternativeMatch.fulfilledCount >
          candA.suggestion.alternativeMatch.fulfilledCount ||
        candB.suggestion.alternativeMatch.effectivePriceDkk <
          candA.suggestion.alternativeMatch.effectivePriceDkk ||
        candB.suggestion.criteriaDropped.length < candA.suggestion.criteriaDropped.length ||
        candB.droppedNearMissCount > candA.droppedNearMissCount;

      if (strictlyBetter) {
        return false;
      }
    }
    return true;
  });

  // Deduplicate by unique dropped-criteria signature so each suggestion offers a distinct trade-off
  const bestByDropSignature = new Map<string, ScoredCompromise>();
  for (const scored of paretoOptimal) {
    const signature = [...scored.suggestion.criteriaDropped].sort().join('|');
    const existing = bestByDropSignature.get(signature);
    if (!existing || compareWithinDropSignature(scored, existing) < 0) {
      bestByDropSignature.set(signature, scored);
    }
  }

  const deduped = Array.from(bestByDropSignature.values()).sort(compareOverallCompromiseRank);

  // Deduplicate by alternative car ID so the same car isn't repeated with multiple drop sets
  const seenCarIds = new Set<string>();
  const diverse: CompromiseSuggestion[] = [];
  for (const item of deduped) {
    const alt = item.suggestion.alternativeMatch;
    const key =
      alt.car.id === baseMatch.car.id
        ? `same-car:${alt.car.id}:${item.suggestion.criteriaDropped.join(',')}`
        : alt.car.id;
    if (seenCarIds.has(key)) continue;
    seenCarIds.add(key);
    diverse.push(item.suggestion);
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
 * Dedicated helper for same-car optional package savings (e.g. dropping a 15.000 kr.
 * sunroof or Advanced-pakke on a 350.000 kr. car saves ~4.3% — below a 10% cross-car
 * threshold, yet a highly actionable Danish buyer tip!).
 */
export function findOptionSavingsTip(
  baseMatch: MatchResult,
  options: { minSavingsDkk?: number; criteria?: readonly SelectedCriterion[] } = {},
): CompromiseSuggestion | null {
  const minSavingsDkk = options.minSavingsDkk ?? 10_000;
  if (!baseMatch.passedMustHaves || baseMatch.addedOptions.length === 0) return null;
  if (baseMatch.totalCount < 2 || baseMatch.fulfilledCount < 2) return null;
  if (baseMatch.effectivePriceDkk <= 0) return null;

  const drops = buildSameCarOptionDropAlternatives(baseMatch, 1, options.criteria);
  let best: CompromiseSuggestion | null = null;

  for (const drop of drops) {
    const savingsDkk = baseMatch.effectivePriceDkk - drop.match.effectivePriceDkk;
    if (savingsDkk < minSavingsDkk) continue;

    const savingsPct = (savingsDkk / baseMatch.effectivePriceDkk) * 100;
    const candidate: CompromiseSuggestion = {
      baseMatch,
      alternativeMatch: drop.match,
      criteriaDropped: drop.droppedOptionIds,
      savingsDkk,
      savingsPct: Math.round(savingsPct * 10) / 10,
      explanationDa: buildExplanationDa(
        baseMatch,
        drop.match,
        drop.droppedOptionIds,
        savingsDkk,
        savingsPct,
        drop.budgetFlippedToMet,
      ),
    };

    if (!best || candidate.savingsDkk > best.savingsDkk) {
      best = candidate;
    }
  }

  return best;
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
