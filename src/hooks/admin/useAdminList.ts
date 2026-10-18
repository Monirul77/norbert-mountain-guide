"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ApiError } from "@/lib/api";
import { adminGet, type Paged, type QueryParams } from "@/lib/admin/adminApi";

export const DEFAULT_PAGE_SIZE = 25;
/** The backend's hard cap; offering more would only produce a 400. */
export const MAX_PAGE_SIZE = 100;

const SEARCH_DEBOUNCE_MS = 300;

export interface ListQuery {
  page: number;
  pageSize: number;
  q: string;
  sort: string;
  dir: "asc" | "desc";
  from: string;
  to: string;
  /** Per-resource filters: consent, rating, published, medicalPresent, action. */
  filters: Record<string, string>;
}

export interface UseAdminList<T> {
  query: ListQuery;
  data: Paged<T> | null;
  error: string | null;
  loading: boolean;
  /** Raw search text, which leads `query.q` by the debounce interval. */
  search: string;
  setSearch: (value: string) => void;
  setSort: (sort: string, dir: "asc" | "desc") => void;
  setRange: (from: string, to: string) => void;
  setFilter: (key: string, value: string) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  reset: () => void;
  reload: () => void;
}

function initialQuery(defaultSort: string): ListQuery {
  return {
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    q: "",
    sort: defaultSort,
    dir: "desc",
    from: "",
    to: "",
    filters: {},
  };
}

/**
 * Drives one list endpoint: query state, a debounced search box, pagination,
 * and a request that is aborted the moment it is superseded.
 *
 * Shaped after src/hooks/useFormSubmit.ts — state in, render-friendly state
 * out, no data library.
 *
 * Note for whoever extends this: it fetches lists and nothing else. Detail
 * views are fetched on an explicit click, never on hover or in anticipation,
 * because a waiver's detail endpoint writes a permanent audit row. See the
 * auditing notes in backend/README.md.
 */
export function useAdminList<T>(resource: string, defaultSort: string): UseAdminList<T> {
  const [query, setQuery] = useState<ListQuery>(() => initialQuery(defaultSort));
  const [search, setSearch] = useState("");
  const [nonce, setNonce] = useState(0);

  /*
   * One piece of state, tagged with the request it answers.
   *
   * Three separate `data` / `error` / `loading` values would mean writing
   * `setLoading(true)` at the top of the fetch effect, which is a cascading
   * render and what `react-hooks/set-state-in-effect` is pointing at.
   * Tagging the result instead makes "loading" a comparison rather than a
   * state transition, and removes the window where a stale page is on screen
   * with `loading` still false.
   */
  const [result, setResult] = useState<{
    request: unknown;
    data: Paged<T> | null;
    error: string | null;
  }>({ request: null, data: null, error: null });

  // Debounce the search box into the query, and reset to the first page:
  // staying on page 7 of a result set that now has two rows shows nothing.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setQuery((current) => ({ ...current, q: search.trim(), page: 1 }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const params = useMemo<QueryParams>(
    () => ({
      page: query.page,
      pageSize: query.pageSize,
      q: query.q || undefined,
      sort: query.sort,
      dir: query.dir,
      from: query.from || undefined,
      to: query.to || undefined,
      ...query.filters,
    }),
    [query],
  );

  /** Identity changes whenever a fetch is due — a new query, or a reload. */
  const request = useMemo(() => ({ resource, params, nonce }), [resource, params, nonce]);

  useEffect(() => {
    const controller = new AbortController();

    adminGet<Paged<T>>(`/${request.resource}`, request.params, controller.signal)
      .then((page) => setResult({ request, data: page, error: null }))
      .catch((caught: unknown) => {
        // A superseded request is not a failure the operator needs to read
        // about; the one that replaced it is already in flight.
        if (controller.signal.aborted) return;
        setResult((previous) => ({
          request,
          // Keep the rows on screen under the error rather than blanking the
          // table, which loses the operator's place for no benefit.
          data: previous.data,
          error: caught instanceof ApiError ? caught.message : "Something went wrong.",
        }));
      });

    return () => controller.abort();
  }, [request]);

  const loading = result.request !== request;

  const patch = useCallback((next: Partial<ListQuery>) => {
    setQuery((current) => ({ ...current, ...next }));
  }, []);

  return {
    query,
    data: result.data,
    error: result.error,
    loading,
    search,
    setSearch,
    setSort: useCallback(
      (sort: string, dir: "asc" | "desc") => patch({ sort, dir, page: 1 }),
      [patch],
    ),
    setRange: useCallback((from: string, to: string) => patch({ from, to, page: 1 }), [patch]),
    setFilter: useCallback(
      (key: string, value: string) =>
        setQuery((current) => {
          const filters = { ...current.filters };
          if (value === "") delete filters[key];
          else filters[key] = value;
          return { ...current, filters, page: 1 };
        }),
      [],
    ),
    setPage: useCallback((page: number) => patch({ page }), [patch]),
    setPageSize: useCallback(
      (pageSize: number) => patch({ pageSize: Math.min(pageSize, MAX_PAGE_SIZE), page: 1 }),
      [patch],
    ),
    reset: useCallback(() => {
      setSearch("");
      setQuery(initialQuery(defaultSort));
    }, [defaultSort]),
    reload: useCallback(() => setNonce((n) => n + 1), []),
  };
}
