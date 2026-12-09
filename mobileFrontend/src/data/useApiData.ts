import { useCallback, useEffect, useState } from 'react';
import { apiGet } from '../api/client';

export type DataSource = 'loading' | 'api' | 'mock';

// Not used by the screens right now. FleetContext does the fetching.
// This file stays because DataSource is imported from here.
export function useApiData<T>(
  path: string,
  fallback: T,
  validate?: (data: unknown) => boolean
) {
  const [data, setData] = useState<T>(fallback);
  const [source, setSource] = useState<DataSource>('loading');
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setSource('loading');
    try {
      const result = await apiGet<T>(path);
      if (validate && !validate(result)) {
        throw new Error('Unexpected response format');
      }
      setData(result);
      setSource('api');
      setError(null);
    } catch (e) {
      setData(fallback);
      setSource('mock');
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  }, [path, fallback, validate]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, source, error, reload };
}