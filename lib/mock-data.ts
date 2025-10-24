export const MOCK_TRAFFIC_LIGHTS = [
  {
    id: 'tl-001',
    name: 'MG Road Signal',
    latitude: 12.9716,
    longitude: 77.5946,
    esp32_id: 'ESP32-001',
    proximity_radius: 100,
    current_state: 'NORMAL'
  },
  {
    id: 'tl-002',
    name: 'Brigade Road Signal',
    latitude: 12.9719,
    longitude: 77.6068,
    esp32_id: 'ESP32-002',
    proximity_radius: 100,
    current_state: 'NORMAL'
  },
  {
    id: 'tl-003',
    name: 'Residency Road Signal',
    latitude: 12.9697,
    longitude: 77.6099,
    esp32_id: 'ESP32-003',
    proximity_radius: 100,
    current_state: 'NORMAL'
  }
];

export const MOCK_ROUTE = [
  { latitude: 12.9715, longitude: 77.5940 }, // Start point
  { latitude: 12.9716, longitude: 77.5946 }, // Near TL-001
  { latitude: 12.9717, longitude: 77.6020 }, // Midpoint
  { latitude: 12.9719, longitude: 77.6068 }, // Near TL-002
  { latitude: 12.9697, longitude: 77.6099 }, // Near TL-003
  { latitude: 12.9695, longitude: 77.6105 }  // End point
];

export const MOCK_AMBULANCE = {
  id: 'amb-001',
  vehicle_number: 'KA-01-EM-1234',
  status: 'active'
};
