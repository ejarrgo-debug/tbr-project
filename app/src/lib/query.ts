import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

type Entry = { data?: unknown; error?: string; at: number };
const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;
const emit = () => { version++; listeners.forEach((l) => l()); };

/** Mark cached results stale (all, or those whose key starts with `prefix`) and refetch what's on screen. */
export function invalidate(prefix = '') {
  for (const [k, e] of cache) if (k.startsWith(prefix)) e.at = 0;
  emit();
}
export function resetCache() { cache.clear(); inflight.clear(); emit(); }

export type QueryResult<T> = { data: T | undefined; loading: boolean; error?: string; reload: () => void };

/**
 * Tiny stale-while-revalidate data hook. `key` identifies the data (null = skip).
 * Every mutation calls invalidate(), so what's on screen refetches without page reloads.
 */
export function useQuery<T>(key: string | null, fn: () => Promise<T>, opts: { every?: number } = {}): QueryResult<T> {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => version);
  const entry = key ? cache.get(key) : undefined;

  const run = useCallback((k: string) => {
    if (inflight.has(k)) return;
    const p = fnRef.current().then(
      (data) => { cache.set(k, { data, at: Date.now() }); },
      (e: unknown) => { const prev = cache.get(k); cache.set(k, { data: prev?.data, error: (e as Error)?.message ?? 'Something went wrong', at: Date.now() }); },
    ).finally(() => { inflight.delete(k); emit(); });
    inflight.set(k, p);
  }, []);

  useEffect(() => {
    if (!key) return;
    const e = cache.get(key);
    if (!e || e.at === 0) run(key);
  });
  useEffect(() => {
    if (!key || !opts.every) return;
    const t = setInterval(() => { const e = cache.get(key); if (e) e.at = 0; run(key); }, opts.every);
    return () => clearInterval(t);
  }, [key, opts.every, run]);

  return {
    data: entry?.data as T | undefined,
    loading: !!key && (!entry || (entry.data === undefined && !entry.error)),
    error: entry?.error,
    reload: () => { if (key) { const e = cache.get(key); if (e) e.at = 0; run(key); } },
  };
}
