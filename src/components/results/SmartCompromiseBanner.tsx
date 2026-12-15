import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  MinusCircle,
  Scale,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import type {
  CompromiseSuggestion,
  CriterionId,
  MatchResult,
} from '../../types/criteria';
import { formatDkk, formatSavingsPct } from '../../utils/deepLinks';
import {
  CarSilhouette,
  extractCarVisualProps,
} from '../visuals/CarSilhouette';
import { MatchScoreRing } from '../visuals/MatchScoreRing';
import { ParetoValueChart } from '../visuals/ParetoValueChart';

export interface SmartCompromiseBannerProps {
  compromises: CompromiseSuggestion[];
  matches: MatchResult[];
  compromiseMinSavingsPct: number;
  selectedCarId?: string | null;
  onSelectCar: (carId: string) => void;
  onInspectMatch: (match: MatchResult) => void;
  onComparePair: (baseCarId: string, altCarId: string) => void;
  onDropCriteria: (criteriaIds: CriterionId[]) => void;
}

function getShortCriterionLabel(id: CriterionId): string {
  return CRITERIA_BY_ID[id]?.shortLabelDa ?? id;
}

/**
 * The signature "Smart Kompromis" Scandinavian showcase card.
 * Compares the cheapest top-matching benchmark car side-by-side against Pareto-optimal
 * cheaper alternatives (e.g. 7/8 vs 6/8 at >=10% lower price), paired with the
 * interactive ParetoValueChart.
 */
export function SmartCompromiseBanner({
  compromises,
  matches,
  compromiseMinSavingsPct,
  selectedCarId = null,
  onSelectCar,
  onInspectMatch,
  onComparePair,
  onDropCriteria,
}: SmartCompromiseBannerProps) {
  const topSuggestions = compromises.slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showChart, setShowChart] = useState(true);

  useEffect(() => {
    if (activeIndex >= topSuggestions.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, topSuggestions.length]);

  if (topSuggestions.length === 0) {
    return null;
  }

  const active = topSuggestions[activeIndex] ?? topSuggestions[0]!;
  const { baseMatch, alternativeMatch, criteriaDropped, savingsDkk, savingsPct } =
    active;
  const isSameCarOptionDrop = baseMatch.car.id === alternativeMatch.car.id;

  // Check if the alternative car has any helpful near-miss nuance on a dropped criterion
  const droppedDetails = criteriaDropped.map((cid) => {
    const res = alternativeMatch.criterionResults.find(
      (r) => r.criterionId === cid,
    );
    return {
      id: cid,
      label: getShortCriterionLabel(cid),
      status: res?.status ?? 'missed',
      detailDa: res?.detailDa ?? '',
    };
  });

  const maxSavingsDkk = Math.max(...topSuggestions.map((s) => s.savingsDkk));
  const maxSavingsPct = Math.max(...topSuggestions.map((s) => s.savingsPct));
  const benchmarkLabel =
    baseMatch.fulfilledCount === baseMatch.totalCount
      ? `Billigste bil med alle ${baseMatch.totalCount} kriterier`
      : `Billigste ${baseMatch.fulfilledCount} af ${baseMatch.totalCount}-match`;
  const benchmarkPhrase =
    baseMatch.fulfilledCount === baseMatch.totalCount
      ? `den billigste bil med alle ${baseMatch.totalCount} kriterier`
      : `den billigste bil med ${baseMatch.fulfilledCount} af ${baseMatch.totalCount} kriterier`;

  return (
    <section
      aria-label="Kloge kompromiser"
      className="rounded-[16px] border border-amber-border bg-gradient-to-b from-[#FFFDF8] to-amber-bg/45 p-4 sm:p-5 shadow-[var(--shadow-card)]"
    >
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-bg border border-amber-border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-amber-ink">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Kloge kompromiser</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-spruce-700 px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              <TrendingDown className="h-3 w-3" strokeWidth={2} />
              <span>
                Spar op til {formatDkk(maxSavingsDkk)} (
                {formatSavingsPct(maxSavingsPct)})
              </span>
            </span>
          </div>
          <h2 className="mt-2 text-base sm:text-[17px] font-semibold tracking-[-0.015em] text-ink">
            Giv slip på{' '}
            {criteriaDropped.length === 1 ? 'ét ønske' : 'to ønsker'} — og spar
            stort mod {benchmarkPhrase}
          </h2>
        </div>

        {/* Switcher between top 3 smart compromise suggestions */}
        {topSuggestions.length > 1 && (
          <div
            role="tablist"
            aria-label="Vælg kompromis-forslag"
            className="flex flex-wrap items-center gap-1.5 shrink-0"
          >
            {topSuggestions.map((suggestion, idx) => {
              const isSelected = idx === activeIndex;
              const tabLabel = suggestion.criteriaDropped
                .map(getShortCriterionLabel)
                .join(' + ');
              return (
                <button
                  key={`${suggestion.alternativeMatch.car.id}-${suggestion.criteriaDropped.join('-')}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-ink/40 bg-amber-ink text-white'
                      : 'border-amber-border bg-surface text-amber-ink hover:bg-amber-bg'
                  }`}
                >
                  <span className="truncate max-w-[130px]">Uden {tabLabel.toLowerCase()}</span>
                  <span
                    className={`tabular-nums font-semibold ${
                      isSelected ? 'text-amber-bg' : 'text-amber-ink'
                    }`}
                  >
                    {formatSavingsPct(suggestion.savingsPct)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Side-by-side Benchmark vs. Smart Compromise Comparison */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
        {/* Left: Benchmark Best Match */}
        <div className="flex flex-col justify-between rounded-[14px] border border-border-subtle bg-surface p-3.5 sm:p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-spruce-50 px-2.5 py-0.5 text-[11px] font-semibold text-spruce-700">
                {benchmarkLabel}
              </span>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {baseMatch.fulfilledCount} af {baseMatch.totalCount}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onInspectMatch(baseMatch)}
                  className="text-left group cursor-pointer"
                >
                  <p className="text-sm font-semibold text-ink group-hover:text-spruce-700 transition-colors truncate">
                    {baseMatch.car.brand} {baseMatch.car.model}
                  </p>
                  <p className="text-xs text-ink-secondary truncate">
                    {baseMatch.car.trim} ({baseMatch.car.year})
                  </p>
                </button>
                <p className="mt-1.5 text-lg font-semibold tracking-tight text-ink tabular-nums">
                  ca. {formatDkk(baseMatch.effectivePriceDkk)}
                </p>
                {baseMatch.addedOptions.length > 0 && (
                  <p className="text-[11px] text-option-ink tabular-nums">
                    Inkl. +
                    {formatDkk(
                      baseMatch.addedOptions.reduce((s, o) => s + o.priceDkk, 0),
                    )}{' '}
                    tilvalg
                  </p>
                )}
              </div>

              <MatchScoreRing
                fulfilled={baseMatch.fulfilledCount}
                total={baseMatch.totalCount}
                nearMiss={baseMatch.nearMissCount}
                size="md"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border-subtle/70 pt-2.5">
            <CarSilhouette
              {...extractCarVisualProps(baseMatch.car)}
              size="sm"
            />
            <button
              type="button"
              onClick={() => onSelectCar(baseMatch.car.id)}
              className="text-xs font-medium text-ink-secondary hover:text-spruce-700 transition-colors cursor-pointer"
            >
              Find i listen →
            </button>
          </div>
        </div>

        {/* Center Savings Bridge */}
        <div className="flex items-center justify-center py-0.5 lg:flex-col lg:px-1">
          <div className="flex items-center gap-2 rounded-full border border-amber-border bg-surface px-3.5 py-2 shadow-xs lg:flex-col lg:rounded-[14px] lg:px-3 lg:py-3">
            <ArrowRight
              className="h-4 w-4 text-amber-ink shrink-0 lg:mb-0.5"
              strokeWidth={2}
            />
            <div className="text-center tabular-nums">
              <p className="text-xs font-semibold text-amber-ink">
                Spar {formatDkk(savingsDkk)}
              </p>
              <p className="text-[11px] font-semibold text-met-ink">
                {formatSavingsPct(savingsPct)}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Smart Compromise Winner */}
        <div className="flex flex-col justify-between rounded-[14px] border-2 border-amber-border bg-surface p-3.5 sm:p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-bg px-2.5 py-0.5 text-[11px] font-semibold text-amber-ink">
                <Sparkles className="h-3 w-3" strokeWidth={2} />
                <span>Smart kompromis</span>
              </span>
              <span className="text-xs font-semibold text-amber-ink tabular-nums">
                {alternativeMatch.fulfilledCount} af {alternativeMatch.totalCount}{' '}
                kriterier
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onInspectMatch(alternativeMatch)}
                  className="text-left group cursor-pointer"
                >
                  <p className="text-sm font-semibold text-ink group-hover:text-spruce-700 transition-colors truncate">
                    {alternativeMatch.car.brand} {alternativeMatch.car.model}
                  </p>
                  <p className="text-xs text-ink-secondary truncate">
                    {alternativeMatch.car.trim} ({alternativeMatch.car.year})
                    {isSameCarOptionDrop ? ' · uden tilvalg' : ''}
                  </p>
                </button>
                <p className="mt-1.5 text-lg font-semibold tracking-tight text-spruce-700 tabular-nums">
                  ca. {formatDkk(alternativeMatch.effectivePriceDkk)}
                </p>
                <p className="text-[11px] font-medium text-met-ink tabular-nums">
                  Du beholder {alternativeMatch.fulfilledCount} af{' '}
                  {alternativeMatch.totalCount} kriterier
                </p>
              </div>

              <MatchScoreRing
                fulfilled={alternativeMatch.fulfilledCount}
                total={alternativeMatch.totalCount}
                nearMiss={alternativeMatch.nearMissCount}
                size="md"
                variant="compromise"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border-subtle/70 pt-2.5">
            <CarSilhouette
              {...extractCarVisualProps(alternativeMatch.car)}
              size="sm"
            />
            <button
              type="button"
              onClick={() => onInspectMatch(alternativeMatch)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-spruce-700 hover:text-spruce-600 transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Se bilen</span>
            </button>
          </div>
        </div>
      </div>

      {/* Explicit What You Give Up + Action Bar */}
      <div className="mt-3.5 flex flex-col gap-3 rounded-[12px] border border-amber-border/80 bg-surface/90 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-ink-secondary">
              Du undværer:
            </span>
            {droppedDetails.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 rounded-full bg-missed-bg px-2.5 py-0.5 text-xs font-semibold text-missed-ink"
              >
                <MinusCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{item.label}</span>
              </span>
            ))}
            {droppedDetails.some((d) => d.status === 'near_miss' && d.detailDa) && (
              <span className="inline-flex items-center rounded-full bg-amber-bg px-2.5 py-0.5 text-[11.5px] font-medium text-amber-ink">
                {
                  droppedDetails.find((d) => d.status === 'near_miss')
                    ?.detailDa
                }
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {active.explanationDa}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onInspectMatch(alternativeMatch)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-spruce-700 px-3.5 text-xs font-semibold text-white hover:bg-spruce-600 transition-colors cursor-pointer"
          >
            <span>Se denne bil</span>
          </button>

          {!isSameCarOptionDrop && (
            <button
              type="button"
              onClick={() =>
                onComparePair(baseMatch.car.id, alternativeMatch.car.id)
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-[9px] border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5 text-spruce-700" strokeWidth={1.85} />
              <span>Sammenlign de to</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onDropCriteria(criteriaDropped)}
            className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-amber-border bg-amber-bg px-3 text-xs font-medium text-amber-ink hover:bg-amber-border/40 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} />
            <span>
              Fjern{' '}
              {criteriaDropped.length === 1
                ? `"${getShortCriterionLabel(criteriaDropped[0]!)}"`
                : 'disse ønsker'}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Interactive Pareto Value Chart */}
      {matches.length >= 2 && (
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() => setShowChart((prev) => !prev)}
              aria-expanded={showChart}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-ink hover:text-ink transition-colors cursor-pointer"
            >
              {showChart ? (
                <ChevronUp className="h-4 w-4" strokeWidth={2} />
              ) : (
                <ChevronDown className="h-4 w-4" strokeWidth={2} />
              )}
              <span>
                {showChart
                  ? 'Skjul interaktiv Pris vs. Kriterier-graf'
                  : 'Vis interaktiv Pris vs. Kriterier-graf'}
              </span>
            </button>
            <span className="hidden sm:inline text-[11px] text-ink-muted">
              Klik på et punkt i grafen for at hoppe direkte til bilen
            </span>
          </div>

          {showChart && (
            <ParetoValueChart
              matches={matches}
              compromises={topSuggestions}
              selectedCarId={selectedCarId}
              onSelectCar={onSelectCar}
              compromiseMinSavingsPct={compromiseMinSavingsPct}
              className="border-amber-border/60 shadow-none"
            />
          )}
        </div>
      )}
    </section>
  );
}
