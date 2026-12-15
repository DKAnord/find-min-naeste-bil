import { useState, type CSSProperties } from 'react';
import {
  ChevronDown,
  Lock,
  LockOpen,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import type {
  CriterionDefinition,
  CriterionId,
  CriterionValue,
  SelectedCriterion,
} from '../../types/criteria';
import { formatCriterionValueDa, formatQuickPickDa } from './searchHelpers';

export interface ActiveCriteriaListProps {
  criteria: SelectedCriterion[];
  lastAddedId?: CriterionId | null;
  onUpdateValue: (criterionId: CriterionId, value: CriterionValue) => void;
  onToggleMustHave: (criterionId: CriterionId) => void;
  onRemove: (criterionId: CriterionId) => void;
  onResetAll: () => void;
  className?: string;
}

function clampAndStep(def: CriterionDefinition, next: number): number {
  const cfg = def.numberConfig;
  if (!cfg) return next;
  const clamped = Math.min(cfg.max, Math.max(cfg.min, next));
  // Avoid floating point noise like 7.400000000000001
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
  const isNumeric = (def.type === 'minNumber' || def.type === 'maxNumber') && !!def.numberConfig;
  const isEnum = def.type === 'enumMulti' && !!def.enumOptions;
  const isBoolean = def.type === 'boolean';

  const numericVal = typeof item.value === 'number' ? item.value : Number(def.defaultValue);
  const cfg = def.numberConfig;
  const rangeProgress =
    cfg && cfg.max > cfg.min
      ? Math.min(100, Math.max(0, ((numericVal - cfg.min) / (cfg.max - cfg.min)) * 100))
      : 50;

  const selectedEnumValues = Array.isArray(item.value) ? item.value : [];

  const handleEnumToggle = (optionValue: string) => {
    const exists = selectedEnumValues.includes(optionValue);
    if (exists) {
      // Keep at least one option active so the criterion remains meaningful
      if (selectedEnumValues.length <= 1) return;
      onUpdateValue(selectedEnumValues.filter((v) => v !== optionValue));
    } else {
      onUpdateValue([...selectedEnumValues, optionValue]);
    }
  };

  return (
    <div
      className={`rounded-[12px] border transition-colors ${
        item.mustHave
          ? 'border-spruce-700/35 bg-spruce-50/55'
          : 'border-border-subtle bg-surface'
      }`}
    >
      {/* Main header row */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        {/* Label & value trigger */}
        <div className="min-w-0 flex-1">
          {isNumeric ? (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-expanded={isExpanded}
              className="group flex w-full items-center gap-1.5 text-left"
            >
              <span className="truncate text-[13px] font-medium text-ink">
                {def.shortLabelDa}
              </span>
              <span className="tabular-nums shrink-0 rounded-md bg-surface-subtle px-1.5 py-0.5 text-[11px] font-semibold text-spruce-800 group-hover:bg-spruce-100/70">
                {formatCriterionValueDa(def, item.value)}
              </span>
              <ChevronDown
                className={`ml-auto h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-200 ${
                  isExpanded ? 'rotate-180 text-spruce-700' : ''
                }`}
                strokeWidth={2}
              />
            </button>
          ) : (
            <div className="flex flex-col">
              <span className="truncate text-[13px] font-medium text-ink">
                {def.shortLabelDa}
              </span>
              {isBoolean && def.id === 'sunroofOpenable' && (
                <span className="text-[11px] text-ink-muted">
                  Kun åbent soltag — ikke fast glastag
                </span>
              )}
            </div>
          )}
        </div>

        {/* 1-click Must-Have Lock toggle */}
        <button
          type="button"
          onClick={onToggleMustHave}
          aria-pressed={item.mustHave}
          title={
            item.mustHave
              ? 'Skal have: Biler uden dette krav frasorteres helt. Klik for at gøre til ønske.'
              : 'Ønske: Bruges til match-score og smarte kompromisser. Klik for at låse som Skal have.'
          }
          className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors ${
            item.mustHave
              ? 'bg-spruce-700 text-white hover:bg-spruce-600'
              : 'border border-border-subtle bg-surface-subtle text-ink-secondary hover:border-border-strong hover:text-ink'
          }`}
        >
          {item.mustHave ? (
            <>
              <Lock className="h-3 w-3" strokeWidth={2} />
              <span>Skal have</span>
            </>
          ) : (
            <>
              <LockOpen className="h-3 w-3" strokeWidth={1.85} />
              <span>Ønske</span>
            </>
          )}
        </button>

        {/* Remove button */}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Fjern ${def.labelDa}`}
          title={`Fjern ${def.labelDa}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-missed-bg hover:text-missed-ink"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>

      {/* Inline multi-select pills for enumMulti */}
      {isEnum && def.enumOptions && (
        <div className="flex flex-wrap gap-1.5 border-t border-border-subtle/70 px-3 py-2">
          {def.enumOptions.map((opt) => {
            const active = selectedEnumValues.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleEnumToggle(opt.value)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-spruce-700 text-white shadow-2xs'
                    : 'border border-border-subtle bg-surface-subtle/70 text-ink-secondary hover:border-border-strong hover:text-ink'
                }`}
              >
                {opt.labelDa}
              </button>
            );
          })}
        </div>
      )}

      {/* Expandable slider + stepper + quick picks for numeric criteria */}
      {isNumeric && cfg && (
        <div className="showroom-accordion" data-open={isExpanded ? 'true' : 'false'}>
          <div className="showroom-accordion-inner">
            <div className="border-t border-border-subtle/70 px-3 pb-3 pt-2.5">
              {/* Stepper + range slider row */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateValue(clampAndStep(def, numericVal - cfg.step))}
                  disabled={numericVal <= cfg.min}
                  aria-label={`Mindsk ${def.shortLabelDa}`}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-subtle text-ink-secondary transition-colors hover:border-border-strong hover:text-ink disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={2} />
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
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-subtle text-ink-secondary transition-colors hover:border-border-strong hover:text-ink disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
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
                        className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                          isCurrent
                            ? 'bg-spruce-700 text-white'
                            : 'bg-surface-subtle text-ink-secondary hover:bg-surface-muted hover:text-ink'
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
  className = '',
}: ActiveCriteriaListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const mustHaveCount = criteria.filter((c) => c.mustHave).length;

  const toggleExpand = (id: CriterionId) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section aria-label="Dine valgte krav" className={className}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">
            Dine valgte krav
          </h2>
          {criteria.length > 0 && (
            <span className="tabular-nums rounded-full bg-spruce-50 px-2 py-0.5 text-[11px] font-semibold text-spruce-700 border border-spruce-200/70">
              {criteria.length}
              {mustHaveCount > 0 ? ` · ${mustHaveCount} skal have` : ''}
            </span>
          )}
        </div>

        {criteria.length > 0 && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={2} />
            <span>Nulstil alle</span>
          </button>
        )}
      </div>

      {criteria.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-border-strong bg-surface-subtle/45 px-3.5 py-4 text-center">
          <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-surface border border-border-subtle text-ink-muted">
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <p className="text-xs font-medium text-ink">Ingen ønsker valgt endnu</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
            Dine valg starter som ønsker, så gode alternativer ikke gemmes væk. Søg ovenfor, vælg en hurtigstart, eller pluk frit herunder.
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
                onToggleExpand={() => toggleExpand(item.criterionId)}
                onUpdateValue={(val) => onUpdateValue(item.criterionId, val)}
                onToggleMustHave={() => onToggleMustHave(item.criterionId)}
                onRemove={() => onRemove(item.criterionId)}
              />
            );
          })}

          <p className="pt-0.5 text-[11px] leading-relaxed text-ink-muted">
            <strong className="font-medium text-ink-secondary">Ønsker</strong> rangerer bilerne uden at skjule billigere alternativer — klik på låsen for{' '}
            <strong className="font-medium text-spruce-700">Skal have</strong>, hvis kravet skal filtrere biler helt fra.
          </p>
        </div>
      )}
    </section>
  );
}
