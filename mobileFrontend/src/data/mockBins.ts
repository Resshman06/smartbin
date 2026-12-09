import type { BackendBin, BinStatus } from './types';

const blockLocations: Record<
  string,
  { block_id: number; block_name: string; latitude: number; longitude: number }
> = {
  A: { block_id: 1, block_name: 'Block A', latitude: 3.0738, longitude: 101.6065 },
  B: { block_id: 2, block_name: 'Block B', latitude: 3.0745, longitude: 101.6072 },
  C: { block_id: 3, block_name: 'Block C', latitude: 3.0752, longitude: 101.6058 },
  D: { block_id: 4, block_name: 'Block D', latitude: 3.0729, longitude: 101.608 },
  E: { block_id: 5, block_name: 'Block E', latitude: 3.076, longitude: 101.6075 },
  F: { block_id: 6, block_name: 'Block F', latitude: 3.0718, longitude: 101.605 },
  G: { block_id: 7, block_name: 'Block G', latitude: 3.077, longitude: 101.606 },
  H: { block_id: 8, block_name: 'Block H', latitude: 3.0708, longitude: 101.607 },
  I: { block_id: 9, block_name: 'Block I', latitude: 3.0755, longitude: 101.609 },
  J: { block_id: 10, block_name: 'Block J', latitude: 3.072, longitude: 101.6095 },
};

// [bin_code, block, fill_percent, battery_percent, status]
type Row = [string, string, number, number, BinStatus];

const binData: Row[] = [
  // Blocks A-D: from the web team's sample data
  ['B01-1', 'A', 35, 90, 'ok'],
  ['B01-2', 'A', 92, 85, 'needs_collection'],
  ['B02-1', 'B', 65, 80, 'ok'],
  ['B02-2', 'B', 88, 10, 'needs_collection'],
  ['B03-1', 'C', 45, 92, 'ok'],
  ['B03-2', 'C', 20, 8, 'fault'],
  ['B04-1', 'D', 75, 90, 'ok'],
  ['B04-2', 'D', 95, 87, 'needs_collection'],

  // Blocks E-J: PLACEHOLDER values, replace with the real sample data
  ['B05-1', 'E', 30, 88, 'ok'],
  ['B05-2', 'E', 82, 76, 'needs_collection'],
  ['B06-1', 'F', 55, 91, 'ok'],
  ['B06-2', 'F', 15, 90, 'ok'],
  ['B07-1', 'G', 70, 84, 'ok'],
  ['B07-2', 'G', 40, 79, 'ok'],
  ['B08-1', 'H', 85, 72, 'needs_collection'],
  ['B08-2', 'H', 60, 88, 'ok'],
  ['B09-1', 'I', 25, 93, 'ok'],
  ['B09-2', 'I', 91, 81, 'needs_collection'],
  ['B10-1', 'J', 50, 85, 'ok'],
  ['B10-2', 'J', 10, 95, 'ok'],
];

export const mockBins: BackendBin[] = binData.map(
  ([code, block, fill, battery, status], i) => {
    const loc = blockLocations[block];
    return {
      id: i + 1,
      bin_code: code,
      sensor_id: `SENSOR-${code.slice(1)}`,
      block_id: loc.block_id,
      block_name: loc.block_name,
      latitude: loc.latitude,
      longitude: loc.longitude,
      empty_distance_cm: 100,
      fill_percent: fill,
      battery_percent: battery,
      status,
      last_reading_at: null,
    };
  }
);