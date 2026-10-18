"use client";

import { RotateCcw, Search } from "lucide-react";

import type { ListQuery } from "@/hooks/admin/useAdminList";

export interface SortOption {
  value: string;
  label: string;
}

export interface SelectFilter {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

interface FilterBarProps {
  query: ListQuery;
  search: string;
  searchHint: string;
  sorts: SortOption[];
  filters?: SelectFilter[];
  onSearch: (value: string) => void;
  onSort: (sort: string, dir: "asc" | "desc") => void;
  onRange: (from: string, to: string) => void;
  onFilter: (key: string, value: string) => void;
  onReset: () => void;
}

const control =
  "border border-t-border bg-t-card px-3 py-2 font-sans text-[12.5px] text-t-text outline-none transition-colors duration-200 focus:border-t-accent placeholder:text-t-muted/60";

const label = "font-sans text-[10px] tracking-[0.16em] uppercase text-t-muted";

/**
 * Everything that shapes a list query. `sort` is the only value here that
 * names a database column, and the backend checks it against a per-table
 * allowlist — these options exist to be convenient, not to be the control.
 */
export default function FilterBar({
  query,
  search,
  searchHint,
  sorts,
  filters,
  onSearch,
  onSort,
  onRange,
  onFilter,
  onReset,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-4 border border-t-border bg-t-card px-4 py-4">
      <div className="flex min-w-[240px] flex-1 flex-col gap-1.5">
        <label htmlFor="admin-search" className={label}>
          Search
        </label>
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            id="admin-search"
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={searchHint}
            className={`${control} w-full pl-9`}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="admin-sort" className={label}>
          Sort
        </label>
        <div className="flex gap-2">
          <select
            id="admin-sort"
            value={query.sort}
            onChange={(event) => onSort(event.target.value, query.dir)}
            className={control}
          >
            {sorts.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort direction"
            value={query.dir}
            onChange={(event) => onSort(query.sort, event.target.value as "asc" | "desc")}
            className={control}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className={label}>Date range</span>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="From"
            value={query.from}
            onChange={(event) => onRange(event.target.value, query.to)}
            className={control}
          />
          <span className="font-sans text-[12px] text-t-muted">to</span>
          <input
            type="date"
            aria-label="To"
            value={query.to}
            onChange={(event) => onRange(query.from, event.target.value)}
            className={control}
          />
        </div>
      </div>

      {filters?.map((filter) => (
        <div key={filter.key} className="flex flex-col gap-1.5">
          <label htmlFor={`admin-filter-${filter.key}`} className={label}>
            {filter.label}
          </label>
          <select
            id={`admin-filter-${filter.key}`}
            value={query.filters[filter.key] ?? ""}
            onChange={(event) => onFilter(filter.key, event.target.value)}
            className={control}
          >
            <option value="">Any</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ))}

      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-2 border border-t-border px-3 py-2 font-sans text-[11px] tracking-[0.1em] uppercase text-t-muted transition-colors duration-200 hover:border-t-accent hover:text-t-accent"
      >
        <RotateCcw size={13} />
        Reset
      </button>
    </div>
  );
}
