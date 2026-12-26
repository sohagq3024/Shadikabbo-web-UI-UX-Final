import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useFlagIcons } from '../../utils/flagIcons';

export interface SearchableSelectOption {
  value: string;
  label: string;
  group?: string;
  flagCode?: string;
  trailingLabel?: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  inputClassName?: string;
  selectedLabel?: string;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'data-registration-field'?: string;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A small, dependency-free combobox used by the registration and profile forms.
 * Matching is intentionally token based: typing "computer science" finds labels
 * containing both words, without requiring the words to be adjacent.
 */
export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options: baseOptions,
  placeholder = 'Select an option',
  searchPlaceholder = 'Type to search…',
  className = '',
  inputClassName = '',
  selectedLabel,
  disabled = false,
  id,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  'data-registration-field': dataRegistrationField,
  onOpenChange,
}) => {
  // Preserve an unknown saved (legacy/custom) value instead of showing a blank field.
  const options = useMemo(
    () => value && !baseOptions.some((o) => o.value === value)
      ? [{ value, label: value, group: 'Saved value' }, ...baseOptions]
      : baseOptions,
    [baseOptions, value],
  );
  const generatedId = useId();
  const inputId = id || `searchable-select-${generatedId}`;
  const listboxId = `${inputId}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  useFlagIcons(options.some((option) => Boolean(option.flagCode)));
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const selectedOption = options.find((option) => option.value === value);
  const selectedDisplay = selectedLabel ?? selectedOption?.label ?? '';
  const setExpanded = (nextOpen: boolean) => {
    setOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  useEffect(() => {
    if (open) searchInputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutsidePointer = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setExpanded(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointer);
    return () => document.removeEventListener('pointerdown', handleOutsidePointer);
  }, [open]);

  const openMenu = () => {
    if (disabled) return;
    setQuery('');
    setHighlightedIndex(Math.max(0, options.findIndex((option) => option.value === value)));
    setExpanded(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setExpanded(false);
    setQuery('');
    if (restoreFocus) requestAnimationFrame(() => inputRef.current?.focus());
  };

  const filteredOptions = useMemo(() => {
    const tokens = query
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (!tokens.length) return options;
    return options.filter((option) => {
      const haystack = `${option.label} ${option.trailingLabel || ''} ${option.value} ${option.group || ''}`.toLocaleLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [options, query, selectedDisplay]);

  useEffect(() => {
    setHighlightedIndex((index) =>
      filteredOptions.length ? Math.min(index, filteredOptions.length - 1) : 0,
    );
  }, [filteredOptions.length]);

  const choose = (option: SearchableSelectOption) => {
    onChange(option.value);
    closeMenu(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      setHighlightedIndex((index) =>
        filteredOptions.length ? (index + 1) % filteredOptions.length : 0,
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((index) =>
        filteredOptions.length ? (index - 1 + filteredOptions.length) % filteredOptions.length : 0,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const option = filteredOptions[highlightedIndex];
      if (option) choose(option);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const groupedOptions = useMemo(() => {
    const groups = new Map<string, SearchableSelectOption[]>();
    filteredOptions.forEach((option) => {
      const group = option.group || '';
      const existing = groups.get(group) || [];
      existing.push(option);
      groups.set(group, existing);
    });
    return Array.from(groups.entries());
  }, [filteredOptions]);

  let optionIndex = -1;

  return (
    <div
      ref={rootRef}
      data-registration-field={dataRegistrationField}
      className={`relative ${className}`}
    >
      <div className="relative">
        <button
          type="button"
          id={inputId}
          ref={inputRef}
          aria-label={ariaLabel}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => (open ? closeMenu() : openMenu())}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              openMenu();
            } else if (event.key === 'Escape' && open) {
              event.preventDefault();
              closeMenu();
            }
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-3 text-left text-xs text-slate-800 outline-none transition-colors focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/20 disabled:cursor-not-allowed disabled:bg-slate-50 ${inputClassName}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selectedOption?.flagCode && (
              <span
                aria-hidden="true"
                className={`fi fi-${selectedOption.flagCode.toLowerCase()} shrink-0`}
              />
            )}
            <span className={`min-w-0 truncate ${selectedDisplay ? '' : 'text-slate-400'}`}>
              {selectedDisplay || placeholder}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="sticky top-0 border-b border-slate-100 bg-white p-2">
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="search"
                role="searchbox"
                aria-label={`Search ${ariaLabel || placeholder}`}
                aria-controls={listboxId}
                aria-activedescendant={filteredOptions[highlightedIndex] ? `${inputId}-option-${highlightedIndex}` : undefined}
                value={query}
                placeholder={searchPlaceholder}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#1f2687] focus:ring-2 focus:ring-[#1f2687]/15"
              />
            </div>
          </div>
          <div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel || placeholder}
            className="max-h-56 overflow-y-auto py-1"
          >
            {filteredOptions.length ? (
              groupedOptions.map(([group, groupOptions]) => (
                <div key={group || '__ungrouped'}>
                  {group && (
                    <div className="sticky top-0 border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      {group}
                    </div>
                  )}
                  {groupOptions.map((option) => {
                    optionIndex += 1;
                    const currentIndex = optionIndex;
                    const isSelected = option.value === value;
                    return (
                      <button
                        id={`${inputId}-option-${currentIndex}`}
                        key={`${option.value}-${currentIndex}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(option)}
                        onMouseEnter={() => setHighlightedIndex(currentIndex)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                          highlightedIndex === currentIndex
                            ? 'bg-slate-100'
                            : isSelected
                              ? 'bg-rose-50/70 text-[#D91B2B]'
                              : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {option.flagCode && (
                            <span
                              aria-hidden="true"
                              className={`fi fi-${option.flagCode.toLowerCase()} shrink-0`}
                            />
                          )}
                          <span className="min-w-0 truncate">{option.label}</span>
                        </span>
                        {option.trailingLabel && (
                          <span className="shrink-0 pl-2 text-[10px] font-medium text-slate-400">
                            {option.trailingLabel}
                          </span>
                        )}
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))
            ) : (
              <div role="status" className="px-3 py-4 text-center text-xs text-slate-500">
                No matching options. Try another search.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};