import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiGet, apiPost } from '../api/client';
import { DEFAULT_DRIVER_NAME, USE_MOCK } from '../config';
import { mockBins } from './mockBins';
import { buildRouteFromBins } from './routing';
import { isBackendRoute, toRoutePlan } from './adapters';
import type { RemovedStop, RoutePlan, RouteStop } from './route';
import type { BackendBin, BackendRoute } from './types';
import type { DataSource } from './useApiData';

const cloneBins = (): BackendBin[] => mockBins.map((b) => ({ ...b }));

// Stop numbers always follow the current order
const renumber = (stops: RouteStop[]): RouteStop[] =>
  stops.map((s, i) => ({ ...s, order: i + 1 }));

type FleetValue = {
  route: RoutePlan;
  source: DataSource;
  error: string | null;
  collected: Record<string, boolean>; // by bin id
  deferred: Record<string, boolean>; // by block name
  removed: RemovedStop[];
  pendingSkips: string[]; // block names waiting for the driver's answer
  reload: () => Promise<void>;
  // returns an error message, or null when it worked
  confirmPickup: (binId: string) => Promise<string | null>;
  deferStop: (block: string) => void;
  removeStop: (block: string, reason: string) => void;
  moveStop: (block: string, direction: -1 | 1) => void;
};

const FleetContext = createContext<FleetValue | null>(null);

export function FleetProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<RoutePlan>({ totalDistanceKm: 0, stops: [] });
  const [source, setSource] = useState<DataSource>('loading');
  const [error, setError] = useState<string | null>(null);
  const [collected, setCollected] = useState<Record<string, boolean>>({});
  const [deferred, setDeferred] = useState<Record<string, boolean>>({});
  const [removed, setRemoved] = useState<RemovedStop[]>([]);
  const [pendingSkips, setPendingSkips] = useState<string[]>([]);

  // Always holds the newest state, so callbacks never read an old copy
  const latest = useRef({ route, collected });
  latest.current = { route, collected };

  // Demo bins live here, so a pickup in demo mode is remembered
  const demoBins = useRef<BackendBin[]>(cloneBins());

  // Bins the driver removed stay hidden when the route is loaded again
  const removedIds = useRef<Set<string>>(new Set());

  const applyRoute = useCallback((plan: RoutePlan) => {
    const stops = plan.stops
      .map((s) => ({ ...s, bins: s.bins.filter((b) => !removedIds.current.has(b.id)) }))
      .filter((s) => s.bins.length > 0);
    setRoute({ ...plan, stops: renumber(stops) });
  }, []);

  const loadDemo = useCallback(() => {
    applyRoute(toRoutePlan(buildRouteFromBins(demoBins.current)));
    setSource('mock');
  }, [applyRoute]);

  const reload = useCallback(async () => {
    setSource('loading');
    setCollected({});
    setDeferred({});
    setPendingSkips([]);

    if (USE_MOCK) {
      loadDemo();
      setError('Demo mode is on (EXPO_PUBLIC_USE_MOCK=true)');
      return;
    }

    try {
      const result = await apiGet<BackendRoute>('/route');
      if (!isBackendRoute(result)) {
        throw new Error('Unexpected response format');
      }
      applyRoute(toRoutePlan(result));
      setSource('api');
      setError(null);
    } catch (e) {
      loadDemo();
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  }, [loadDemo, applyRoute]);

  useEffect(() => {
    reload();
  }, [reload]);

  const confirmPickup = useCallback(
    async (binId: string) => {
      const { route: current, collected: done } = latest.current;

      if (source === 'api') {
        try {
          await apiPost('/collections', {
            bin_id: Number(binId),
            driver_name: DEFAULT_DRIVER_NAME,
          });
        } catch (e) {
          return e instanceof Error ? e.message : 'Could not confirm pickup';
        }
      } else {
        // Same as the backend: the bin is reset to 0% and ok
        demoBins.current = demoBins.current.map((b) =>
          String(b.id) === binId ? { ...b, fill_percent: 0, status: 'ok' } : b
        );
      }

      // Did the driver skip an earlier stop to collect this one?
      const idx = current.stops.findIndex((s) => s.bins.some((b) => b.id === binId));
      const skipped =
        idx > 0
          ? current.stops
              .slice(0, idx)
              .filter((s) => s.bins.some((b) => !done[b.id]))
              .map((s) => s.block)
          : [];

      setRoute((prev) => ({
        ...prev,
        stops: prev.stops.map((stop) => ({
          ...stop,
          bins: stop.bins.map((bin) => (bin.id === binId ? { ...bin, fill: 0 } : bin)),
        })),
      }));
      setCollected((prev) => ({ ...prev, [binId]: true }));

      if (skipped.length > 0) {
        setPendingSkips((prev) => [...prev, ...skipped.filter((b) => !prev.includes(b))]);
      }
      return null;
    },
    [source]
  );

  // Option 1: pick up later. The stop goes to the end of the order.
  const deferStop = useCallback((block: string) => {
    setRoute((prev) => {
      const idx = prev.stops.findIndex((s) => s.block === block);
      if (idx < 0) return prev;
      const stops = [...prev.stops];
      const [stop] = stops.splice(idx, 1);
      stops.push(stop);
      return { ...prev, stops: renumber(stops) };
    });
    setDeferred((prev) => ({ ...prev, [block]: true }));
    setPendingSkips((prev) => prev.filter((b) => b !== block));
  }, []);

  // Option 2: won't pick up. Removed from the route, with a reason.
  const removeStop = useCallback((block: string, reason: string) => {
    const { route: current, collected: done } = latest.current;
    const stop = current.stops.find((s) => s.block === block);

    if (stop) {
      const waiting = stop.bins.filter((b) => !done[b.id]);
      waiting.forEach((b) => removedIds.current.add(b.id));
      setRemoved((prev) => [
        ...prev,
        {
          block,
          bins: waiting.map((b) => b.name),
          reason: reason.trim(),
          at: new Date().toISOString(),
        },
      ]);
      setRoute((prev) => ({
        ...prev,
        stops: renumber(
          prev.stops
            .map((s) => ({
              ...s,
              bins: s.bins.filter((b) => !removedIds.current.has(b.id)),
            }))
            .filter((s) => s.bins.length > 0)
        ),
      }));
    }
    setPendingSkips((prev) => prev.filter((b) => b !== block));
  }, []);

  // Swap a waiting stop with the waiting stop above (-1) or below (+1)
  const moveStop = useCallback((block: string, direction: -1 | 1) => {
    setRoute((prev) => {
      const done = latest.current.collected;
      const isWaiting = (s: RouteStop) => s.bins.some((b) => !done[b.id]);
      const waitingIdx = prev.stops
        .map((s, i) => (isWaiting(s) ? i : -1))
        .filter((i) => i >= 0);
      const k = waitingIdx.findIndex((i) => prev.stops[i].block === block);
      const target = k + direction;
      if (k < 0 || target < 0 || target >= waitingIdx.length) return prev;

      const stops = [...prev.stops];
      const a = waitingIdx[k];
      const b = waitingIdx[target];
      [stops[a], stops[b]] = [stops[b], stops[a]];
      return { ...prev, stops: renumber(stops) };
    });
  }, []);

  return (
    <FleetContext.Provider
      value={{
        route,
        source,
        error,
        collected,
        deferred,
        removed,
        pendingSkips,
        reload,
        confirmPickup,
        deferStop,
        removeStop,
        moveStop,
      }}
    >
      {children}
    </FleetContext.Provider>
  );
}

export function useFleet() {
  const ctx = useContext(FleetContext);
  if (!ctx) {
    throw new Error('useFleet must be used inside FleetProvider');
  }
  return ctx;
}