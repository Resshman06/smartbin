import { Linking, Platform } from 'react-native';

export type NavOption = { key: string; label: string; url: string };

type Candidate = {
  key: string;
  label: string;
  probe: string; // only used to check whether the app is installed
  url: (lat: number, lng: number) => string;
};

const googleMaps: Candidate = {
  key: 'google',
  label: 'Google Maps',
  probe: Platform.OS === 'ios' ? 'comgooglemaps://' : 'google.navigation:q=0,0',
  url: (lat, lng) =>
    Platform.OS === 'ios'
      ? `comgooglemaps://?daddr=${lat},${lng}&directionsmode=driving`
      : `google.navigation:q=${lat},${lng}&mode=d`,
};

const waze: Candidate = {
  key: 'waze',
  label: 'Waze',
  probe: 'waze://',
  url: (lat, lng) => `waze://?ll=${lat},${lng}&navigate=yes`,
};

const appleMaps: Candidate = {
  key: 'apple',
  label: 'Apple Maps',
  probe: 'maps://',
  url: (lat, lng) => `maps://?daddr=${lat},${lng}&dirflg=d`,
};

const candidates: Candidate[] =
  Platform.OS === 'ios' ? [googleMaps, waze, appleMaps] : [googleMaps, waze];

// Returns the navigation apps found on this phone.
// If none are found, falls back to Google Maps in the browser.
export async function getNavOptions(lat: number, lng: number): Promise<NavOption[]> {
  const found = await Promise.all(
    candidates.map(async (c): Promise<NavOption | null> => {
      try {
        const installed = await Linking.canOpenURL(c.probe);
        return installed ? { key: c.key, label: c.label, url: c.url(lat, lng) } : null;
      } catch {
        return null;
      }
    })
  );

  const apps = found.filter((o): o is NavOption => o !== null);
  if (apps.length > 0) return apps;

  return [
    {
      key: 'browser',
      label: 'Open in browser',
      url: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`,
    },
  ];
}