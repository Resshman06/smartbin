import type { RoutePlan } from './route';
import type { BackendRoute } from './types';

export function isBackendRoute(d: unknown): d is BackendRoute {
  if (typeof d !== 'object' || d === null) return false;
  const r = d as BackendRoute;
  return Array.isArray(r.stops) && typeof r.total_distance_km === 'number';
}

// Backend field names -> the names the screens use
export function toRoutePlan(r: BackendRoute): RoutePlan {
  return {
    totalDistanceKm: r.total_distance_km,
    stops: r.stops.map((s) => ({
      order: s.sequence,
      block: s.block_name,
      lat: s.latitude,
      lng: s.longitude,
      bins: s.bins.map((b) => ({
        id: String(b.bin_id),
        name: b.bin_code,
        fill: b.fill_percent,
      })),
    })),
  };
}