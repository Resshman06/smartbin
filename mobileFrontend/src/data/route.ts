export type RouteBin = {
  id: string;
  name: string;
  fill: number;
};

export type RouteStop = {
  order: number;
  block: string;
  lat: number;
  lng: number;
  bins: RouteBin[]; // one stop can have 2 bins
};

export type RoutePlan = {
  totalDistanceKm: number; // straight-line distance from the backend
  stops: RouteStop[];
};

// Sample route. Replace with the real API once the backend endpoints are ready.
// The coordinates here are made up, only for testing.
export const mockRoute: RoutePlan = {
  totalDistanceKm: 3.4,
  stops: [
    {
      order: 1,
      block: 'Block B',
      lat: 3.1412,
      lng: 101.6865,
      bins: [{ id: '1', name: 'Block B - Bin 1', fill: 92 }],
    },
    {
      order: 2,
      block: 'Block A',
      lat: 3.145,
      lng: 101.692,
      bins: [{ id: '2', name: 'Block A - Bin 1', fill: 85 }],
    },
  ],
};