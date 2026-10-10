"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ConditionSite, SiteWeather } from "@/types";
import {
  CACHE_TTL_MS,
  fetchSiteWeather,
  readCache,
  writeCache,
} from "@/lib/weather";

export type ConditionsStatus = "loading" | "ready" | "unavailable";

interface ConditionsState {
  status: ConditionsStatus;
  weather: Record<string, SiteWeather>;
  /** When the rendered readings were retrieved, epoch ms. */
  fetchedAt: number | null;
  message?: string;
}

const INITIAL: ConditionsState = { status: "loading", weather: {}, fetchedAt: null };

/**
 * Loads live conditions for `sites` in the browser.
 *
 * The section is a static export, so there is no server to fetch on the
 * visitor's behalf — the first paint is always the loading state. A
 * sessionStorage entry younger than `CACHE_TTL_MS` is served without touching
 * the network at all, which keeps a visitor who scrolls past the section
 * twice to a single API call.
 *
 * A failed refresh never discards readings already on screen: the cached ones
 * stay and the card's own timestamp shows their age. A failure with nothing
 * cached yields `unavailable`, and the cards render without numbers — there is
 * no fabricated fallback anywhere in this path.
 */
export function useMountainConditions(sites: readonly ConditionSite[]) {
  const [state, setState] = useState<ConditionsState>(INITIAL);

  // Lets a retry abort a request still in flight from the automatic load.
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(
    (options?: { ignoreCache?: boolean }) => {
      const cached = options?.ignoreCache ? null : readCache(sites);

      // Every state update here sits inside a callback rather than running
      // straight through: an effect calls `load`, and an effect must not
      // update state synchronously.
      void Promise.resolve().then(() => {
        if (cached) {
          // Paint the cache first — fresh, or merely expired while the
          // refresh runs — so a returning visitor sees numbers, not skeletons.
          setState({ status: "ready", weather: cached.weather, fetchedAt: cached.fetchedAt });
        } else {
          // A retry out of `unavailable` should show progress again.
          setState((previous) => (previous.status === "ready" ? previous : { ...INITIAL }));
        }
      });

      // Inside its TTL the cache is authoritative; no request is made.
      if (cached?.isFresh) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      fetchSiteWeather(sites, controller.signal)
        .then((weather) => {
          const fetchedAt = Date.now();
          writeCache(sites, weather, fetchedAt);
          setState({ status: "ready", weather, fetchedAt });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            error instanceof Error ? error.message : "Could not reach the weather service.";
          setState((previous) =>
            // Keep whatever is already on screen; only a cold failure blanks out.
            previous.status === "ready"
              ? { ...previous, message }
              : { status: "unavailable", weather: {}, fetchedAt: null, message },
          );
        })
        .finally(() => {
          if (abortRef.current === controller) abortRef.current = null;
        });
    },
    [sites],
  );

  useEffect(() => {
    load();
    // Refresh while the page sits open, on the same cadence as the cache.
    const timer = window.setInterval(() => load(), CACHE_TTL_MS);
    return () => {
      window.clearInterval(timer);
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [load]);

  const retry = useCallback(() => load({ ignoreCache: true }), [load]);

  return {
    status: state.status,
    weather: state.weather,
    fetchedAt: state.fetchedAt,
    message: state.message,
    retry,
  };
}
