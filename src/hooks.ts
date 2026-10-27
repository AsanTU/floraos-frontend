import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";

type Params = Record<string, string | number | boolean | undefined | null>;

/** GET with loading/error state; refetches when path or params change. */
export function useQuery<T>(path: string | null, params?: Params) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const key = path + JSON.stringify(params ?? {});

  const load = useCallback(() => {
    if (path === null) return;
    const id = ++seq.current;
    setLoading(true);
    api.get<T>(path, params)
      .then((d) => id === seq.current && (setData(d), setError(null)))
      .catch((e: ApiError) => id === seq.current && setError(e.message))
      .finally(() => id === seq.current && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(load, [load]);
  return { data, loading, error, reload: load };
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
