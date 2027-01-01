// lib/hooks/useFetch.ts

/**
 * GET hook with a short in-memory cache (ADR-0004).
 *
 * Shows the cached data at once and revalidates in the background. When a mutation calls
 * `invalidateClientCache`, the lists on screen load again and keep their rows meanwhile.
 */

"use client";

import { useState, useEffect } from "react";

type State<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

const CLIENT_TTL_MS = 30_000; // shorter than the server-side Redis cache
const memoryCache = new Map<string, { data: unknown; expiresAt: number }>();
const listeners = new Set<(prefix: string) => void>();

function getCached<T>(url: string): T | null {
  const entry = memoryCache.get(url);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(url);
    return null;
  }
  return entry.data as T;
}

/** Clears everything: used on sign-out so one person never sees another's data. */
export function clearClientCache(): void {
  memoryCache.clear();
}

/** Forgets every URL that contains `prefix` and tells the mounted hooks to load again. */
export function invalidateClientCache(prefix: string): void {
  for (const key of memoryCache.keys()) {
    if (key.includes(prefix)) memoryCache.delete(key);
  }
  for (const notify of listeners) notify(prefix);
}

/** `url` null loads nothing. */
export function useFetch<T>(url: string | null): State<T> {
  // Starts without the cached data: the first render must match the HTML of the server.
  const [state, setState] = useState<State<T>>({ data: null, loading: !!url, error: null });

  useEffect(() => {
    if (!url) return;
    let request = new AbortController();

    async function load(target: string) {
      // Only the newest answer counts: a slow older one must not replace it.
      request.abort();
      const current = (request = new AbortController());
      try {
        const res = await fetch(target, { credentials: "include", signal: current.signal });
        if (!res.ok) throw new Error(`Error ${res.status}`);
        const data = (await res.json()) as T;
        if (current.signal.aborted) return;
        memoryCache.set(target, { data, expiresAt: Date.now() + CLIENT_TTL_MS });
        setState({ data, loading: false, error: null });
      } catch (err) {
        if (current.signal.aborted) return;
        const error = err instanceof Error ? err.message : "Unknown error";
        // A failed revalidation keeps what is already on screen.
        setState((prev) => (prev.data ? prev : { data: null, loading: false, error }));
      }
    }

    const cached = getCached<T>(url);
    setState({ data: cached, loading: cached === null, error: null });
    void load(url);

    const onInvalidate = (prefix: string) => {
      if (url.includes(prefix)) void load(url);
    };
    listeners.add(onInvalidate);
    return () => {
      listeners.delete(onInvalidate);
      request.abort();
    };
  }, [url]);

  return state;
}
