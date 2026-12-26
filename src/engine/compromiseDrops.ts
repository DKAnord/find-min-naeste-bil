import { CRITERIA_BY_ID } from '../data/criteria';
import type {
  AddedOption,
  CriterionId,
  CriterionResult,
  MatchResult,
  SelectedCriterion,
} from '../types/criteria';
import { formatCarName, formatDkk } from './formatDa';
import { evaluateNumericCriterion } from './matcherCriteria';
import { BUNDLE_INCLUDED_SUFFIX, isCriterionFulfilled } from './matcherTypes';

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

export function buildExplanationDa(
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

export interface OptionBundleGroup {
  priceDkk: number;
  optionIndices: number[];
  criteriaIds: CriterionId[];
}

/**
 * Groups paid addedOptions on a baseMatch with any 0-kr. bundled options that
 * share the same canonical bundleKey or package note, so dropping a paid package
 * drops all criteria in it (including note-less bundles).
 */
export function extractOptionBundleGroups(baseMatch: MatchResult): OptionBundleGroup[] {
  const groups: OptionBundleGroup[] = [];
  const paidByBundleKey = new Map<string, OptionBundleGroup>();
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
      if (opt.bundleKey) {
        paidByBundleKey.set(opt.bundleKey, group);
      }
      const normNote = opt.noteDa?.trim().toLowerCase();
      if (normNote) {
        paidByNormNote.set(normNote, group);
      } else if (opt.labelDa.trim()) {
        paidByNormNote.set(opt.labelDa.trim().toLowerCase(), group);
      }
    }
  });

  baseMatch.addedOptions.forEach((opt: AddedOption, index: number) => {
    if (opt.priceDkk === 0 && (opt.bundleKey || opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX))) {
      const baseNote = opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX)
        ? opt.noteDa.slice(0, -BUNDLE_INCLUDED_SUFFIX.length).trim().toLowerCase()
        : '';
      const parent =
        (opt.bundleKey ? paidByBundleKey.get(opt.bundleKey) : undefined) ??
        (baseNote ? paidByNormNote.get(baseNote) : undefined);
      if (parent && !parent.optionIndices.includes(index)) {
        parent.optionIndices.push(index);
        if (!parent.criteriaIds.includes(opt.criterionId)) {
          parent.criteriaIds.push(opt.criterionId);
        }
      }
    }
  });

  return groups;
}

export function parseDanishInt(text: string): number | null {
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

export interface SameCarDropAlternative {
  match: MatchResult;
  droppedOptionIds: CriterionId[];
  budgetFlippedToMet: boolean;
}

/**
 * Generates synthetic same-car alternatives obtained by dropping 1 (or 2 when maxDrop === 2)
 * non-mustHave optional equipment packages from baseMatch, re-evaluating maxPriceDkk honestly.
 */
export function buildSameCarOptionDropAlternatives(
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
