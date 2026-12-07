import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';

export interface RestState<T> {
  data: T | null;
  error: ApiError | null;
  loading: boolean;
  reload: () => void;
}

/** Reads one service route when the page opens and again on `reload()` (manual refresh). There is no polling:
 *  the interval would be a UI parameter nobody has decided [OPEN-085]. `path` null means "do not load". */
export function useRest<T>(path: string | null): RestState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (path === null) { setLoading(false); return; }
    let live = true;
    setLoading(true);
    api.get<T>(path).then(
      (d) => { if (live) { setData(d); setError(null); setLoading(false); } },
      (e) => { if (live) { setError(e instanceof ApiError ? e : new ApiError(0, String(e), null)); setLoading(false); } },
    );
    return () => { live = false; };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}
