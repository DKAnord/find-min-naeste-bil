import { useState } from 'react';
import '../../styles/showroom.css';
import { DEFAULT_SEARCH_STATE } from '../../data/criteria';
import type {
  CriterionId,
  CriterionValue,
  PresetDefinition,
  SearchState,
} from '../../types/criteria';
import { ActiveCriteriaList } from './ActiveCriteriaList';
import { CategoryShelf } from './CategoryShelf';
import { CompromiseSettings } from './CompromiseSettings';
import { CriterionSearchBar } from './CriterionSearchBar';
import { PresetBar } from './PresetBar';
import { cloneCriterionValue, createSelectedCriterion } from './searchHelpers';

export interface CriteriaBuilderProps {
  searchState: SearchState;
  onChange: (nextState: SearchState) => void;
  /** Optional custom reset callback; defaults to clearing criteria while preserving sort/market */
  onReset?: () => void;
  /** Optional matched cars count displayed subtly when helpful */
  matchedCount?: number;
  /** Show compact Danish quick-start presets inside the panel (default: true) */
  showPresets?: boolean;
  /** Optional master switch for smart compromise visibility */
  showCompromises?: boolean;
  onToggleCompromises?: (enabled: boolean) => void;
  className?: string;
}

export function CriteriaBuilder({
  searchState,
  onChange,
  onReset,
  showPresets = true,
  showCompromises = true,
  onToggleCompromises,
  className = '',
}: CriteriaBuilderProps) {
  const [lastAddedId, setLastAddedId] = useState<CriterionId | null>(null);

  const handleAddOrUpdate = (criterionId: CriterionId, suggestedValue?: CriterionValue) => {
    const existingIndex = searchState.criteria.findIndex((c) => c.criterionId === criterionId);
    if (existingIndex >= 0) {
      if (suggestedValue === undefined) {
        // Already selected with no new value hint — expand/focus it
        setLastAddedId(criterionId);
        return;
      }
      const nextCriteria = searchState.criteria.map((item, idx) =>
        idx === existingIndex
          ? { ...item, value: cloneCriterionValue(suggestedValue) }
          : item,
      );
      setLastAddedId(criterionId);
      onChange({ ...searchState, criteria: nextCriteria });
      return;
    }

    const created = createSelectedCriterion(criterionId, suggestedValue, false);
    setLastAddedId(criterionId);
    onChange({
      ...searchState,
      criteria: [...searchState.criteria, created],
    });
  };

  const handleToggleCriterion = (criterionId: CriterionId) => {
    const exists = searchState.criteria.some((c) => c.criterionId === criterionId);
    if (exists) {
      onChange({
        ...searchState,
        criteria: searchState.criteria.filter((c) => c.criterionId !== criterionId),
      });
      if (lastAddedId === criterionId) {
        setLastAddedId(null);
      }
    } else {
      const created = createSelectedCriterion(criterionId, undefined, false);
      setLastAddedId(criterionId);
      onChange({
        ...searchState,
        criteria: [...searchState.criteria, created],
      });
    }
  };

  const handleUpdateValue = (criterionId: CriterionId, value: CriterionValue) => {
    onChange({
      ...searchState,
      criteria: searchState.criteria.map((item) =>
        item.criterionId === criterionId
          ? { ...item, value: cloneCriterionValue(value) }
          : item,
      ),
    });
  };

  const handleToggleMustHave = (criterionId: CriterionId) => {
    onChange({
      ...searchState,
      criteria: searchState.criteria.map((item) =>
        item.criterionId === criterionId ? { ...item, mustHave: !item.mustHave } : item,
      ),
    });
  };

  const handleRemove = (criterionId: CriterionId) => {
    onChange({
      ...searchState,
      criteria: searchState.criteria.filter((c) => c.criterionId !== criterionId),
    });
    if (lastAddedId === criterionId) {
      setLastAddedId(null);
    }
  };

  const handleResetAll = () => {
    setLastAddedId(null);
    if (onReset) {
      onReset();
      return;
    }
    onChange({
      ...searchState,
      criteria: [],
      compromiseMinSavingsPct: DEFAULT_SEARCH_STATE.compromiseMinSavingsPct,
      maxCompromiseDrop: DEFAULT_SEARCH_STATE.maxCompromiseDrop,
    });
  };

  const handleApplyPreset = (nextState: SearchState, _preset: PresetDefinition) => {
    setLastAddedId(null);
    onChange(nextState);
  };

  return (
    <div className={`space-y-5 ${className}`}>
      {/* Exploratory search helper banner */}
      <div className="rounded-[12px] border border-spruce-200/75 bg-spruce-50/65 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-[-0.01em] text-spruce-900">
            Afdækkende søgning
          </span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-spruce-700 border border-spruce-200/70">
            Intet gemmes væk
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
          Alle valg starter som <strong className="font-semibold text-ink">Ønsker</strong>, så du også ser billigere alternativer der opfylder næsten alle krav. Lås kun til{' '}
          <strong className="font-semibold text-spruce-800">Skal have</strong>, hvis biler uden kravet skal filtreres helt fra.
        </p>
      </div>

      {/* Smart Danish synonym search bar */}
      <CriterionSearchBar
        selectedCriteria={searchState.criteria}
        onAddOrUpdate={handleAddOrUpdate}
      />

      {/* 4 Danish Quick-Start Presets */}
      {showPresets && (
        <PresetBar
          searchState={searchState}
          onApplyPreset={handleApplyPreset}
          variant="compact"
        />
      )}

      {/* Active criteria with inline value editors & Skal have / Ønske lock toggle */}
      <ActiveCriteriaList
        criteria={searchState.criteria}
        lastAddedId={lastAddedId}
        onUpdateValue={handleUpdateValue}
        onToggleMustHave={handleToggleMustHave}
        onRemove={handleRemove}
        onResetAll={handleResetAll}
      />

      {/* Categorized 51-criteria shelf */}
      <CategoryShelf
        selectedCriteria={searchState.criteria}
        onToggleCriterion={handleToggleCriterion}
      />

      {/* Smart Kompromis-indstilling (Pareto Slider) */}
      <CompromiseSettings
        compromiseMinSavingsPct={searchState.compromiseMinSavingsPct}
        maxCompromiseDrop={searchState.maxCompromiseDrop}
        enabled={showCompromises}
        onToggleEnabled={onToggleCompromises}
        onChange={(patch) =>
          onChange({
            ...searchState,
            ...patch,
          })
        }
      />
    </div>
  );
}
