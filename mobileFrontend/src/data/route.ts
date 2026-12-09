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

// A stop (or part of it) the driver removed from the route, with the reason
export type RemovedStop = {
  block: string;
  bins: string[];
  reason: string;
  at: string; // ISO time
};