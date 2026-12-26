import type { CarTrim, FeatureKey } from '../types/car';
import type { MarketMode, MatchResult, PriceBasis } from '../types/criteria';
import {
  BUNDLE_INCLUDED_SUFFIX,
  type OptionPackageSummary,
  type OptionPricingBreakdown,
  type ResolvedMarketPrice,
} from './matcherTypes';

/**
 * Adjusts a new-car factory option price for the selected market basis.
 * On 1-3 year Danish used cars, factory comfort/tech packages typically retain ~50%
 * residual value while towbars retain ~75%, rounded to nearest 500 kr.
 */
export function adjustOptionPriceForMarket(
  rawPriceDkk: number,
  featureKey: FeatureKey,
  priceBasis: PriceBasis,
): number {
  const clean = Math.max(0, rawPriceDkk);
  if (clean === 0 || priceBasis === 'new') {
    return clean;
  }
  const factor = featureKey === 'towbarFactory' ? 0.75 : 0.5;
  return Math.max(500, Math.round((clean * factor) / 500) * 500);
}

/**
 * Computes a transparent Danish option-pricing breakdown for a MatchResult
 * (`Basispris` + grouped packages -> `Samlet ca.-pris`), clearly distinguishing
 * distinct paid packages from criteria bundled at 0 kr. inside a shared package.
 */
export function getOptionPricingBreakdown(match: MatchResult): OptionPricingBreakdown {
  const addedOptionsTotalDkk = match.addedOptions.reduce(
    (sum, opt) => sum + opt.priceDkk,
    0,
  );
  const isUsedOptionEstimate =
    match.priceBasis === 'used' && match.addedOptions.length > 0;

  const packages: OptionPackageSummary[] = [];
  const packageByBundleKey = new Map<string, OptionPackageSummary>();
  const packageByNormNote = new Map<string, OptionPackageSummary>();

  // First register paid packages
  for (const opt of match.addedOptions) {
    const isBundled = Boolean(opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX));
    if (!isBundled) {
      const cleanNote = opt.noteDa?.trim() ?? '';
      const displayName = cleanNote || opt.labelDa;
      const pkg: OptionPackageSummary = {
        nameDa: displayName,
        priceDkk: opt.priceDkk,
        criteriaIds: [opt.criterionId],
        criteriaLabelsDa: [opt.labelDa],
        isUsedEstimate: isUsedOptionEstimate,
      };
      packages.push(pkg);
      if (opt.bundleKey) {
        packageByBundleKey.set(opt.bundleKey, pkg);
      }
      if (cleanNote) {
        packageByNormNote.set(cleanNote.toLowerCase(), pkg);
      } else if (displayName) {
        packageByNormNote.set(displayName.toLowerCase(), pkg);
      }
    }
  }

  // Attach 0-kr. bundled criteria onto their parent package (bundleKey first, then noteDa)
  for (const opt of match.addedOptions) {
    const isBundled = Boolean(opt.noteDa?.endsWith(BUNDLE_INCLUDED_SUFFIX));
    if (!isBundled) continue;

    const baseNote = opt.noteDa!.slice(0, -BUNDLE_INCLUDED_SUFFIX.length).trim();
    const parent =
      (opt.bundleKey ? packageByBundleKey.get(opt.bundleKey) : undefined) ??
      packageByNormNote.get(baseNote.toLowerCase());
    if (parent) {
      if (!parent.criteriaIds.includes(opt.criterionId)) {
        parent.criteriaIds.push(opt.criterionId);
        parent.criteriaLabelsDa.push(opt.labelDa);
      }
    } else {
      packages.push({
        nameDa: baseNote || opt.labelDa,
        priceDkk: opt.priceDkk,
        criteriaIds: [opt.criterionId],
        criteriaLabelsDa: [opt.labelDa],
        isUsedEstimate: isUsedOptionEstimate,
      });
    }
  }

  const paidPackageCount = packages.filter((p) => p.priceDkk > 0).length;

  return {
    hasRequiredOptions: match.addedOptions.length > 0,
    basePriceDkk: match.basePriceDkk,
    addedOptionsTotalDkk,
    effectivePriceDkk: match.effectivePriceDkk,
    addedOptions: match.addedOptions,
    paidPackageCount: paidPackageCount || (match.addedOptions.length > 0 ? packages.length : 0),
    isUsedOptionEstimate,
    packages,
  };
}

/**
 * Resolves the base price and price basis ('new' | 'used') for a car under the chosen MarketMode.
 * Returns null if the car is not eligible in the selected market mode.
 */
export function resolveMarketPrice(
  car: CarTrim,
  marketMode: MarketMode,
): ResolvedMarketPrice | null {
  if (marketMode === 'new') {
    return car.priceNewDkk !== null
      ? { basePriceDkk: car.priceNewDkk, priceBasis: 'new' }
      : null;
  }

  if (marketMode === 'used') {
    return car.priceUsed1To3YrDkk !== null
      ? { basePriceDkk: car.priceUsed1To3YrDkk, priceBasis: 'used' }
      : null;
  }

  // 'both': pick the lowest available base price
  if (car.priceNewDkk !== null && car.priceUsed1To3YrDkk !== null) {
    if (car.priceUsed1To3YrDkk < car.priceNewDkk) {
      return { basePriceDkk: car.priceUsed1To3YrDkk, priceBasis: 'used' };
    }
    return { basePriceDkk: car.priceNewDkk, priceBasis: 'new' };
  }

  if (car.priceNewDkk !== null) {
    return { basePriceDkk: car.priceNewDkk, priceBasis: 'new' };
  }

  if (car.priceUsed1To3YrDkk !== null) {
    return { basePriceDkk: car.priceUsed1To3YrDkk, priceBasis: 'used' };
  }

  return null;
}
