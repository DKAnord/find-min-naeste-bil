export {
  adjustOptionPriceForMarket,
  BUNDLE_INCLUDED_SUFFIX,
  computeValueScore,
  evaluateCar,
  evaluateNumericCriterion,
  getNumericMetric,
  getNumericShortfallRatio,
  getOptionPricingBreakdown,
  isCriterionFulfilled,
  matchCars,
  matchCarsDetailed,
  resolveMarketPrice,
  sortMatchResults,
  type BlockingCriterionSummary,
  type MatchCarsOutput,
  type OptionPackageSummary,
  type OptionPricingBreakdown,
  type ResolvedMarketPrice,
} from './matcher';

export {
  findCompromiseForMatch,
  findCompromisesForMatch,
  findOptionSavingsTip,
  findTopCompromises,
  formatCriterionDropLabelDa,
  formatDroppedListDa,
  type CompromiseOptions,
} from './compromise';

export {
  buildShareableUrl,
  decodeSearchState,
  decodeSearchStateFromParams,
  encodeSearchState,
  encodeSearchStateToParams,
  syncSearchStateToUrl,
  type DecodedUrlState,
  type EncodeUrlOptions,
} from './urlCodec';

export {
  formatCarName,
  formatDkk,
  formatIntDa,
  formatNumberDa,
  formatPct,
} from './formatDa';

export {
  normalizeDanishText,
  searchCriteria,
  type CriterionSearchMatch,
} from './searchSynonyms';
