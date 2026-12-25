import {
  ArrowDownUp,
  BarChart3,
  Heart,
  LockOpen,
  RotateCcw,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { type BlockingCriterionSummary } from '../../engine';
import type {
  CriterionId,
  MatchResult,
  SearchState,
  SortOption,
} from '../../types/criteria';
import { CriterionIcon } from '../visuals';
import { CarMatchCard } from './CarMatchCard';
import type { ResultsViewTab } from './ResultsList';

const SORT_LABELS: Array<{ value: SortOption; labelDa: string }> = [
  { value: 'best_match', labelDa: 'Bedste match' },
  { value: 'lowest_price', labelDa: 'Laveste pris' },
  { value: 'best_value', labelDa: 'Mest værdi for pengene' },
  { value: 'highest_range', labelDa: 'Længst rækkevidde' },
  { value: 'largest_trunk', labelDa: 'Størst bagagerum' },
  { value: 'highest_tow', labelDa: 'Højest trækvægt' },
];

export interface ResultsToolbarProps {
  matches: MatchResult[];
  displayedMatchesCount: number;
  cheaperCompromiseCount: number;
  cheapestTopMatch: MatchResult | null;
  topFulfilledCount: number;
  hasCriteria: boolean;
  criteriaCount: number;
  compromisesCount: number;
  viewTab: ResultsViewTab;
  onlyFavorites: boolean;
  displayedFavoritesCount: number;
  showStandaloneChart: boolean;
  sortBy: SortOption;
  onToggleOnlyFavorites: () => void;
  onToggleStandaloneChart: () => void;
  onSelectSort: (next: SortOption) => void;
  onSelectTab: (tab: ResultsViewTab) => void;
}

export function ResultsToolbar({
  matches,
  displayedMatchesCount,
  cheaperCompromiseCount,
  cheapestTopMatch,
  topFulfilledCount,
  hasCriteria,
  criteriaCount,
  compromisesCount,
  viewTab,
  onlyFavorites,
  displayedFavoritesCount,
  showStandaloneChart,
  sortBy,
  onToggleOnlyFavorites,
  onToggleStandaloneChart,
  onSelectSort,
  onSelectTab,
}: ResultsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[15px] border border-slate-200/90 bg-white px-4 py-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-bold text-[#0F172A] tabular-nums">
            {onlyFavorites
              ? `${displayedMatchesCount} ${displayedMatchesCount === 1 ? 'favorit' : 'favoritter'}`
              : viewTab === 'cheaper_compromises'
                ? `${displayedMatchesCount} billigere kompromis-${displayedMatchesCount === 1 ? 'alternativ' : 'alternativer'}`
                : hasCriteria
                  ? `${displayedMatchesCount} ${displayedMatchesCount === 1 ? 'bilvariant' : 'bilvarianter'} matcher dine krav`
                  : `Alle ${displayedMatchesCount} kuraterede danske bilvarianter`}
          </p>

          {hasCriteria && matches.length > 0 && viewTab === 'all' && (
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              (bedste opfylder {topFulfilledCount} af {matches[0]?.totalCount})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {displayedFavoritesCount > 0 && (
            <button
              type="button"
              onClick={onToggleOnlyFavorites}
              aria-pressed={onlyFavorites}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                onlyFavorites
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300 hover:text-[#0F172A]'
              }`}
            >
              <Heart
                className="h-3.5 w-3.5"
                strokeWidth={1.9}
                fill={onlyFavorites ? 'currentColor' : 'none'}
              />
              <span className="tabular-nums">Favoritter ({displayedFavoritesCount})</span>
            </button>
          )}

          {hasCriteria &&
            criteriaCount >= 2 &&
            compromisesCount === 0 &&
            matches.length >= 2 && (
              <button
                type="button"
                onClick={onToggleStandaloneChart}
                aria-pressed={showStandaloneChart}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  showStandaloneChart
                    ? 'border-[#0B0F14] bg-[#0B0F14] text-white'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300 hover:text-[#0F172A]'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.9} />
                <span>Pris-graf</span>
              </button>
            )}

          {displayedMatchesCount > 0 && (
            <label className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[9px] border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs text-slate-600">
              <ArrowDownUp className="h-3.5 w-3.5 text-slate-500 shrink-0" strokeWidth={1.9} />
              <span className="sr-only">Sortér resultater</span>
              <select
                value={sortBy}
                onChange={(e) => onSelectSort(e.target.value as SortOption)}
                className="bg-transparent pr-1 text-xs font-semibold text-[#0F172A] focus:outline-none cursor-pointer"
              >
                {SORT_LABELS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.labelDa}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {hasCriteria && cheaperCompromiseCount > 0 && (
        <div
          role="tablist"
          aria-label="Filtrér resultatvisning"
          className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === 'all'}
            onClick={() => onSelectTab('all')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewTab === 'all'
                ? 'border-[#0B0F14] bg-[#0B0F14] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span>Alle matches</span>
            <span
              className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                viewTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {matches.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewTab === 'cheaper_compromises'}
            onClick={() => onSelectTab('cheaper_compromises')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewTab === 'cheaper_compromises'
                ? 'border-[#EA580C] bg-[#FF5A1F] text-white shadow-[0_4px_14px_rgba(255,90,31,0.28)]'
                : 'border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412] hover:bg-[#FFEDD5]'
            }`}
          >
            <TrendingDown className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
            <span>Billigere kompromiser</span>
            <span
              className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold ${
                viewTab === 'cheaper_compromises'
                  ? 'bg-white/25 text-white'
                  : 'bg-white text-[#C2410C]'
              }`}
            >
              {cheaperCompromiseCount}
            </span>
          </button>

          {viewTab === 'cheaper_compromises' && cheapestTopMatch && (
            <span className="text-xs text-slate-600 tabular-nums">
              Viser modeller der er mindst 5.000 kr. billigere end{' '}
              <strong className="font-semibold text-[#0F172A]">
                {cheapestTopMatch.car.brand} {cheapestTopMatch.car.model}
              </strong>{' '}
              ({cheapestTopMatch.fulfilledCount}/{cheapestTopMatch.totalCount})
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export interface MustHaveBlockedSectionProps {
  blockedByMustHave: MatchResult[];
  blockingCriteria: BlockingCriterionSummary[];
  searchState: SearchState;
  favoriteIds: Set<string>;
  compareSet: Set<string>;
  canAddCompare: boolean;
  highlightedCarId: string | null;
  onRelaxMustHave: (criterionId: CriterionId) => void;
  onResetCriteria: () => void;
  onOpenDetail: (match: MatchResult) => void;
  onToggleFavorite: (carId: string) => void;
  onToggleCompare: (carId: string) => void;
}

export function MustHaveBlockedSection({
  blockedByMustHave,
  blockingCriteria,
  searchState,
  favoriteIds,
  compareSet,
  canAddCompare,
  highlightedCarId,
  onRelaxMustHave,
  onResetCriteria,
  onOpenDetail,
  onToggleFavorite,
  onToggleCompare,
}: MustHaveBlockedSectionProps) {
  return (
    <section className="space-y-4">
      <div className="rounded-[18px] border border-[#FDBA74] bg-white p-5 sm:p-6 shadow-[0_4px_16px_rgba(15,23,42,0.05)]">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] border border-[#FDBA74]/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#9A3412]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Ingen biler opfylder alle låste krav</span>
        </div>
        <h3 className="mt-2 text-base font-bold tracking-tight text-[#0F172A]">
          Lås et krav op til et ønske for at se de nærmeste biler
        </h3>
        <p className="mt-1 text-sm text-slate-600 max-w-[65ch] text-pretty">
          Du kan ændre et låst <strong className="font-semibold text-[#0F172A]">Skal have</strong>
          -krav til et blødt <strong className="font-semibold text-[#0F172A]">Ønske</strong> med ét
          klik — så ser du straks hele feltet og hvad du sparer:
        </p>

        {blockingCriteria.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {blockingCriteria.map((blocker) => (
              <button
                key={blocker.criterionId}
                type="button"
                onClick={() => onRelaxMustHave(blocker.criterionId)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#FDBA74] bg-[#FFF7ED] px-3.5 py-2 text-xs font-semibold text-[#9A3412] hover:bg-[#FFEDD5] transition-colors cursor-pointer"
              >
                <CriterionIcon criterionId={blocker.criterionId} size={14} tone="current" />
                <LockOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Gør &ldquo;{blocker.labelDa}&rdquo; til ønske</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                  frasorterer {blocker.failedCount}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onResetCriteria}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Nulstil alle kriterier</span>
          </button>
        </div>
      </div>

      {blockedByMustHave.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
            Tættest på dine ønsker (mangler ét eller flere låste krav)
          </h4>
          {blockedByMustHave.slice(0, 3).map((match) => (
            <CarMatchCard
              key={match.car.id}
              match={match}
              marketMode={searchState.marketMode}
              selectedCriteria={searchState.criteria}
              isFavorite={favoriteIds.has(match.car.id)}
              isCompared={compareSet.has(match.car.id)}
              canAddCompare={canAddCompare}
              highlighted={highlightedCarId === match.car.id}
              onOpenDetail={onOpenDetail}
              onToggleFavorite={onToggleFavorite}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}
    </section>
  );
}
