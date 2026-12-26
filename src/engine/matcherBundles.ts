import type { FeatureAvailability, FeatureKey } from '../types/car';
import type { AddedOption, CriterionResult, PriceBasis } from '../types/criteria';
import { formatDkk } from './formatDa';
import {
  BUNDLE_INCLUDED_SUFFIX,
  type PendingOptionalSelection,
  type ResolvedBundlesResult,
} from './matcherTypes';

export function getCanonicalBundleKey(
  featureKey: FeatureKey,
  availability: FeatureAvailability,
): string {
  const explicitBundle = availability.bundleId?.trim().toLowerCase();
  if (explicitBundle) {
    return `bundle:${explicitBundle}`;
  }
  const rawNote = availability.noteDa?.trim().toLowerCase();
  if (rawNote) {
    return `note:${rawNote}`;
  }
  return `key:${featureKey}`;
}

/**
 * Resolves a set of optional feature selections into order-independent bundle prices:
 * - Groups by canonical bundleKey (`bundleId` > normalized `noteDa` > `featureKey`).
 * - Charges `Math.max(...prices)` per bundle so user click order NEVER changes the price.
 * - Resolves transitive `includesBundles` hierarchy so parent packages absorb sub-packages at 0 kr.
 */
export function resolveBundleSelections(
  selections: readonly PendingOptionalSelection[],
  priceBasis: PriceBasis,
): ResolvedBundlesResult {
  if (selections.length === 0) {
    return {
      totalPriceDkk: 0,
      addedOptions: [],
      resultsByIndex: new Map(),
    };
  }

  interface BundleGroup {
    bundleKey: string;
    bundleIds: Set<string>;
    includesBundles: Set<string>;
    items: PendingOptionalSelection[];
    maxPriceDkk: number;
    repItem: PendingOptionalSelection;
    displayNote: string;
  }

  const groupMap = new Map<string, BundleGroup>();
  const groups: BundleGroup[] = [];

  for (const item of selections) {
    let group = groupMap.get(item.bundleKey);
    if (!group) {
      group = {
        bundleKey: item.bundleKey,
        bundleIds: new Set<string>(),
        includesBundles: new Set<string>(),
        items: [],
        maxPriceDkk: 0,
        repItem: item,
        displayNote: item.noteDa || item.def.shortLabelDa,
      };
      groupMap.set(item.bundleKey, group);
      groups.push(group);
    }

    group.items.push(item);
    if (item.bundleId) {
      group.bundleIds.add(item.bundleId);
    }
    for (const inc of item.includesBundles) {
      group.includesBundles.add(inc);
    }
    if (item.adjustedPriceDkk > group.maxPriceDkk) {
      group.maxPriceDkk = item.adjustedPriceDkk;
      group.repItem = item;
      if (item.noteDa) {
        group.displayNote = item.noteDa;
      }
    } else if (!group.repItem.noteDa && item.noteDa) {
      group.displayNote = item.noteDa;
    }
  }

  // Build map from explicit bundleId -> BundleGroup for hierarchical includesBundles lookup
  const groupByBundleId = new Map<string, BundleGroup>();
  for (const g of groups) {
    for (const bid of g.bundleIds) {
      groupByBundleId.set(bid, g);
    }
  }

  // Compute transitive subsumption: if Group A includes bundleId X, and X includes Y,
  // then both X and Y are subsumed by Group A (choosing highest-priced active ancestor).
  const subsumedBy = new Map<BundleGroup, BundleGroup>();
  for (const parent of groups) {
    const queue = Array.from(parent.includesBundles);
    const visited = new Set<string>(queue);

    while (queue.length > 0) {
      const childId = queue.shift()!;
      const childGroup = groupByBundleId.get(childId);
      if (!childGroup || childGroup === parent) continue;

      const existingParent = subsumedBy.get(childGroup);
      if (!existingParent || parent.maxPriceDkk > existingParent.maxPriceDkk) {
        subsumedBy.set(childGroup, parent);
      }

      for (const grandChildId of childGroup.includesBundles) {
        if (!visited.has(grandChildId)) {
          visited.add(grandChildId);
          queue.push(grandChildId);
        }
      }
    }
  }

  // Prevent cycles (if A includes B and B includes A, keep the higher-priced group paid)
  for (const [child, parent] of Array.from(subsumedBy.entries())) {
    if (subsumedBy.get(parent) === child) {
      if (parent.maxPriceDkk >= child.maxPriceDkk) {
        subsumedBy.delete(parent);
      } else {
        subsumedBy.delete(child);
      }
    }
  }

  const addedOptions: AddedOption[] = [];
  const resultsByIndex = new Map<number, CriterionResult>();
  let totalPriceDkk = 0;

  const estPrefix = priceBasis === 'used' ? 'ca. +' : '+';

  // Emit parent (non-subsumed) groups first so addedOptions always lists paid packages before bundled items
  const orderedGroups = [
    ...groups.filter((g) => !subsumedBy.has(g)),
    ...groups.filter((g) => subsumedBy.has(g)),
  ];

  for (const group of orderedGroups) {
    const parentGroup = subsumedBy.get(group);

    if (parentGroup) {
      const parentName = parentGroup.displayNote;
      for (const item of group.items) {
        addedOptions.push({
          criterionId: item.def.id,
          featureKey: item.featureKey,
          labelDa: item.def.shortLabelDa,
          priceDkk: 0,
          noteDa: `${parentName}${BUNDLE_INCLUDED_SUFFIX}`,
          bundleKey: parentGroup.bundleKey,
        });
        resultsByIndex.set(item.criterionIndex, {
          criterionId: item.selected.criterionId,
          status: 'met_via_option',
          detailDa: `Tilvalg (inkl. i ${parentName})`,
          optionPriceDkk: 0,
          mustHave: item.mustHave,
        });
      }
      continue;
    }

    // Active paid group: charge maxPriceDkk on repItem, 0 kr. on any co-bundled siblings
    totalPriceDkk += group.maxPriceDkk;

    for (const item of group.items) {
      const isPrimary = item === group.repItem;
      if (isPrimary) {
        const rawNote = group.displayNote !== item.def.shortLabelDa ? group.displayNote : item.noteDa;
        addedOptions.push({
          criterionId: item.def.id,
          featureKey: item.featureKey,
          labelDa: item.def.shortLabelDa,
          priceDkk: group.maxPriceDkk,
          noteDa: rawNote || undefined,
          bundleKey: group.bundleKey,
        });
        const detailDa =
          group.maxPriceDkk > 0
            ? rawNote
              ? `Tilvalg (${estPrefix}${formatDkk(group.maxPriceDkk)} · ${rawNote})`
              : `Tilvalg (${estPrefix}${formatDkk(group.maxPriceDkk)})`
            : rawNote
              ? `Tilvalg (${rawNote})`
              : 'Tilvalg';
        resultsByIndex.set(item.criterionIndex, {
          criterionId: item.selected.criterionId,
          status: 'met_via_option',
          detailDa,
          optionPriceDkk: group.maxPriceDkk,
          mustHave: item.mustHave,
        });
      } else {
        const parentName = group.displayNote;
        addedOptions.push({
          criterionId: item.def.id,
          featureKey: item.featureKey,
          labelDa: item.def.shortLabelDa,
          priceDkk: 0,
          noteDa: `${parentName}${BUNDLE_INCLUDED_SUFFIX}`,
          bundleKey: group.bundleKey,
        });
        resultsByIndex.set(item.criterionIndex, {
          criterionId: item.selected.criterionId,
          status: 'met_via_option',
          detailDa: `Tilvalg (inkl. i ${parentName})`,
          optionPriceDkk: 0,
          mustHave: item.mustHave,
        });
      }
    }
  }

  return {
    totalPriceDkk,
    addedOptions,
    resultsByIndex,
  };
}

/**
 * Exact 0/1 subset selection over distinct soft option bundles when maxPriceDkk is mustHave: true.
 * Maximizes the number of fulfilled soft criteria while staying <= budgetTarget,
 * breaking ties by lowest total price.
 */
export function selectBudgetOptimalSoftOptions(
  mandatoryOpts: readonly PendingOptionalSelection[],
  softOpts: readonly PendingOptionalSelection[],
  basePriceDkk: number,
  budgetTarget: number,
  priceBasis: PriceBasis,
): PendingOptionalSelection[] {
  if (softOpts.length === 0) return [];

  // Group soft options by canonical bundleKey so co-bundled criteria toggle atomically
  const softGroupsMap = new Map<string, PendingOptionalSelection[]>();
  for (const opt of softOpts) {
    const existing = softGroupsMap.get(opt.bundleKey);
    if (existing) existing.push(opt);
    else softGroupsMap.set(opt.bundleKey, [opt]);
  }
  const allSoftGroups = Array.from(softGroupsMap.values());

  // First separate zero-marginal-cost soft groups (already covered by mandatoryOpts)
  const mandatoryCost = resolveBundleSelections(mandatoryOpts, priceBasis).totalPriceDkk;
  const freeSoft: PendingOptionalSelection[] = [];
  const paidSoftGroups: PendingOptionalSelection[][] = [];

  for (const grp of allSoftGroups) {
    const withGrpCost = resolveBundleSelections([...mandatoryOpts, ...grp], priceBasis).totalPriceDkk;
    if (withGrpCost <= mandatoryCost) {
      freeSoft.push(...grp);
    } else {
      paidSoftGroups.push(grp);
    }
  }

  if (paidSoftGroups.length === 0) {
    return freeSoft;
  }

  const fixedBaseOpts = [...mandatoryOpts, ...freeSoft];

  // Exact search for up to 14 distinct paid soft packages (2^14 = 16k max, real cars have 1-6)
  if (paidSoftGroups.length <= 14) {
    let bestCriteriaCount = freeSoft.length;
    let bestTotalPrice = basePriceDkk + mandatoryCost;
    let bestChosen: PendingOptionalSelection[] = freeSoft;

    const totalMasks = 1 << paidSoftGroups.length;
    for (let mask = 1; mask < totalMasks; mask += 1) {
      const candidateSoft: PendingOptionalSelection[] = [...freeSoft];
      for (let bit = 0; bit < paidSoftGroups.length; bit += 1) {
        if ((mask & (1 << bit)) !== 0) {
          candidateSoft.push(...paidSoftGroups[bit]!);
        }
      }

      // Quick prune: if this subset can't beat or tie bestCriteriaCount, skip resolution
      if (candidateSoft.length < bestCriteriaCount) continue;

      const resolved = resolveBundleSelections([...mandatoryOpts, ...candidateSoft], priceBasis);
      const totalPrice = basePriceDkk + resolved.totalPriceDkk;
      if (totalPrice > budgetTarget) continue;

      if (
        candidateSoft.length > bestCriteriaCount ||
        (candidateSoft.length === bestCriteriaCount && totalPrice < bestTotalPrice)
      ) {
        bestCriteriaCount = candidateSoft.length;
        bestTotalPrice = totalPrice;
        bestChosen = candidateSoft;
      }
    }

    return bestChosen;
  }

  // Greedy fallback if a synthetic test ever creates >14 independent soft bundles
  const sortedByValue = [...paidSoftGroups].sort((a, b) => {
    const costA = Math.max(...a.map((i) => i.adjustedPriceDkk));
    const costB = Math.max(...b.map((i) => i.adjustedPriceDkk));
    return costA / a.length - costB / b.length;
  });

  const chosen: PendingOptionalSelection[] = [...freeSoft];
  for (const grp of sortedByValue) {
    const trial = [...fixedBaseOpts, ...chosen.filter((c) => !freeSoft.includes(c)), ...grp];
    const resolved = resolveBundleSelections(trial, priceBasis);
    if (basePriceDkk + resolved.totalPriceDkk <= budgetTarget) {
      chosen.push(...grp);
    }
  }
  return chosen;
}
