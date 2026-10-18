"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import AdminShell from "@/components/admin/AdminShell";
import DataTable, { type Column } from "@/components/admin/DataTable";
import DetailPanel from "@/components/admin/DetailPanel";
import EmptyState from "@/components/admin/EmptyState";
import FilterBar, { type SelectFilter, type SortOption } from "@/components/admin/FilterBar";
import Pagination from "@/components/admin/Pagination";
import { useAdminList } from "@/hooks/admin/useAdminList";
import { ApiError } from "@/lib/api";
import { adminGet } from "@/lib/admin/adminApi";

export interface ListViewProps<L extends { id: string }, D extends { id: string }> {
  /** The path segment under /api/v1/admin, and the one under /admin. */
  resource: string;
  title: string;
  blurb: string;
  columns: Column<L>[];
  sorts: SortOption[];
  defaultSort: string;
  searchHint: string;
  filters?: SelectFilter[];
  emptyTitle: string;
  emptyHint?: string;
  /**
   * Renders the detail panel. Omitted for the audit log, which has no detail
   * endpoint — its rows are already the whole record.
   *
   * `reloadList` is for the one page that writes: after publishing a
   * testimonial the row behind the panel is stale.
   */
  renderDetail?: (detail: D, reloadList: () => void) => ReactNode;
  detailTitle?: (detail: D) => string;
}

/**
 * The shape every list page shares: filters, a table, a pager, and a panel
 * for the selected record.
 *
 * The selected record lives in the query string (`?id=…`), never in a dynamic
 * route segment. `output: "export"` means a `[id]` segment would need
 * `generateStaticParams`, i.e. a build-time list of every record that will
 * ever exist — which is not a thing an admin portal can have.
 */
export default function ListView<L extends { id: string }, D extends { id: string }>({
  resource,
  title,
  blurb,
  columns,
  sorts,
  defaultSort,
  searchHint,
  filters,
  emptyTitle,
  emptyHint,
  renderDetail,
  detailTitle,
}: ListViewProps<L, D>) {
  const list = useAdminList<L>(resource, defaultSort);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = renderDetail ? searchParams.get("id") : null;

  /*
   * Tagged with the record it describes, for the same reason the list hook
   * tags its page: clearing three separate pieces of state at the top of the
   * effect is a cascading render, and it leaves a window in which one
   * record's details are on screen under another record's heading.
   */
  const [loaded, setLoaded] = useState<{
    id: string | null;
    data: D | null;
    error: string | null;
  }>({ id: null, data: null, error: null });

  const settled = loaded.id === selectedId;
  const detail = settled ? loaded.data : null;
  const detailError = settled ? loaded.error : null;
  const detailLoading = Boolean(selectedId) && !settled;

  const select = useCallback(
    (id: string | null) => {
      router.replace(id ? `${pathname}?id=${encodeURIComponent(id)}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router],
  );

  /*
   * Fetched on selection and on nothing else. For waivers this request writes
   * an audit row that can never be deleted or amended, so prefetching on
   * hover — the obvious "improvement" — would write permanent rows at pointer
   * speed. See backend/README.md, "Auditing, and why lists write nothing".
   */
  const wantsDetail = Boolean(renderDetail);

  useEffect(() => {
    if (!selectedId || !wantsDetail) return;

    const controller = new AbortController();

    adminGet<D>(`/${resource}/${selectedId}`, {}, controller.signal)
      .then((data) => setLoaded({ id: selectedId, data, error: null }))
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({
          id: selectedId,
          data: null,
          error:
            caught instanceof ApiError ? caught.message : "That record could not be loaded.",
        });
      });

    return () => controller.abort();
  }, [resource, selectedId, wantsDetail]);

  const rows = list.data?.items ?? [];

  return (
    <AdminShell title={title} blurb={blurb}>
      <div className="flex flex-col gap-5">
        <FilterBar
          query={list.query}
          search={list.search}
          searchHint={searchHint}
          sorts={sorts}
          {...(filters ? { filters } : {})}
          onSearch={list.setSearch}
          onSort={list.setSort}
          onRange={list.setRange}
          onFilter={list.setFilter}
          onReset={() => {
            list.reset();
            select(null);
          }}
        />

        {list.error && (
          <div
            role="alert"
            className="border border-red-400/50 bg-red-400/5 px-4 py-3 font-sans text-[12.5px] text-red-400"
          >
            {list.error}
          </div>
        )}

        <div
          className={`grid gap-5 ${selectedId ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]" : ""}`}
        >
          <div className="min-w-0">
            {rows.length === 0 && !list.loading ? (
              <EmptyState title={emptyTitle} {...(emptyHint ? { hint: emptyHint } : {})} />
            ) : (
              <div className="border border-t-border bg-t-card">
                <DataTable
                  columns={columns}
                  rows={rows}
                  loading={list.loading}
                  selectedId={selectedId}
                  {...(renderDetail ? { onSelect: (row: L) => select(row.id) } : {})}
                />
                <Pagination
                  page={list.data?.page ?? 1}
                  pageSize={list.data?.pageSize ?? list.query.pageSize}
                  total={list.data?.total ?? 0}
                  totalPages={list.data?.totalPages ?? 1}
                  onPage={list.setPage}
                  onPageSize={list.setPageSize}
                />
              </div>
            )}
          </div>

          {selectedId && renderDetail && (
            <DetailPanel
              title={detail && detailTitle ? detailTitle(detail) : "Record"}
              subtitle={selectedId}
              loading={detailLoading}
              error={detailError}
              onClose={() => select(null)}
            >
              {detail && renderDetail(detail, list.reload)}
            </DetailPanel>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
