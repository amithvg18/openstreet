'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Create custom HTML icons using emojis
const createAmbulanceIcon = () => L.divIcon({
  className: 'ambulance-marker',
  html: '<div style="background: white; border-radius: 50%; padding: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-size: 20px; display: flex; align-items: center; justify-content: center;">🚑</div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

const createTrafficLightIcon = (state: string) => {
  const colors = {
    'GREEN': '#10B981',
    'RED': '#EF4444', 
    'YELLOW': '#F59E0B',
    'NORMAL': '#6B7280'
  };
  
  return L.divIcon({
    className: 'traffic-light-marker',
    html: `<div style="background: ${colors[state as keyof typeof colors] || colors.NORMAL}; border-radius: 50%; padding: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.3); font-size: 16px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">🚦</div>`,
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
  const [pathCoordinates, setPathCoordinates] = useState<[number, number][]>([]);
  const [realTimeUpdates, setRealTimeUpdates] = useState<any[]>([]);
  const mapRef = useRef<L.Map | null>(null);

    const fetchAmbulances = useCallback(async () => {
    try {
      const response = await fetch('/api/ambulances');
      const data = await response.json();
      console.log('Fetched ambulances from database:', data.ambulances);
      
      if (data.ambulances) {
        // Filter ambulances that have valid coordinates
        const ambulancesWithCoords = data.ambulances.filter((amb: any) => 
          amb.current_latitude !== null && 
          amb.current_longitude !== null &&
          !isNaN(parseFloat(amb.current_latitude)) &&
          !isNaN(parseFloat(amb.current_longitude))
        );
        
        console.log('Ambulances with valid coordinates:', ambulancesWithCoords);
        setAmbulances(ambulancesWithCoords);
      }
    } catch (error) {
      console.error('Error fetching ambulances:', error);
    }
  }, []);

  // Fetch initial ambulances data and set up periodic refresh
  useEffect(() => {
    // Initial fetch
    fetchAmbulances();
    
    // Set up periodic refresh every 2 seconds to get latest database coordinates
    const refreshInterval = setInterval(() => {
      console.log('🔄 Refreshing ambulance data from database...');
      fetchAmbulances();
    }, 2000);

    return () => {
      clearInterval(refreshInterval);
    };
  }, [fetchAmbulances]);

  // Initialize WebSocket connection for real-time updates
  useEffect(() => {
    console.log('🔗 Initializing WebSocket connection...');
    const ws = new WebSocket(`ws://${window.location.hostname}:3000/ws?type=client`);

    ws.onopen = () => {
      console.log('� WebSocket connected to Emergency Traffic Control System');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('📡 WebSocket message received:', data);
        
        if (data.type === 'ambulance_location' || data.type === 'location_update') {
          console.log('🚑 Processing ambulance location update:', data);
          handleAmbulanceLocationUpdate(data);
        } else if (data.type === 'traffic_light_update') {
          console.log('🚦 Processing traffic light update:', data);
          handleTrafficLightUpdate(data);
        } else if (data.type === 'connected') {
          console.log('✅ Dashboard connected to server:', data.message);
        } else {
          console.log('📨 Other message type:', data.type, data);
        }
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error, event.data);
      }
    };

    ws.onclose = () => {
      console.log('� WebSocket disconnected - Real-time updates stopped');
    };

    ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
    };

    return () => {
      console.log('🔌 Closing WebSocket connection');
      ws.close();
    };
  }, []);

  const handleAmbulanceLocationUpdate = (data: any) => {
    const newPos: [number, number] = [data.latitude, data.longitude];
    
    console.log('🚑 Ambulance location update received:', data);
    
    // Add to path
    setPathCoordinates(prev => {
      const newPath = [...prev, newPos];
      // Keep only last 50 points to avoid memory issues
      return newPath.slice(-50);
    });

    // Refresh ambulance data from database to get latest coordinates
    fetchAmbulances();

    // Update ambulance position in real-time - handle both database IDs and test IDs
    setAmbulances(prev => {
      const updated = [...prev];
      
      // Try to find existing ambulance by various matching criteria
      let index = updated.findIndex(a => 
        a.id === data.ambulance_id || 
        a.id === 'test-amb-001' ||
        a.vehicle_number === data.ambulance_id ||
        a.vehicle_number === 'KA-01-EM-1234' || // Match our test ambulance
        (data.ambulance_id === 'KA-01-EM-1234' && a.vehicle_number.includes('1234'))
      );
      
      if (index >= 0) {
        // Update existing ambulance
        updated[index] = {
          ...updated[index],
          current_latitude: data.latitude,
          current_longitude: data.longitude,
          status: 'emergency'
        };
        console.log('📍 Updated existing ambulance position:', updated[index]);
      } else {
        // Create new ambulance entry for real-time tracking
        const newAmbulance = {
          id: data.ambulance_id || 'live-ambulance-1',
          vehicle_number: data.ambulance_id || 'LIVE-AMBULANCE',
          current_latitude: data.latitude,
          current_longitude: data.longitude,
          status: 'emergency',
          last_update: new Date().toISOString(),
          created_at: new Date().toISOString()
        };
        updated.push(newAmbulance);
        console.log('🆕 Created new ambulance entry:', newAmbulance);
      }
      
      return updated;
    });

    // Add to real-time updates log
    setRealTimeUpdates(prev => [
      ...prev.slice(-10), // Keep last 10 updates
      {
        timestamp: new Date().toLocaleTimeString(),
        type: 'location',
        message: `Ambulance ${data.ambulance_id} at ${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}`,
        data
      }
    ]);
  };

  const handleTrafficLightUpdate = (data: any) => {
    setRealTimeUpdates(prev => [
      ...prev.slice(-10),
      {
        timestamp: new Date().toLocaleTimeString(),
        type: 'traffic_light',
        message: `Traffic light ${data.esp32_id}: ${data.command}`,
        data
      }
    ]);
  };

  return (
    <div className="relative">
      <MapContainer
        center={[12.9716, 77.5946]} // Bangalore center
        zoom={14}
        style={{ height: '500px', width: '100%' }}
        ref={(map) => { mapRef.current = map; }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        
        {/* Traffic Lights with proximity radius */}
        {trafficLights.map((light) => (
          <div key={light.id}>
            <Marker
              position={[light.latitude, light.longitude]}
              icon={createTrafficLightIcon(light.current_state)}
            >
              <Popup>
                <div className="font-semibold">{light.name}</div>
                <div className="text-sm">Status: <span className={`font-bold ${light.current_state === 'GREEN' ? 'text-green-600' : 'text-red-600'}`}>{light.current_state}</span></div>
                <div className="text-xs text-gray-500">ESP32: {light.esp32_id}</div>
              </Popup>
            </Marker>
            
            {/* Show proximity radius */}
            <Circle
              center={[light.latitude, light.longitude]}
              radius={light.proximity_radius || 100}
              color={light.current_state === 'GREEN' ? '#10B981' : '#EF4444'}
              fillOpacity={0.1}
              weight={2}
            />
          </div>
        ))}

        {/* Ambulance Path */}
        {pathCoordinates.length > 1 && (
          <Polyline 
            positions={pathCoordinates}
            color="#ff3b30"
            weight={4}
            opacity={0.8}
            dashArray="10, 5"
          />
        )}

        {/* Active Ambulances */}
        {ambulances.map((ambulance) => {
          console.log('🔍 Rendering ambulance:', ambulance);
          
          if (!ambulance.current_latitude || !ambulance.current_longitude) {
            console.log('⚠️ Ambulance missing coordinates:', ambulance);
            return null;
          }
          
          console.log('✅ Ambulance has coordinates, creating marker:', {
            id: ambulance.id,
            position: [ambulance.current_latitude, ambulance.current_longitude],
            status: ambulance.status
          });
          
          return (
            <Marker 
              key={ambulance.id}
              position={[ambulance.current_latitude, ambulance.current_longitude]} 
              icon={createAmbulanceIcon()}
            >
              <Popup>
                <div className="font-semibold">🚑 {ambulance.vehicle_number}</div>
                <div className="text-sm">Status: <span className={`font-bold ${ambulance.status === 'emergency' ? 'text-red-600' : 'text-green-600'}`}>{ambulance.status.toUpperCase()}</span></div>
                <div className="text-xs text-gray-500">
                  Location: {ambulance.current_latitude.toFixed(4)}, {ambulance.current_longitude.toFixed(4)}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Real-time Updates Panel */}
      {realTimeUpdates.length > 0 && (
        <div className="absolute top-4 right-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg max-w-xs">
          <h3 className="font-bold text-sm mb-2">🔴 Live Updates</h3>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {realTimeUpdates.slice(-5).map((update, index) => (
              <div key={index} className="text-xs">
                <span className="text-gray-500">{update.timestamp}</span>
                <div className={`font-medium ${update.type === 'location' ? 'text-blue-600' : 'text-orange-600'}`}>
                  {update.message}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Debug: Ambulance State */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg max-w-md">
        <h3 className="font-bold text-sm mb-2">🚑 Ambulance Debug</h3>
        <div className="text-xs space-y-1">
          <div>Total ambulances: {ambulances.length}</div>
          <div>Path points: {pathCoordinates.length}</div>
          {ambulances.map((ambulance, index) => (
            <div key={index} className="border-t pt-1">
              <div>ID: {ambulance.id}</div>
              <div>Vehicle: {ambulance.vehicle_number}</div>
              <div>Status: {ambulance.status}</div>
              <div>Coords: {ambulance.current_latitude?.toFixed(4) || 'N/A'}, {ambulance.current_longitude?.toFixed(4) || 'N/A'}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
