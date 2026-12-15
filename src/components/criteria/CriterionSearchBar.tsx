import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { CRITERIA_CATEGORIES } from '../../data/criteria';
import type {
  CriterionCategory,
  CriterionId,
  CriterionValue,
  SelectedCriterion,
} from '../../types/criteria';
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
  'vinterpakke',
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
        Søg efter krav og udstyr på dansk
      </label>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          strokeWidth={1.85}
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
          autoComplete="off"
          className="h-11 w-full rounded-[var(--radius-control)] border border-border-strong bg-surface pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted/85 transition-colors hover:border-spruce-600/60 focus:border-spruce-700 focus:outline-none"
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Ryd søgefelt"
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Quick Danish synonym suggestions when empty */}
      {query.trim().length === 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-ink-muted">Prøv:</span>
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuery(example);
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              className="rounded-full border border-border-subtle bg-surface-subtle/75 px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-ink"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {/* Search results popover */}
      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Matchende kriterier"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-[340px] overflow-y-auto rounded-[12px] border border-border-strong bg-surface p-1.5 shadow-[0_12px_32px_rgba(20,27,25,0.12)] showroom-scrollbar"
        >
          {matches.length === 0 ? (
            <div className="px-3 py-5 text-center">
              <p className="text-sm font-medium text-ink">Ingen kriterier matcher &ldquo;{query}&rdquo;</p>
              <p className="mt-1 text-xs text-ink-muted">
                Prøv hverdagsord som &ldquo;soltag&rdquo;, &ldquo;barnevogn&rdquo;, &ldquo;vinterpakke&rdquo; eller &ldquo;campingvogn&rdquo;.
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
                  <li key={definition.id} role="option" aria-selected={isHighlighted}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelectMatch(match)}
                      className={`flex w-full items-start justify-between gap-3 rounded-[9px] px-2.5 py-2 text-left transition-colors ${
                        isHighlighted ? 'bg-spruce-50/90' : 'hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium text-ink">
                            {definition.labelDa}
                          </span>
                          {matchedSynonym && (
                            <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                              ≈ {matchedSynonym}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                          {CATEGORY_LABEL_MAP[definition.category]} · {definition.descriptionDa}
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {isSelected && !valuePreview ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-met-bg px-2 py-0.5 text-[11px] font-medium text-met-ink">
                            <Check className="h-3 w-3" strokeWidth={2.25} />
                            Valgt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-spruce-700 px-2.5 py-0.5 text-[11px] font-medium text-white">
                            <Plus className="h-3 w-3" strokeWidth={2.25} />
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
