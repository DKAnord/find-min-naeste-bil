import { useMemo, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { CRITERIA_CATALOG, CRITERIA_CATEGORIES } from '../../data/criteria';
import type {
  CriterionCategory,
  CriterionDefinition,
  CriterionId,
  SelectedCriterion,
} from '../../types/criteria';
import { CategoryIcon, CriterionIcon } from '../visuals/CriterionIcon';
import { formatCriterionValueDa } from './searchHelpers';

export interface CategoryShelfProps {
  selectedCriteria: SelectedCriterion[];
  onToggleCriterion: (criterionId: CriterionId) => void;
  className?: string;
}

export function CategoryShelf({
  selectedCriteria,
  onToggleCriterion,
  className = '',
}: CategoryShelfProps) {
  const [openCategories, setOpenCategories] = useState<Record<CriterionCategory, boolean>>({
    drivmiddel: true,
    plads: false,
    komfort: false,
    koersel: false,
    oekonomi: false,
  });

  const [showAllInCategory, setShowAllInCategory] = useState<
    Partial<Record<CriterionCategory, boolean>>
  >({});

  const selectedMap = useMemo(
    () => new Map<CriterionId, SelectedCriterion>(selectedCriteria.map((c) => [c.criterionId, c])),
    [selectedCriteria],
  );

  const criteriaByCategory = useMemo(() => {
    const grouped: Record<CriterionCategory, CriterionDefinition[]> = {
      drivmiddel: [],
      plads: [],
      komfort: [],
      koersel: [],
      oekonomi: [],
    };
    for (const def of CRITERIA_CATALOG) {
      grouped[def.category].push(def);
    }
    return grouped;
  }, []);

  const toggleCategory = (catId: CriterionCategory) => {
    setOpenCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  return (
    <section aria-label="Kategoriserede bilkriterier" className={className}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[13px] font-bold tracking-[-0.01em] text-ink">
          Alle kriterier
        </h2>
        <span className="tabular-nums text-xs font-medium text-[#54645D]">
          {CRITERIA_CATALOG.length} valgmuligheder
        </span>
      </div>

      <div className="divide-y divide-slate-200/80 overflow-hidden rounded-[14px] border border-slate-200 bg-white">
        {CRITERIA_CATEGORIES.map((category) => {
          const allItems = criteriaByCategory[category.id];
          const popularItems = allItems.filter((item) => item.popular);
          const isOpen = openCategories[category.id];
          const isShowingAll = showAllInCategory[category.id] ?? false;

          const activeInCategory = allItems.filter((item) => selectedMap.has(item.id)).length;

          // Always surface popular criteria + any already-selected criteria before expanding all
          const hasHiddenItems = popularItems.length > 0 && popularItems.length < allItems.length;
          const visibleItems =
            !hasHiddenItems || isShowingAll
              ? allItems
              : allItems.filter((item) => item.popular || selectedMap.has(item.id));
          const hiddenCount = allItems.length - visibleItems.length;

          return (
            <div key={category.id}>
              <button
                type="button"
                onClick={() => toggleCategory(category.id)}
                aria-expanded={isOpen}
                className="flex min-h-[52px] w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CategoryIcon category={category.id} size={15} withBadge />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-bold text-ink">
                        {category.labelDa}
                      </span>
                      {activeInCategory > 0 && (
                        <span className="tabular-nums rounded-full bg-[#0F766E] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                          {activeInCategory}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#54645D]">
                      {category.descriptionDa}
                    </p>
                  </div>
                </div>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#54645D] transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#0F766E]' : ''
                  }`}
                  strokeWidth={2}
                />
              </button>

              <div className="showroom-accordion" data-open={isOpen ? 'true' : 'false'}>
                <div className="showroom-accordion-inner">
                  <div className="border-t border-slate-200/70 bg-[#F8FAFC] px-3 pb-3 pt-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {visibleItems.map((def) => {
                        const selected = selectedMap.get(def.id);
                        const isSelected = Boolean(selected);
                        const hintText = isSelected
                          ? formatCriterionValueDa(def, selected!.value)
                          : def.type === 'minNumber' || def.type === 'maxNumber'
                            ? formatCriterionValueDa(def, def.defaultValue)
                            : null;

                        return (
                          <button
                            key={def.id}
                            type="button"
                            onClick={() => onToggleCriterion(def.id)}
                            aria-pressed={isSelected}
                            title={def.descriptionDa}
                            className={`group inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-full border pl-1.5 pr-2.5 py-1 text-left text-xs font-medium transition-colors duration-150 ${
                              isSelected
                                ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-2xs hover:bg-[#0D9488]'
                                : 'border-slate-200 bg-white text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <CriterionIcon
                              criterionId={def.id}
                              size={14}
                              withBadge={!isSelected}
                              tone={isSelected ? 'current' : 'auto'}
                              className="shrink-0"
                            />
                            <span className="truncate font-semibold">{def.shortLabelDa}</span>
                            {hintText && def.type !== 'boolean' && (
                              <span
                                className={`tabular-nums shrink-0 text-[11px] ${
                                  isSelected ? 'text-[#CCFBF1]' : 'text-[#54645D]'
                                }`}
                              >
                                {hintText}
                              </span>
                            )}
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#6EE7B7]" strokeWidth={2.5} />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {hasHiddenItems && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowAllInCategory((prev) => ({
                            ...prev,
                            [category.id]: !isShowingAll,
                          }))
                        }
                        className="mt-2.5 inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-[#0F766E] transition-colors hover:text-[#0D9488]"
                      >
                        {isShowingAll ? (
                          <span>Vis kun mest populære</span>
                        ) : (
                          <span>
                            Vis alle {allItems.length} i kategorien (+{hiddenCount} flere)
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
