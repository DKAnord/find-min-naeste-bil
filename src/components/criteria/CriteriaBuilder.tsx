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
  /** Hide inline reset button when parent chrome already provides one (e.g. MobileCriteriaDrawer) */
  hideResetButton?: boolean;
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
  hideResetButton = false,
  showCompromises = true,
  onToggleCompromises,
  className = '',
}: CriteriaBuilderProps) {
  const [lastAddedId, setLastAddedId] = useState<CriterionId | null>(null);

  const handleAddOrUpdate = (criterionId: CriterionId, suggestedValue?: CriterionValue) => {
    const existingIndex = searchState.criteria.findIndex((c) => c.criterionId === criterionId);
    if (existingIndex >= 0) {
      if (suggestedValue === undefined) {
        setLastAddedId(criterionId);
        return;
      }

      const existing = searchState.criteria[existingIndex];
      let mergedValue: CriterionValue = cloneCriterionValue(suggestedValue);

      // For multi-select enums (e.g. searching "skoda" then "vw"), append cleanly without losing prior selection
      if (
        existing &&
        Array.isArray(existing.value) &&
        Array.isArray(suggestedValue)
      ) {
        mergedValue = Array.from(new Set([...existing.value, ...suggestedValue]));
      }

      const nextCriteria = searchState.criteria.map((item, idx) =>
        idx === existingIndex ? { ...item, value: mergedValue } : item,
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
    <div className={`space-y-4 ${className}`}>
      {/* Smart Danish synonym search bar (powered by engine searchSynonyms) */}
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

      {/* Active criteria with CriterionIcon, inline value editors & Skal have / Ønske lock */}
      <ActiveCriteriaList
        criteria={searchState.criteria}
        lastAddedId={lastAddedId}
        onUpdateValue={handleUpdateValue}
        onToggleMustHave={handleToggleMustHave}
        onRemove={handleRemove}
        onResetAll={handleResetAll}
        hideResetButton={hideResetButton}
      />

      {/* Categorized 53-criteria shelf with CriterionIcon on every single item */}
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
