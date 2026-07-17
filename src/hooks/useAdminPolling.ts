import { useState, useEffect, useRef, useCallback } from "react";

interface UseAdminPollingOptions<T> {
  fetcher: () => Promise<T>;
  interval?: number; // ms, default 30000
  enabled?: boolean;
  onError?: (err: Error) => void;
}

interface UseAdminPollingResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

export function useAdminPolling<T>({
  fetcher,
  interval = 30000,
  enabled = true,
  onError,
}: UseAdminPollingOptions<T>): UseAdminPollingResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const result = await fetcher();
      if (mountedRef.current) {
        setData(result);
        setLastUpdated(new Date());
        setLoading(false);
      }
    } catch (err: any) {
      if (mountedRef.current) {
        setError(err.message || "خطأ في تحميل البيانات");
        setLoading(false);
        onError?.(err);
      }
    }
  }, [fetcher, onError]);

  useEffect(() => {
    mountedRef.current = true;
    if (enabled) {
      refresh();
      intervalRef.current = setInterval(refresh, interval);
    }
    return () => {
      mountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, interval, refresh]);

  return { data, loading, error, lastUpdated, refresh };
}