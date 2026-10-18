"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { MAX_PAGE_SIZE } from "@/hooks/admin/useAdminList";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

const PAGE_SIZES = [25, 50, MAX_PAGE_SIZE];

export default function Pagination({
  page,
  pageSize,
  total,
  totalPages,
  onPage,
  onPageSize,
}: PaginationProps) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  const step =
    "inline-flex items-center justify-center border border-t-border px-3 py-2 text-t-text transition-colors duration-200 hover:border-t-accent hover:text-t-accent disabled:opacity-35 disabled:pointer-events-none";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-t-border px-4 py-3">
      <p className="font-sans text-[11.5px] text-t-muted">
        {total === 0 ? "No records" : `${first}–${last} of ${total}`}
      </p>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 font-sans text-[11px] tracking-[0.1em] uppercase text-t-muted">
          Rows
          <select
            value={pageSize}
            onChange={(event) => onPageSize(Number(event.target.value))}
            className="border border-t-border bg-t-card px-2 py-1.5 font-sans text-[12px] text-t-text outline-none focus:border-t-accent"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className={step}
            onClick={() => onPage(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="font-sans text-[11.5px] text-t-muted">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className={step}
            onClick={() => onPage(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
