import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { CRITERIA_CATEGORIES } from '../../data/criteria';
import type {
  CriterionCategory,
  CriterionId,
  CriterionValue,
  SelectedCriterion,
} from '../../types/criteria';
import { CriterionIcon } from '../visuals/CriterionIcon';
import {
  formatCriterionValueDa,
  searchCriteriaCatalog,
  type CriterionSearchMatch,
} from './searchHelpers';

export interface CriterionSearchBarProps {
  selectedCriteria: SelectedCriterion[];
  onAddOrUpdate: (criterionId: CriterionId, suggestedValue?: CriterionValue) => void;
  className?: string;
}

const EXAMPLE_QUERIES = [
  'soltag',
  'hundebur',
  'campingvogn',
  '500 km',
  'skoda',
  '7 sæder',
] as const;

const CATEGORY_LABEL_MAP: Record<CriterionCategory, string> = CRITERIA_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat.labelDa;
    return acc;
  },
  {} as Record<CriterionCategory, string>,
);

export function CriterionSearchBar({
  selectedCriteria,
  onAddOrUpdate,
  className = '',
}: CriterionSearchBarProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const selectedIds = useMemo(
    () => new Set(selectedCriteria.map((c) => c.criterionId)),
    [selectedCriteria],
  );

  const matches = useMemo(() => searchCriteriaCatalog(query), [query]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const handleSelectMatch = (match: CriterionSearchMatch) => {
    onAddOrUpdate(match.definition.id, match.suggestedValue);
    setQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setIsOpen(true);
      return;
    }

    if (event.key === 'Escape') {
      setIsOpen(false);
      setQuery('');
      return;
    }

    if (matches.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % matches.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = matches[highlightedIndex] ?? matches[0];
      if (target) {
        handleSelectMatch(target);
      }
    }
  };

  const showDropdown = isOpen && query.trim().length > 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <label htmlFor={`${listboxId}-input`} className="sr-only">
        Søg efter krav, bilmærke og udstyr på dansk
      </label>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#54645D]"
          strokeWidth={1.9}
        />
        <input
          ref={inputRef}
          id={`${listboxId}-input`}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Søg: soltag, hundebur, 500 km, træk…"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            showDropdown && matches[highlightedIndex]
              ? `${listboxId}-opt-${highlightedIndex}`
              : undefined
          }
          autoComplete="off"
          className="h-11 w-full rounded-[11px] border border-slate-300 bg-white pl-10 pr-10 text-sm text-ink placeholder:text-[#54645D] transition-colors hover:border-slate-400 focus:border-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F766E] focus-visible:ring-2 focus-visible:ring-[#0F766E]/25"
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Ryd søgefelt"
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#54645D] transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Quick Danish synonym suggestions when empty (touch-friendly height >= 30px) */}
      {query.trim().length === 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-[#54645D]">Prøv:</span>
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuery(example);
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              className="min-h-[30px] rounded-full border border-slate-200 bg-slate-100/90 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-200/80 hover:text-ink"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {/* Search results popover with color-coded CriterionIcon on every match */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Matchende kriterier"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-[360px] overflow-y-auto rounded-[14px] border border-slate-300 bg-white p-1.5 shadow-[0_16px_38px_rgba(15,23,42,0.16)] showroom-scrollbar"
        >
          {matches.length === 0 ? (
            <div className="px-3 py-5 text-center">
              <p className="text-sm font-semibold text-ink">
                Ingen kriterier matcher &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#54645D]">
                Prøv hverdagsord som &ldquo;soltag&rdquo;, &ldquo;barnevogn&rdquo;, &ldquo;vinterpakke&rdquo;, &ldquo;skoda&rdquo; eller &ldquo;campingvogn&rdquo;.
              </p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {matches.map((match, idx) => {
                const { definition, matchedSynonym, suggestedValue } = match;
                const isSelected = selectedIds.has(definition.id);
                const isHighlighted = idx === highlightedIndex;
                const valuePreview =
                  suggestedValue !== undefined
                    ? formatCriterionValueDa(definition, suggestedValue)
                    : null;

                return (
                  <li
                    key={definition.id}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isHighlighted}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelectMatch(match)}
                      className={`flex w-full items-start justify-between gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left transition-colors ${
                        isHighlighted ? 'bg-[#ECFDF5]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <CriterionIcon
                          criterionId={definition.id}
                          size={15}
                          withBadge
                          className="mt-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-ink">
                              {definition.labelDa}
                            </span>
                            {matchedSynonym && (
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                                ≈ {matchedSynonym}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[#54645D]">
                            {CATEGORY_LABEL_MAP[definition.category]} · {definition.descriptionDa}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {isSelected && !valuePreview ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#065F46] border border-[#A7F3D0]">
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                            Valgt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-2.5 py-1 text-[11px] font-semibold text-white">
                            <Plus className="h-3 w-3" strokeWidth={2.5} />
                            {valuePreview ?? 'Tilføj'}
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
