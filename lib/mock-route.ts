export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: number;
}

// Mumbai route example - from Mulund to Sion Hospital
const MOCK_TRAFFIC_LIGHTS = [
  {
    id: 'tl-001',
    name: 'Mulund Junction',
    latitude: 19.1765,
    longitude: 72.9573,
    proximity_radius: 100
  },
  {
    id: 'tl-002',
    name: 'Bhandup Signal',
    latitude: 19.1548,
    longitude: 72.9385,
    proximity_radius: 100
  },
  {
    id: 'tl-003',
    name: 'Vikhroli Signal',
    latitude: 19.1298,
    longitude: 72.9272,
    proximity_radius: 100
  },
  {
    id: 'tl-004',
    name: 'Sion Junction',
    latitude: 19.0379,
    longitude: 72.8593,
    proximity_radius: 100
  }
];

const ROUTE_POINTS = [
  { latitude: 19.1772, longitude: 72.9578 }, // Start: Mulund
  { latitude: 19.1765, longitude: 72.9573 }, // Traffic Light 1
  { latitude: 19.1548, longitude: 72.9385 }, // Traffic Light 2
  { latitude: 19.1298, longitude: 72.9272 }, // Traffic Light 3
  { latitude: 19.0379, longitude: 72.8593 }, // Traffic Light 4
  { latitude: 19.0375, longitude: 72.8590 }  // End: Sion Hospital
];

export function generateRoutePoints(): RoutePoint[] {
  const points: RoutePoint[] = [];
  const startTime = Date.now();
  const timeGap = 5000; // 5 seconds between points

  ROUTE_POINTS.forEach((point, index) => {
    points.push({
      ...point,
      timestamp: startTime + (index * timeGap)
    });
  });

  return points;
}

export { MOCK_TRAFFIC_LIGHTS };
