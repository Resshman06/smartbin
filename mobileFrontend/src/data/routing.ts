import { DEPOT_LAT, DEPOT_LNG } from '../config';
import type { BackendBin, BackendRoute, BackendStop } from './types';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

type StopDraft = Omit<BackendStop, 'sequence' | 'leg_distance_km'>;

export function buildRouteFromBins(
  bins: BackendBin[],
  startLat: number = DEPOT_LAT,
  startLng: number = DEPOT_LNG
): BackendRoute {
  // One stop per block: the 2 bins of a block share a collection point
  const groups = new Map<number, StopDraft>();
  for (const b of bins) {
    if (b.status !== 'needs_collection') continue;
    let g = groups.get(b.block_id);
    if (!g) {
      g = {
        block_id: b.block_id,
        block_name: b.block_name,
        latitude: b.latitude,
        longitude: b.longitude,
        bins: [],
      };
      groups.set(b.block_id, g);
    }
    g.bins.push({
      bin_id: b.id,
      bin_code: b.bin_code,
      fill_percent: b.fill_percent,
    });
  }

  // Nearest-neighbour ordering
  const remaining = Array.from(groups.values());
  const ordered: BackendStop[] = [];
  let lat = startLat;
  let lng = startLng;
  let total = 0;
  let seq = 1;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestD = Infinity;
    remaining.forEach((s, i) => {
      const d = haversineKm(lat, lng, s.latitude, s.longitude);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    });
    const [next] = remaining.splice(bestIdx, 1);
    ordered.push({ ...next, sequence: seq++, leg_distance_km: round2(bestD) });
    total += bestD;
    lat = next.latitude;
    lng = next.longitude;
  }

  return {
    start: { lat: startLat, lng: startLng },
    total_stops: ordered.length,
    total_distance_km: round2(total),
    stops: ordered,
  };
}