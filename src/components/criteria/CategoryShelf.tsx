import { useMemo, useState, type ComponentType } from 'react';
import {
  Check,
  ChevronDown,
  Package,
  Plus,
  ShieldCheck,
  Sun,
  Wallet,
  Zap,
} from 'lucide-react';
import { CRITERIA_CATALOG, CRITERIA_CATEGORIES } from '../../data/criteria';
import type {
  CriterionCategory,
  CriterionDefinition,
  CriterionId,
  SelectedCriterion,
} from '../../types/criteria';
import { formatCriterionValueDa } from './searchHelpers';

export interface CategoryShelfProps {
  selectedCriteria: SelectedCriterion[];
  onToggleCriterion: (criterionId: CriterionId) => void;
  className?: string;
}

const CATEGORY_ICONS: Record<
  CriterionCategory,
  ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  drivmiddel: Zap,
  plads: Package,
  komfort: Sun,
  koersel: ShieldCheck,
  oekonomi: Wallet,
};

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
        <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink">
          Alle kriterier
        </h2>
        <span className="tabular-nums text-[11px] text-ink-muted">
          {CRITERIA_CATALOG.length} valgmuligheder
        </span>
      </div>

      <div className="divide-y divide-border-subtle overflow-hidden rounded-[var(--radius-card)] border border-border-subtle bg-surface">
        {CRITERIA_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.id];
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
                className="flex w-full items-center justify-between gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-surface-subtle/60"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      activeInCategory > 0
                        ? 'border-spruce-200 bg-spruce-50 text-spruce-700'
                        : 'border-border-subtle bg-surface-subtle text-ink-secondary'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold text-ink">
                        {category.labelDa}
                      </span>
                      {activeInCategory > 0 && (
                        <span className="tabular-nums rounded-full bg-spruce-700 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                          {activeInCategory}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-ink-muted">
                      {category.descriptionDa}
                    </p>
                  </div>
                </div>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-spruce-700' : ''
                  }`}
                  strokeWidth={1.85}
                />
              </button>

              <div className="showroom-accordion" data-open={isOpen ? 'true' : 'false'}>
                <div className="showroom-accordion-inner">
                  <div className="border-t border-border-subtle/60 bg-canvas/55 px-3 pb-3 pt-2.5">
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
                            className={`group inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-left text-xs font-medium transition-all ${
                              isSelected
                                ? 'border-spruce-700 bg-spruce-700 text-white shadow-2xs hover:bg-spruce-600'
                                : 'border-border-subtle bg-surface text-ink-secondary hover:border-spruce-600/50 hover:bg-spruce-50/60 hover:text-ink'
                            }`}
                          >
                            {isSelected ? (
                              <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                            ) : (
                              <Plus
                                className="h-3 w-3 shrink-0 text-ink-muted group-hover:text-spruce-700"
                                strokeWidth={2.25}
                              />
                            )}
                            <span className="truncate">{def.shortLabelDa}</span>
                            {hintText && def.type !== 'boolean' && (
                              <span
                                className={`tabular-nums shrink-0 text-[10px] ${
                                  isSelected ? 'text-spruce-100' : 'text-ink-muted'
                                }`}
                              >
                                {hintText}
                              </span>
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
                        className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-spruce-700 transition-colors hover:text-spruce-600"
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
