export interface Ambulance {
  id: string;
  vehicle_number: string;
  status: 'active' | 'inactive' | 'emergency';
  current_latitude: number | null;
  current_longitude: number | null;
  last_update: string;
  created_at: string;
}

export interface TrafficLight {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  esp32_id: string;
  current_state: 'RED' | 'YELLOW' | 'GREEN' | 'NORMAL';
  proximity_radius: number;
  created_at: string;
}

export interface TrackingLog {
  id: string;
  ambulance_id: string;
  latitude: number;
  longitude: number;
  speed: number;
  timestamp: string;
}

export interface ControlEvent {
  id: string;
  traffic_light_id: string;
  ambulance_id: string;
  command: 'GREEN' | 'NORMAL';
  distance: number;
  timestamp: string;
}

export interface GPSData {
  ambulance_id: string;
  latitude: number;
  longitude: number;
  speed?: number;
  timestamp?: string;
}

export interface ESP32Command {
  command: 'GREEN' | 'NORMAL';
  priority?: 'ambulance';
  traffic_light_id: string;
}
