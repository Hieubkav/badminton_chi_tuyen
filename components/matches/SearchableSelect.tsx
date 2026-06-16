'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

type SearchableSelectOption = {
  code: string;
  name: string;
};

type SearchableSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder: string;
  disabled?: boolean;
  brandColor?: string;
};

const removeAccents = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D');

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  brandColor = '#2563eb',
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedName = useMemo(
    () => options.find((option) => option.code === value)?.name || '',
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const cleanSearch = removeAccents(search.trim().toLowerCase());
    if (!cleanSearch) return options;
    return options.filter((option) => removeAccents(option.name.toLowerCase()).includes(cleanSearch));
  }, [options, search]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: string) => {
    onChange(code);
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        style={{
          borderColor: isOpen ? brandColor : undefined,
          boxShadow: isOpen ? `0 0 0 1px ${brandColor}` : undefined,
        }}
        className="flex h-9 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-left text-xs outline-none transition disabled:cursor-not-allowed disabled:opacity-50 hover:bg-slate-50 dark:border-zinc-700 dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:hover:bg-[#2c2c2e]"
      >
        <span className={selectedName ? 'min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-[#f5f5f7]' : 'min-w-0 flex-1 truncate text-slate-400 dark:text-zinc-500'}>
          {selectedName || placeholder}
        </span>
        <ChevronDown
          size={16}
          style={{ color: isOpen ? brandColor : undefined }}
          className={`ml-2 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-1/2 z-30 mt-1.5 flex max-h-72 min-w-full w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-zinc-700 dark:bg-[#1c1c1e]">
          <div className="relative mb-2 shrink-0">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm kiếm nhanh..."
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-xs outline-none transition focus:border-slate-400 dark:border-zinc-700 dark:bg-[#111113] dark:text-[#f5f5f7]"
              autoFocus
            />
          </div>
          <div className="max-h-48 flex-1 space-y-0.5 overflow-y-auto pr-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-sm text-slate-400">Không tìm thấy kết quả</div>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.code === value;
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => handleSelect(option.code)}
                    style={{
                      backgroundColor: isSelected ? `${brandColor}12` : undefined,
                      color: isSelected ? brandColor : undefined,
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-[#2c2c2e]'
                    }`}
                  >
                    <span className="min-w-0 whitespace-normal break-words">{option.name}</span>
                    {isSelected && <Check size={14} className="shrink-0 stroke-[2.5]" style={{ color: brandColor }} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
