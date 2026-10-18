"use client";

import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Set for columns that should not shrink, e.g. dates and flags. */
  width?: string;
  align?: "left" | "right";
}

interface DataTableProps<T extends { id: string }> {
  columns: Column<T>[];
  rows: T[];
  selectedId?: string | null;
  /**
   * Called on click. Deliberately not wired to hover or focus anywhere: for
   * waivers the detail endpoint writes an audit row that can never be
   * deleted, so opening a record has to be something the operator did on
   * purpose. See backend/README.md, "Auditing, and why lists write nothing".
   */
  onSelect?: (row: T) => void;
  loading?: boolean;
}

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  selectedId,
  onSelect,
  loading,
}: DataTableProps<T>) {
  return (
    <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-t-border">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                style={column.width ? { width: column.width } : undefined}
                className={`whitespace-nowrap px-4 py-3 font-sans text-[10px] tracking-[0.16em] uppercase text-t-muted ${
                  column.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = selectedId === row.id;
            return (
              <tr
                key={row.id}
                onClick={onSelect ? () => onSelect(row) : undefined}
                tabIndex={onSelect ? 0 : undefined}
                role={onSelect ? "button" : undefined}
                onKeyDown={
                  onSelect
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelect(row);
                        }
                      }
                    : undefined
                }
                className={`border-b border-t-border/60 transition-colors duration-150 ${
                  onSelect ? "cursor-pointer hover:bg-t-bg-alt" : ""
                } ${selected ? "bg-t-bg-alt" : ""}`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3 font-sans text-[12.5px] text-t-text align-top ${
                      column.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A yes/no that reads at a glance, used for every boolean column. */
export function Flag({ on, label }: { on: boolean; label?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-sans text-[11px] tracking-[0.08em] uppercase ${
        on ? "text-t-accent" : "text-t-muted"
      }`}
    >
      <span
        aria-hidden
        className={`inline-block h-1.5 w-1.5 rounded-full ${
          on ? "bg-t-accent" : "bg-t-muted/50"
        }`}
      />
      {label ?? (on ? "Yes" : "No")}
    </span>
  );
}

/** Long free text in a cell, kept to one line so rows stay scannable. */
export function Truncated({ value }: { value: string | null }) {
  if (!value) return <span className="text-t-muted">—</span>;
  return (
    <span className="block max-w-[28ch] truncate" title={value}>
      {value}
    </span>
  );
}
