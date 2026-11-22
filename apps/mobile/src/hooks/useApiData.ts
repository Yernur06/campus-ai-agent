import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export type ApiDataStatus = 'loading' | 'success' | 'error';

export type ApiDataResult<T> = {
  data: T | null;
  status: ApiDataStatus;
  error: Error | null;
  refresh: () => Promise<void>;
  isRefreshing: boolean;
};

export function useApiData<T>(
  fetcher: () => Promise<T>,
  enabled = true
): ApiDataResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<ApiDataStatus>('loading');
  const [error, setError] = useState<Error | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const dataRef = useRef<T | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (enabled) {
      return;
    }

    requestIdRef.current += 1;
    dataRef.current = null;
    setData(null);
    setStatus('success');
    setError(null);
    setIsRefreshing(false);
  }, [enabled]);

  const load = useCallback(async (): Promise<void> => {
    if (!enabled) {
      return;
    }

    const requestId = ++requestIdRef.current;
    const hasPreviousData = dataRef.current !== null;
    setError(null);
    if (hasPreviousData) {
      setStatus('success');
      setIsRefreshing(true);
    } else {
      setStatus('loading');
      setIsRefreshing(false);
    }

    try {
      const result = await fetcher();
      if (requestId !== requestIdRef.current) {
        return;
      }

      dataRef.current = result;
      setData(result);
      setStatus('success');
    } catch (caughtError) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setError(caughtError instanceof Error ? caughtError : new Error(String(caughtError)));
      setStatus('error');
    } finally {
      if (requestId === requestIdRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [enabled, fetcher]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) {
        return undefined;
      }

      void load();
      return () => {
        requestIdRef.current += 1;
      };
    }, [enabled, load])
  );

  return {
    data,
    status,
    error,
    refresh: load,
    isRefreshing
  };
}
