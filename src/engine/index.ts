export {
  evaluateCar,
  getOptionPricingBreakdown,
  isCriterionFulfilled,
  matchCars,
  matchCarsDetailed,
  resolveMarketPrice,
  sortMatchResults,
  type BlockingCriterionSummary,
  type MatchCarsOutput,
  type OptionPricingBreakdown,
  type ResolvedMarketPrice,
} from './matcher';

export {
  findCompromiseForMatch,
  findCompromisesForMatch,
  findTopCompromises,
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
