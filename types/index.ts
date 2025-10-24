export interface TrafficLight {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  current_state: string;
  esp32_id: string;
  proximity_radius: number;
}

export interface AmbulanceLocation {
  latitude: number;
  longitude: number;
  ambulance_id: string;
  speed?: number;
}
