const blockLocations = {
  A: { block_id: 1, block_name: "Block A", latitude: 3.0738, longitude: 101.6065 },
  B: { block_id: 2, block_name: "Block B", latitude: 3.0745, longitude: 101.6072 },
  C: { block_id: 3, block_name: "Block C", latitude: 3.0752, longitude: 101.6058 },
  D: { block_id: 4, block_name: "Block D", latitude: 3.0729, longitude: 101.6080 },
  E: { block_id: 5, block_name: "Block E", latitude: 3.0760, longitude: 101.6075 },
  F: { block_id: 6, block_name: "Block F", latitude: 3.0718, longitude: 101.6050 },
  G: { block_id: 7, block_name: "Block G", latitude: 3.0770, longitude: 101.6060 },
  H: { block_id: 8, block_name: "Block H", latitude: 3.0708, longitude: 101.6070 },
  I: { block_id: 9, block_name: "Block I", latitude: 3.0755, longitude: 101.6090 },
  J: { block_id: 10, block_name: "Block J", latitude: 3.0720, longitude: 101.6095 },
};

const binData = [
  // Block A
  ["B01-1", "A", 35, 90, "ok"],
  ["B01-2", "A", 92, 85, "needs_collection"],

  // Block B
  ["B02-1", "B", 65, 80, "ok"],
  ["B02-2", "B", 88, 10, "needs_collection"],

  // Block C
  ["B03-1", "C", 45, 92, "ok"],
  ["B03-2", "C", 20, 8, "fault"],

  // Block D
  ["B04-1", "D", 75, 90, "ok"],
  ["B04-2", "D", 95, 87, "needs_collection"],

  // Block E
  ["B05-1", "E", 55, 80, "ok"],
  ["B05-2", "E", 90, 88, "needs_collection"],

  // Block F
  ["B06-1", "F", 50, 90, "ok"],
  ["B06-2", "F", 15, 5, "fault"],

  // Block G
  ["B07-1", "G", 82, 85, "ok"],
  ["B07-2", "G", 68, 90, "ok"],

  // Block H
  ["B08-1", "H", 42, 92, "ok"],
  ["B08-2", "H", 30, 95, "ok"],

  // Block I
  ["B09-1", "I", 78, 85, "ok"],
  ["B09-2", "I", 25, 90, "ok"],

  // Block J
  ["B10-1", "J", 60, 88, "ok"],
  ["B10-2", "J", 40, 95, "ok"],
];


export const mockBins = binData.map((item, index) => {
  const [bin_code, block, fill_percent, battery_percent, status] = item;
  const location = blockLocations[block];

  return {
    id: index + 1,
    bin_code,
    sensor_id: `SENSOR-${String(index + 1).padStart(3, "0")}`,
    block_id: location.block_id,
    block_name: location.block_name,
    latitude: location.latitude,
    longitude: location.longitude,
    empty_distance_cm: 100,
    fill_percent,
    battery_percent,
    status,
    last_reading_at: "2026-12-03 09:30:00",
  };
});

// Sensor readings
// Distance is based on: fill percentage = (100 - distance) / 100 * 100
export const mockReadings = [
  { id: 1, bin_id: 2, distance_cm: 8, fill_percent: 92, battery_percent: 85, recorded_at: "2026-12-03 09:30:00" },
  { id: 2, bin_id: 2, distance_cm: 7, fill_percent: 93, battery_percent: 85, recorded_at: "2026-12-03 09:25:00" },
  { id: 3, bin_id: 2, distance_cm: 9, fill_percent: 91, battery_percent: 85, recorded_at: "2026-12-03 09:20:00" },

  { id: 4, bin_id: 5, distance_cm: 12, fill_percent: 88, battery_percent: 10, recorded_at: "2026-12-03 09:30:00" },
  { id: 5, bin_id: 5, distance_cm: 11, fill_percent: 89, battery_percent: 10, recorded_at: "2026-12-03 09:25:00" },
  { id: 6, bin_id: 5, distance_cm: 13, fill_percent: 87, battery_percent: 10, recorded_at: "2026-12-03 09:20:00" },

  { id: 7, bin_id: 11, distance_cm: 5, fill_percent: 95, battery_percent: 87, recorded_at: "2026-12-03 09:30:00" },
  { id: 8, bin_id: 11, distance_cm: 4, fill_percent: 96, battery_percent: 87, recorded_at: "2026-12-03 09:25:00" },
  { id: 9, bin_id: 11, distance_cm: 6, fill_percent: 94, battery_percent: 87, recorded_at: "2026-12-03 09:20:00" },

  { id: 10, bin_id: 15, distance_cm: 10, fill_percent: 90, battery_percent: 88, recorded_at: "2026-12-03 09:30:00" },
  { id: 11, bin_id: 15, distance_cm: 9, fill_percent: 91, battery_percent: 88, recorded_at: "2026-12-03 09:25:00" },
  { id: 12, bin_id: 15, distance_cm: 11, fill_percent: 89, battery_percent: 88, recorded_at: "2026-12-03 09:20:00" },
];

// Alerts
export const mockAlerts = [
  {
    id: 1,
    bin_id: 2,
    bin_code: "B01-2",
    type: "overflow_risk",
    message: "Bin B01-2 is 92% full - collection needed",
    is_resolved: false,
    created_at: "2026-12-03 09:30:00",
  },
  {
    id: 2,
    bin_id: 5,
    bin_code: "B02-2",
    type: "low_battery",
    message: "Sensor battery for bin B02-2 is 10%",
    is_resolved: false,
    created_at: "2026-12-03 09:15:00",
  },
  {
    id: 3,
    bin_id: 11,
    bin_code: "B04-2",
    type: "overflow_risk",
    message: "Bin B04-2 is 95% full - collection needed",
    is_resolved: false,
    created_at: "2026-12-03 08:45:00",
  },
  {
    id: 4,
    bin_id: 17,
    bin_code: "B06-2",
    type: "low_battery",
    message: "Sensor battery for bin B06-2 is 5%",
    is_resolved: false,
    created_at: "2026-12-03 08:20:00",
  },
  {
    id: 5,
    bin_id: 15,
    bin_code: "B05-3",
    type: "overflow_risk",
    message: "Bin B05-3 is 90% full - collection needed",
    is_resolved: false,
    created_at: "2026-12-03 08:00:00",
  },
];

// Collection records
export const mockCollections = [
  {
    id: 1,
    bin_id: 1,
    driver_name: "John",
    fill_before: 75,
    collected_at: "2026-12-03 09:00:00",
  },
  {
    id: 2,
    bin_id: 4,
    driver_name: "David",
    fill_before: 82,
    collected_at: "2026-12-03 08:30:00",
  },
  {
    id: 3,
    bin_id: 10,
    driver_name: "Michael",
    fill_before: 90,
    collected_at: "2026-12-02 16:15:00",
  },
  {
    id: 4,
    bin_id: 13,
    driver_name: "Alex",
    fill_before: 78,
    collected_at: "2026-12-02 15:45:00",
  },
  {
    id: 5,
    bin_id: 16,
    driver_name: "Daniel",
    fill_before: 85,
    collected_at: "2026-12-02 14:30:00",
  },
];
