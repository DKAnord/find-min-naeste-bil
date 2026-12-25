import { useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import type {
  CriterionId,
  CriterionValue,
  SelectedCriterion,
} from '../../types/criteria';
import { ActiveCriterionRow } from './ActiveCriterionRow';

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
