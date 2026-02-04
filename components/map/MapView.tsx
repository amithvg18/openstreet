'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RoutingMachine } from './RoutingMachine';

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Kerala SH1 Route waypoints through junctions - Road-snapped coordinates
const PUTHUPPALLY_START: [number, number] = [9.5669, 76.5885];
const COLLECTORATE: [number, number] = [9.5912, 76.5208];
const KIDANGOOR_JUNCTION: [number, number] = [9.6839, 76.6109];
const PALA_GATE: [number, number] = [9.6897, 76.6331];
const HOSPITAL_END: [number, number] = [9.5916, 76.5221];

// Create custom HTML icons using emojis
const createAmbulanceIcon = () => L.divIcon({
  className: 'ambulance-marker',
  html: '<div style="background: white; border-radius: 50%; padding: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.4); font-size: 20px; display: flex; align-items: center; justify-content: center; animation: pulse 2s infinite;">🚑</div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

const createTrafficLightIcon = (state: string) => {
  const colors: Record<string, string> = {
    'GREEN': '#10B981',
    'RED': '#EF4444', 
    'YELLOW': '#F59E0B',
    'NORMAL': '#6B7280'
  };
  
  return L.divIcon({
    className: 'traffic-light-marker',
    html: `<div style="background: ${colors[state] || colors.NORMAL}; border-radius: 50%; padding: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.4); font-size: 16px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">🚦</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14]
  });
};

interface TrafficLight {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  current_state: string;
  esp32_id: string;
  proximity_radius?: number;
}

interface Ambulance {
  id: string;
  vehicle_number: string;
  current_latitude?: number;
  current_longitude?: number;
  status: string;
}

interface MapViewProps {
  trafficLights: TrafficLight[];
}

export function MapView({ trafficLights }: MapViewProps) {
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [ambulance01Position, setAmbulance01Position] = useState<[number, number] | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Fetch ambulances from API with latest coordinates
  const fetchAmbulances = useCallback(async () => {
    try {
      const response = await fetch('/api/ambulances');
      const data = await response.json();
      
      if (data.ambulances) {
        // Filter ambulances with valid coordinates
        const ambulancesWithCoords = data.ambulances.filter((amb: any) => 
          amb.current_latitude !== null && 
          amb.current_longitude !== null &&
          !isNaN(parseFloat(amb.current_latitude)) &&
          !isNaN(parseFloat(amb.current_longitude))
        );
        
        setAmbulances(ambulancesWithCoords);

        // Find Ambulance-01 and update its position for routing
        const amb01 = ambulancesWithCoords.find((amb: any) => 
          amb.vehicle_number === 'Ambulance-01'
        );
        
        if (amb01 && amb01.current_latitude && amb01.current_longitude) {
          setAmbulance01Position([
            parseFloat(amb01.current_latitude),
            parseFloat(amb01.current_longitude)
          ]);
        }
      }
    } catch (error) {
      console.error('❌ Error fetching ambulances:', error);
    }
  }, []);

  // Initial load and periodic refresh
  useEffect(() => {
    fetchAmbulances();
    
    // Refresh ambulance data every 2 seconds (matches backend polling interval)
    const refreshInterval = setInterval(() => {
      fetchAmbulances();
    }, 2000);

    return () => clearInterval(refreshInterval);
  }, [fetchAmbulances]);

  // Initialize WebSocket for real-time traffic light updates
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:${window.location.port || (protocol === 'wss:' ? 443 : 80)}/ws?type=client`;
    
    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      setWsConnected(true);
      console.log('🔗 WebSocket connected to Trafcon 360');
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'ambulance_location' || data.type === 'location_update') {
          console.log('📡 Real-time ambulance location:', data);
          // Ambulance location is handled by API polling above
        } else if (data.type === 'traffic_light_update') {
          console.log('🚦 Traffic light state updated:', data);
        }
      } catch (error) {
        console.error('❌ WebSocket parse error:', error);
      }
    };

    wsRef.current.onclose = () => {
      setWsConnected(false);
      console.log('🔌 WebSocket disconnected');
    };

    wsRef.current.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
    };

    return () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Connection Status Indicator */}
      <div className="absolute top-4 right-4 z-10 bg-white rounded-lg shadow-md p-3">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${wsConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-sm font-medium">
            {wsConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      <MapContainer
        center={[9.6643, 76.6360]}
        zoom={14}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Dynamic Road-Following Route using Leaflet Routing Machine */}
        {ambulance01Position && (
          <RoutingMachine
            startCoords={ambulance01Position}
            waypoints={[COLLECTORATE, KIDANGOOR_JUNCTION, PALA_GATE]}
            endCoords={HOSPITAL_END}
          />
        )}

        {/* Junction Markers */}
        <Marker
          position={PALA_GATE}
          icon={L.divIcon({
            className: 'junction-marker',
            html: `<div style="background: #3B82F6; border-radius: 50%; padding: 8px; font-size: 12px; color: white; font-weight: bold; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">1</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
          })}
        >
          <Popup>Pala Gate</Popup>
        </Marker>

        <Marker
          position={KIDANGOOR_JUNCTION}
          icon={L.divIcon({
            className: 'junction-marker',
            html: `<div style="background: #3B82F6; border-radius: 50%; padding: 8px; font-size: 12px; color: white; font-weight: bold; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">2</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -14]
          })}
        >
          <Popup>Kidangoor Junction</Popup>
        </Marker>

        <Marker
          position={HOSPITAL_END}
          icon={L.divIcon({
            className: 'hospital-marker',
            html: `<div style="background: #EF4444; border-radius: 50%; padding: 8px; font-size: 16px; color: white; font-weight: bold; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">🏥</div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            popupAnchor: [0, -16]
          })}
        >
          <Popup>Hospital Destination</Popup>
        </Marker>

        {/* Traffic Light Markers with Proximity Circles */}
        {trafficLights.map(light => {
          const radius = (light.proximity_radius || 1000) / 1000; // Convert meters to km for display
          return (
            <div key={light.id}>
              {/* Proximity Radius Circle (1km) */}
              <Circle
                center={[light.latitude, light.longitude]}
                radius={(light.proximity_radius || 1000)}
                pathOptions={{
                  color: light.current_state === 'GREEN' ? '#10B981' : '#9CA3AF',
                  weight: 2,
                  opacity: 0.2,
                  fillOpacity: 0.05,
                  dashArray: '5, 5'
                }}
              />

              {/* Traffic Light Marker */}
              <Marker
                position={[light.latitude, light.longitude]}
                icon={createTrafficLightIcon(light.current_state)}
              >
                <Popup>
                  <div className="text-center">
                    <p className="font-bold">{light.name}</p>
                    <p className="text-sm text-gray-600">Status: <span className={`font-semibold ${
                      light.current_state === 'GREEN' ? 'text-green-600' :
                      light.current_state === 'RED' ? 'text-red-600' :
                      light.current_state === 'YELLOW' ? 'text-yellow-600' :
                      'text-gray-600'
                    }`}>{light.current_state}</span></p>
                    <p className="text-xs text-gray-500 mt-1">{light.esp32_id}</p>
                    <p className="text-xs text-gray-500">Radius: {radius.toFixed(2)} km</p>
                  </div>
                </Popup>
              </Marker>
            </div>
          );
        })}

        {/* Ambulance Markers - Real-time Position */}
        {ambulances.map(ambulance => {
          if (!ambulance.current_latitude || !ambulance.current_longitude) return null;
          
          return (
            <Marker
              key={ambulance.id}
              position={[ambulance.current_latitude, ambulance.current_longitude]}
              icon={createAmbulanceIcon()}
            >
              <Popup>
                <div className="text-center">
                  <p className="font-bold text-red-600">{ambulance.vehicle_number}</p>
                  <p className="text-sm text-gray-600">
                    Status: <span className={`font-semibold ${ambulance.status === 'active' ? 'text-green-600' : 'text-gray-600'}`}>
                      {ambulance.status}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Lat: {ambulance.current_latitude.toFixed(4)}
                  </p>
                  <p className="text-xs text-gray-500">
                    Lon: {ambulance.current_longitude.toFixed(4)}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
      `}</style>
    </div>
  );
}
