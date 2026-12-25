import { useEffect, useRef } from 'react';
import { ExternalLink, Lock, Scale, X } from 'lucide-react';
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
import { CompareDesktopTable } from './CompareDesktopTable';
import { SPEC_ROWS, StatusCell, getWinningIndices } from './CompareModalParts';

export interface CompareModalProps {
  open: boolean;
  items: MatchResult[];
  selectedCriteria: SelectedCriterion[];
  marketMode: MarketMode;
  onClose: () => void;
  onRemove: (carId: string) => void;
  onSelectCar: (match: MatchResult) => void;
}

export function CompareModal({
  open,
  items,
  selectedCriteria,
  marketMode,
  onClose,
  onRemove,
  onSelectCar,
}: CompareModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open || items.length === 0) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B0F14]/55 backdrop-blur-[2px] p-0 sm:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[20px] sm:rounded-[20px] border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Obsidian Showroom Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#0B0F14] via-[#111824] to-[#161E2C] px-4 py-4 text-white sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]">
              <Scale className="h-4.5 w-4.5" strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <h2
                id="compare-modal-title"
                className="text-base font-bold tracking-[-0.015em] text-white"
              >
                Sammenligning side om side ({items.length})
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Grønne felter markerer stærkeste tal pr. række · priser inkl. valgte tilvalg
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Luk sammenligning"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        {/* MOBILE (< 640px) STACKED CARD-BASED COMPARISON — 0 horizontal overflow, 100% readable at 390px */}
        <div className="sm:hidden flex-1 overflow-y-auto px-4 py-4 space-y-5 bg-[#F3F5F8]">
          {/* Compact Car Header Strip */}
          <div className="space-y-2.5">
            {items.map((match) => {
              const pricing = getOptionPricingBreakdown(match);
              return (
                <div
                  key={match.car.id}
                  className="rounded-[14px] border border-slate-200 bg-white p-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 rounded-[10px] bg-[#F8FAFC] border border-slate-200/70 px-1.5 py-1">
                        <CarSilhouette
                          {...extractCarVisualProps(match.car)}
                          size="sm"
                        />
                      </div>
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
                          className="text-left text-sm font-bold text-[#0F172A] leading-snug"
                        >
                          {match.car.model}{' '}
                          <span className="font-medium text-slate-600">
                            {match.car.trim}
                          </span>
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                            ca. {formatDkk(match.effectivePriceDkk)}
                          </span>
                          {match.totalCount > 0 && (
                            <span className="rounded-full bg-[#0B0F14] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                              {match.fulfilledCount}/{match.totalCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(match.car.id)}
                      aria-label={`Fjern ${match.car.brand} ${match.car.model}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>

                  {pricing.hasRequiredOptions && (
                    <p className="mt-2 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-1 text-[11.5px] font-semibold text-[#0369A1] tabular-nums">
                      Kræver tilvalg (+{formatDkk(pricing.addedOptionsTotalDkk)}) ·
                      Basis {formatDkk(match.basePriceDkk)}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectCar(match);
                      }}
                      className="flex-1 min-h-[36px] rounded-[9px] border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0F172A]"
                    >
                      Se detaljer
                    </button>
                    <a
                      href={buildBilbasenUrl(match.car, marketMode)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-[9px] bg-[#0B0F14] px-3 text-xs font-semibold text-white"
                    >
                      <span>Bilbasen</span>
                      <ExternalLink className="h-3 w-3 text-[#34D399]" strokeWidth={2} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Selected Criteria Rows */}
          {selectedCriteria.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
                Dine valgte kriterier ({selectedCriteria.length})
              </h3>
              {selectedCriteria.map((criterion) => {
                const def = CRITERIA_BY_ID[criterion.criterionId];
                return (
                  <div
                    key={criterion.criterionId}
                    className="rounded-[13px] border border-slate-200 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <CriterionIcon
                        criterionId={criterion.criterionId}
                        size={14}
                        withBadge
                      />
                      <span className="text-xs font-bold text-[#0F172A]">
                        {def?.labelDa ?? criterion.criterionId}
                      </span>
                      {criterion.mustHave && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#0B0F14] px-1.5 py-0.5 text-[10.5px] font-semibold text-white">
                          <Lock className="h-2.5 w-2.5" strokeWidth={2.2} />
                          Krav
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5 divide-y divide-slate-100">
                      {items.map((match) => {
                        const res = match.criterionResults.find(
                          (r) => r.criterionId === criterion.criterionId,
                        );
                        return (
                          <div
                            key={match.car.id}
                            className="flex flex-wrap items-center justify-between gap-2 pt-1.5 first:pt-0"
                          >
                            <span className="text-xs font-semibold text-slate-700">
                              {match.car.brand} {match.car.model}
                            </span>
                            {res ? (
                              <StatusCell
                                status={res.status}
                                detailDa={res.detailDa}
                              />
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Mobile Spec Rows */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 px-1">
              Specifikationer & økonomi
            </h3>
            {SPEC_ROWS.map((row) => {
              const winners = getWinningIndices(items, row.getNumeric, row.better);
              return (
                <div
                  key={row.label}
                  className="rounded-[13px] border border-slate-200 bg-white p-3 space-y-1.5"
                >
                  <p className="text-xs font-bold text-slate-600">{row.label}</p>
                  <div className="space-y-1.5 divide-y divide-slate-100">
                    {items.map((match, idx) => {
                      const isWinner = winners.has(idx);
                      return (
                        <div
                          key={match.car.id}
                          className="flex items-baseline justify-between gap-3 pt-1.5 first:pt-0 text-xs tabular-nums"
                        >
                          <span className="font-medium text-slate-700 shrink-0">
                            {match.car.brand} {match.car.model}
                          </span>
                          <span
                            className={
                              isWinner
                                ? 'rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 font-bold text-[#065F46] text-right'
                                : 'text-[#0F172A] font-medium text-right'
                            }
                          >
                            {row.getValue(match)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TABLET & DESKTOP (>= 640px) SIDE-BY-SIDE TABLE WITH STICKY LEFT LABEL COLUMN */}
        <CompareDesktopTable
          items={items}
          selectedCriteria={selectedCriteria}
          marketMode={marketMode}
          onClose={onClose}
          onRemove={onRemove}
          onSelectCar={onSelectCar}
        />
      </div>
    </div>
  );
}
