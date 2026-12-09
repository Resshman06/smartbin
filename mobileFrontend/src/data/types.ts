export type BinStatus = 'ok' | 'needs_collection' | 'fault';

// Same shape as GET /api/v1/bins
export type BackendBin = {
  id: number;
  bin_code: string;
  sensor_id: string;
  block_id: number;
  block_name: string;
  latitude: number;
  longitude: number;
  empty_distance_cm: number;
  fill_percent: number;
  battery_percent: number | null;
  status: BinStatus;
  last_reading_at: string | null;
};

export type BackendStopBin = {
  bin_id: number;
  bin_code: string;
  fill_percent: number;
};

export type BackendStop = {
  block_id: number;
  block_name: string;
  latitude: number;
  longitude: number;
  sequence: number;
  leg_distance_km: number;
  bins: BackendStopBin[];
};

// Same shape as GET /api/v1/route
export type BackendRoute = {
  start: { lat: number; lng: number };
  total_stops: number;
  total_distance_km: number;
  stops: BackendStop[];
};