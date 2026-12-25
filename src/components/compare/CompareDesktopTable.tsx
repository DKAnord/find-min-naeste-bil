import { ArrowRight, ExternalLink, Lock, X } from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import { getOptionPricingBreakdown } from '../../engine';
import type {
  MarketMode,
  MatchResult,
  SelectedCriterion,
} from '../../types/criteria';
import { buildBilbasenUrl, formatDkk } from '../../utils/deepLinks';
import {
  CarSilhouette,
  CriterionIcon,
  extractCarVisualProps,
} from '../visuals';
import { SPEC_ROWS, StatusCell, getWinningIndices } from './CompareModalParts';

export function CompareDesktopTable({
  items,
  selectedCriteria,
  marketMode,
  onClose,
  onRemove,
  onSelectCar,
}: {
  items: MatchResult[];
  selectedCriteria: SelectedCriterion[];
  marketMode: MarketMode;
  onClose: () => void;
  onRemove: (carId: string) => void;
  onSelectCar: (match: MatchResult) => void;
}) {
  return (
    <div className="hidden sm:flex flex-1 flex-col overflow-hidden">
      {items.length >= 3 && (
        <div className="lg:hidden flex items-center justify-end gap-1.5 border-b border-slate-100 bg-[#F8FAFC] px-4 py-1.5 text-xs font-semibold text-slate-600">
          <span>Scroll sidelæns for alle {items.length} biler</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#0F766E]" strokeWidth={2} />
        </div>
      )}

      <div className="flex-1 overflow-auto px-4 py-4 sm:px-6 sm:py-5">
        <div className="min-w-[680px]">
          <table className="w-full border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-20 w-40 lg:w-48 border-b border-r border-slate-200 bg-white pb-4 pr-3 align-bottom text-xs font-bold uppercase tracking-wider text-slate-600">
                  Model & match
                </th>
                {items.map((match) => {
                  const pricing = getOptionPricingBreakdown(match);
                  return (
                    <th
                      key={match.car.id}
                      className="sticky top-0 z-10 min-w-[205px] border-b border-slate-200 bg-white pb-4 px-2.5 align-top"
                    >
                      <div className="rounded-[13px] border border-slate-200 bg-[#F8FAFC] p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11.5px] font-medium text-slate-500">
                              {match.car.brand} · {match.car.year}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectCar(match);
                              }}
                              className="text-left text-[15px] font-bold tracking-tight text-[#0F172A] hover:text-[#0F766E] transition-colors cursor-pointer"
                            >
                              {match.car.model}
                            </button>
                            <p className="text-xs text-slate-600 truncate">
                              {match.car.trim}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(match.car.id)}
                            aria-label={`Fjern ${match.car.brand} ${match.car.model}`}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 hover:text-[#0F172A] transition-colors cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </div>

                        <div className="my-2 flex justify-center rounded-[10px] bg-white border border-slate-200/70 py-1.5">
                          <CarSilhouette
                            {...extractCarVisualProps(match.car)}
                            size="sm"
                          />
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-base font-bold tracking-tight text-[#0F172A] tabular-nums">
                            {formatDkk(match.effectivePriceDkk)}
                          </span>
                          {match.totalCount > 0 && (
                            <span className="inline-flex items-center rounded-full bg-[#0B0F14] px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                              {match.fulfilledCount} af {match.totalCount}
                            </span>
                          )}
                        </div>

                        {pricing.hasRequiredOptions && (
                          <div className="mt-1.5 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-1.5 text-[11.5px] text-[#0369A1] tabular-nums">
                            <p className="font-bold">
                              Kræver tilvalg (+
                              {formatDkk(pricing.addedOptionsTotalDkk)})
                            </p>
                            <p className="text-slate-600 truncate">
                              Basis {formatDkk(match.basePriceDkk)} +{' '}
                              {pricing.addedOptions
                                .map((o) => o.labelDa)
                                .join(', ')}
                            </p>
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectCar(match);
                            }}
                            className="flex-1 min-h-[34px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            Detaljer
                          </button>
                          <a
                            href={buildBilbasenUrl(match.car, marketMode)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0B0F14] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1E293B] transition-colors"
                          >
                            <span>Bilbasen</span>
                            <ExternalLink
                              className="h-3 w-3 text-[#34D399]"
                              strokeWidth={2}
                            />
                          </a>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {selectedCriteria.length > 0 && (
                <>
                  <tr>
                    <td
                      colSpan={items.length + 1}
                      className="bg-[#F3F5F8] px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-700"
                    >
                      Dine valgte kriterier ({selectedCriteria.length})
                    </td>
                  </tr>
                  {selectedCriteria.map((criterion) => {
                    const def = CRITERIA_BY_ID[criterion.criterionId];
                    return (
                      <tr
                        key={criterion.criterionId}
                        className="hover:bg-[#F8FAFC]"
                      >
                        <td className="sticky left-0 z-10 border-r border-slate-200/80 bg-white py-3 pr-3 align-top">
                          <div className="flex items-center gap-2">
                            <CriterionIcon
                              criterionId={criterion.criterionId}
                              size={14}
                              withBadge
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-[#0F172A]">
                                {def?.labelDa ?? criterion.criterionId}
                              </span>
                              {criterion.mustHave && (
                                <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-[#0B0F14] px-1.5 py-0.5 text-[10.5px] font-semibold text-white">
                                  <Lock className="h-2.5 w-2.5" strokeWidth={2.2} />
                                  Krav
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        {items.map((match) => {
                          const res = match.criterionResults.find(
                            (r) => r.criterionId === criterion.criterionId,
                          );
                          return (
                            <td
                              key={match.car.id}
                              className="px-3 py-3 align-top"
                            >
                              {res ? (
                                <StatusCell
                                  status={res.status}
                                  detailDa={res.detailDa}
                                />
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </>
              )}

              <tr>
                <td
                  colSpan={items.length + 1}
                  className="bg-[#F3F5F8] px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Specifikationer & økonomi
                </td>
              </tr>
              {SPEC_ROWS.map((row) => {
                const winners = getWinningIndices(
                  items,
                  row.getNumeric,
                  row.better,
                );
                return (
                  <tr key={row.label} className="hover:bg-[#F8FAFC]">
                    <td className="sticky left-0 z-10 border-r border-slate-200/80 bg-white py-3 pr-3 text-xs font-semibold text-slate-700">
                      {row.label}
                    </td>
                    {items.map((match, idx) => {
                      const isWinner = winners.has(idx);
                      return (
                        <td
                          key={match.car.id}
                          className="px-3 py-3 tabular-nums text-xs"
                        >
                          <span
                            className={
                              isWinner
                                ? 'inline-flex items-center rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 font-bold text-[#065F46]'
                                : 'text-[#0F172A] font-medium'
                            }
                          >
                            {row.getValue(match)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
