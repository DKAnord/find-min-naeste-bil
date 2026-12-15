import { useMemo, useState, type CSSProperties } from 'react';
import {
  ChevronDown,
  Lock,
  LockOpen,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import { normalizeDanishText } from '../../engine/searchSynonyms';
import type {
  CriterionDefinition,
  CriterionId,
  CriterionValue,
  SelectedCriterion,
} from '../../types/criteria';
import { CriterionIcon } from '../visuals/CriterionIcon';
import { formatCriterionValueDa, formatQuickPickDa } from './searchHelpers';

export interface ActiveCriteriaListProps {
  criteria: SelectedCriterion[];
  lastAddedId?: CriterionId | null;
  onUpdateValue: (criterionId: CriterionId, value: CriterionValue) => void;
  onToggleMustHave: (criterionId: CriterionId) => void;
  onRemove: (criterionId: CriterionId) => void;
  onResetAll: () => void;
  /** Hide the inline "Nulstil alle" button (e.g. inside MobileCriteriaDrawer which has one in its sheet header) */
  hideResetButton?: boolean;
  className?: string;
}

function clampAndStep(def: CriterionDefinition, next: number): number {
  const cfg = def.numberConfig;
  if (!cfg) return next;
  const clamped = Math.min(cfg.max, Math.max(cfg.min, next));
  const decimals = cfg.step < 1 ? 1 : 0;
  return Number(clamped.toFixed(decimals));
}

interface ActiveCriterionRowProps {
  item: SelectedCriterion;
  def: CriterionDefinition;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdateValue: (value: CriterionValue) => void;
  onToggleMustHave: () => void;
  onRemove: () => void;
}

function ActiveCriterionRow({
  item,
  def,
  isExpanded,
  onToggleExpand,
  onUpdateValue,
  onToggleMustHave,
  onRemove,
}: ActiveCriterionRowProps) {
  const [brandQuery, setBrandQuery] = useState('');

  const isNumeric = (def.type === 'minNumber' || def.type === 'maxNumber') && !!def.numberConfig;
  const isEnum = def.type === 'enumMulti' && !!def.enumOptions;
  const isLargeEnum = isEnum && (def.enumOptions?.length ?? 0) > 8;
  const isBoolean = def.type === 'boolean';

  const numericVal = typeof item.value === 'number' ? item.value : Number(def.defaultValue);
  const cfg = def.numberConfig;
  const rangeProgress =
    cfg && cfg.max > cfg.min
      ? Math.min(100, Math.max(0, ((numericVal - cfg.min) / (cfg.max - cfg.min)) * 100))
      : 50;

  const selectedEnumValues = Array.isArray(item.value) ? item.value : [];

  const filteredEnumOptions = useMemo(() => {
    if (!def.enumOptions) return [];
    if (!isLargeEnum || !brandQuery.trim()) return def.enumOptions;
    const norm = normalizeDanishText(brandQuery);
    return def.enumOptions.filter((opt) => normalizeDanishText(opt.labelDa).includes(norm));
  }, [def.enumOptions, isLargeEnum, brandQuery]);

  const handleEnumToggle = (optionValue: string) => {
    const exists = selectedEnumValues.includes(optionValue);
    if (exists) {
      // For `brand`, empty array [] means "Alle mærker"; for fuelType/bodyType/drivetrain keep >= 1
      if (def.id !== 'brand' && selectedEnumValues.length <= 1) return;
      onUpdateValue(selectedEnumValues.filter((v) => v !== optionValue));
    } else {
      onUpdateValue([...selectedEnumValues, optionValue]);
    }
  };

  return (
    <div
      className={`rounded-[13px] border transition-colors ${
        item.mustHave
          ? 'border-[#0F766E]/45 bg-[#ECFDF5]/65'
          : 'border-slate-200 bg-white'
      }`}
    >
      {/* Main header row — 2-line left stack for numeric/large-enum so ZERO labels truncate */}
      <div className="flex items-start gap-2 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          {isNumeric || isLargeEnum ? (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-expanded={isExpanded}
              className="group flex w-full items-start gap-2 text-left"
            >
              <CriterionIcon
                criterionId={item.criterionId}
                size={14}
                withBadge
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold leading-snug text-ink">
                  {def.shortLabelDa}
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="tabular-nums inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] group-hover:bg-[#CCFBF1]/70">
                    {formatCriterionValueDa(def, item.value)}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#54645D] transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-[#0F766E]' : ''
                    }`}
                    strokeWidth={2.2}
                  />
                </div>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2 pt-0.5">
              <CriterionIcon
                criterionId={item.criterionId}
                size={14}
                withBadge
                className="shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold leading-snug text-ink">
                  {def.shortLabelDa}
                </div>
                {isBoolean && def.id === 'sunroofOpenable' && (
                  <span className="block text-[11px] text-[#54645D]">
                    Kun åbent soltag — ikke fast glastag
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 1-click Must-Have Lock toggle (touch-friendly on mobile) */}
        <button
          type="button"
          onClick={onToggleMustHave}
          aria-pressed={item.mustHave}
          title={
            item.mustHave
              ? 'Skal have: Biler uden dette krav frasorteres helt. Klik for at gøre til ønske.'
              : 'Ønske: Bruges til match-score og smarte kompromisser. Klik for at låse som Skal have.'
          }
          className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors lg:min-h-[30px] ${
            item.mustHave
              ? 'bg-[#0B0F14] text-white hover:bg-[#1E293B]'
              : 'border border-slate-200 bg-slate-100 text-slate-700 hover:border-slate-300 hover:text-ink'
          }`}
        >
          {item.mustHave ? (
            <>
              <Lock className="h-3 w-3 text-[#10B981]" strokeWidth={2.25} />
              <span>Skal have</span>
            </>
          ) : (
            <>
              <LockOpen className="h-3 w-3 text-[#54645D]" strokeWidth={2} />
              <span>Ønske</span>
            </>
          )}
        </button>

        {/* Remove button (36px mobile / 30px desktop) */}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Fjern ${def.labelDa}`}
          title={`Fjern ${def.labelDa}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#54645D] transition-colors hover:bg-missed-bg hover:text-missed-ink lg:h-[30px] lg:w-[30px]"
        >
          <X className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={2.2} />
        </button>
      </div>

      {/* Inline multi-select pills for small enumMulti (fuelType, bodyType, drivetrain) */}
      {isEnum && !isLargeEnum && def.enumOptions && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-200/75 px-3 py-2.5">
          {def.enumOptions.map((opt) => {
            const active = selectedEnumValues.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleEnumToggle(opt.value)}
                className={`min-h-[30px] rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#0F766E] text-white shadow-2xs'
                    : 'border border-slate-200 bg-slate-100/80 text-slate-700 hover:border-slate-300 hover:text-ink'
                }`}
              >
                {opt.labelDa}
              </button>
            );
          })}
        </div>
      )}

      {/* Searchable, scrollable multi-select brand picker (24+ brands) */}
      {isLargeEnum && def.enumOptions && (
        <div className="showroom-accordion" data-open={isExpanded ? 'true' : 'false'}>
          <div className="showroom-accordion-inner">
            <div className="border-t border-slate-200/75 px-3 pb-3 pt-2.5">
              <div className="mb-2 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#54645D]"
                    strokeWidth={2}
                  />
                  <input
                    type="text"
                    value={brandQuery}
                    onChange={(e) => setBrandQuery(e.target.value)}
                    placeholder="Filtrer mærker…"
                    aria-label="Filtrer bilmærker"
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-ink placeholder:text-[#54645D] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
                {selectedEnumValues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateValue([])}
                    className="min-h-[32px] shrink-0 rounded-lg px-2 text-xs font-medium text-[#54645D] hover:bg-slate-100 hover:text-ink"
                  >
                    Ryd ({selectedEnumValues.length})
                  </button>
                )}
              </div>

              <div className="max-h-36 overflow-y-auto pr-1 showroom-scrollbar">
                <div className="flex flex-wrap gap-1.5">
                  {filteredEnumOptions.map((opt) => {
                    const active = selectedEnumValues.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleEnumToggle(opt.value)}
                        className={`min-h-[30px] rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#0F766E] text-white shadow-2xs'
                            : 'border border-slate-200 bg-slate-100/80 text-slate-700 hover:border-slate-300 hover:text-ink'
                        }`}
                      >
                        {opt.labelDa}
                      </button>
                    );
                  })}
                  {filteredEnumOptions.length === 0 && (
                    <span className="py-1 text-xs text-[#54645D]">
                      Ingen mærker matcher &ldquo;{brandQuery}&rdquo;
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expandable slider + stepper + quick picks for numeric criteria */}
      {isNumeric && cfg && (
        <div className="showroom-accordion" data-open={isExpanded ? 'true' : 'false'}>
          <div className="showroom-accordion-inner">
            <div className="border-t border-slate-200/75 px-3 pb-3 pt-2.5">
              {/* Stepper + range slider row */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateValue(clampAndStep(def, numericVal - cfg.step))}
                  disabled={numericVal <= cfg.min}
                  aria-label={`Mindsk ${def.shortLabelDa}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:border-slate-300 hover:text-ink disabled:opacity-40 lg:h-7 lg:w-7"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>

                <input
                  type="range"
                  aria-label={def.labelDa}
                  min={cfg.min}
                  max={cfg.max}
                  step={cfg.step}
                  value={numericVal}
                  onChange={(e) => onUpdateValue(Number(e.target.value))}
                  style={{ '--range-progress': `${rangeProgress}%` } as CSSProperties}
                  className="showroom-range"
                />

                <button
                  type="button"
                  onClick={() => onUpdateValue(clampAndStep(def, numericVal + cfg.step))}
                  disabled={numericVal >= cfg.max}
                  aria-label={`Forøg ${def.shortLabelDa}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:border-slate-300 hover:text-ink disabled:opacity-40 lg:h-7 lg:w-7"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              </div>

              {/* Quick picks */}
              {cfg.quickPicks && cfg.quickPicks.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {cfg.quickPicks.map((pick) => {
                    const isCurrent = Math.abs(numericVal - pick) < 0.001;
                    return (
                      <button
                        key={pick}
                        type="button"
                        onClick={() => onUpdateValue(pick)}
                        className={`tabular-nums min-h-[28px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          isCurrent
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-ink'
                        }`}
                      >
                        {formatQuickPickDa(def, pick)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ActiveCriteriaList({
  criteria,
  lastAddedId = null,
  onUpdateValue,
  onToggleMustHave,
  onRemove,
  onResetAll,
  hideResetButton = false,
  className = '',
}: ActiveCriteriaListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const mustHaveCount = criteria.filter((c) => c.mustHave).length;

  const toggleExpand = (id: CriterionId, currentlyExpanded: boolean) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !currentlyExpanded }));
  };

  return (
    <section aria-label="Dine valgte krav" className={className}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-bold tracking-[-0.01em] text-ink">
            Dine valgte krav
          </h2>
          {criteria.length > 0 && (
            <span className="tabular-nums rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
              {criteria.length}
              {mustHaveCount > 0 ? ` · ${mustHaveCount} skal have` : ''}
            </span>
          )}
        </div>

        {criteria.length > 0 && !hideResetButton && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#54645D] transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Nulstil alle</span>
          </button>
        )}
      </div>

      {criteria.length === 0 ? (
        <div className="rounded-[13px] border border-dashed border-slate-300 bg-slate-50/80 px-3.5 py-3.5 text-center">
          <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F766E]">
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.9} />
          </div>
          <p className="text-xs font-semibold text-ink">Ingen ønsker valgt endnu</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#54645D]">
            Alle valg starter som ønsker — intet gemmes væk. Pluk frit herunder.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {criteria.map((item) => {
            const def = CRITERIA_BY_ID[item.criterionId];
            if (!def) return null;

            const isExpanded =
              expandedIds[item.criterionId] ?? item.criterionId === lastAddedId;

            return (
              <ActiveCriterionRow
                key={item.criterionId}
                item={item}
                def={def}
                isExpanded={isExpanded}
                onToggleExpand={() => toggleExpand(item.criterionId, isExpanded)}
                onUpdateValue={(val) => onUpdateValue(item.criterionId, val)}
                onToggleMustHave={() => onToggleMustHave(item.criterionId)}
                onRemove={() => onRemove(item.criterionId)}
              />
            );
          })}

          <p className="pt-0.5 text-xs leading-relaxed text-[#54645D]">
            Valg starter som <strong className="font-semibold text-ink">Ønsker</strong>. Klik på låsen for{' '}
            <strong className="font-semibold text-ink">Skal have</strong> hvis biler uden kravet skal filtreres fra.
          </p>
        </div>
      )}
    </section>
  );
}
