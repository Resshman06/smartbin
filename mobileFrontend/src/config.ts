export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';
export const API_KEY = process.env.EXPO_PUBLIC_API_KEY ?? '';
export const API_TIMEOUT_MS = 5000;

// true = always use demo data (same idea as VITE_USE_MOCK on the web side)
export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === 'true';

// Shows the "Showing demo data" / connection message. Keep it off for demos.
export const SHOW_DATA_BANNER = process.env.EXPO_PUBLIC_SHOW_DATA_BANNER === 'true';

// Same idea as FILL_ALERT_THRESHOLD in the backend .env
export const FILL_ALERT_THRESHOLD = 80;

// Same default depot as the backend .env.example
export const DEPOT_LAT = 3.0738;
export const DEPOT_LNG = 101.6065;

// Demo value until the backend defines a pickup schedule
export const SCHEDULED_PICKUP_TIME = '08:00';

// Placeholder until we add driver login
export const DEFAULT_DRIVER_NAME = process.env.EXPO_PUBLIC_DRIVER_NAME ?? 'Driver 1';