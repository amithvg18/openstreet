'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase-client';
import { Ambulance } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrafficLightUI } from '@/components/ui/traffic-light';
import { useToast } from '@/hooks/use-toast';
import { Activity, Map as MapIcon, Settings, Wifi, WifiOff } from 'lucide-react';
import StatisticsPanel from '@/components/dashboard/StatisticsPanel';
import ActivityFeed from '@/components/dashboard/ActivityFeed';
import WebSocketStatus from '@/components/dashboard/WebSocketStatus';
import UserMenu from '@/components/dashboard/UserMenu';

const MapView = dynamic(
  () => import('@/components/map/MapView').then(mod => mod.MapView),
  { ssr: false }
);

interface TrafficLight {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  current_state: string;
  esp32_id: string;
  proximity_radius: number;
}

export default function HomePage() {
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [trafficLights, setTrafficLights] = useState<TrafficLight[]>([]);
  const [connectedESP32s, setConnectedESP32s] = useState<string[]>([]);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [activities, setActivities] = useState<Array<{
    id: string;
    type: 'ambulance_update' | 'light_change' | 'emergency_alert' | 'esp32_connected' | 'esp32_disconnected';
    message: string;
    timestamp: string;
    severity?: 'info' | 'warning' | 'critical';
  }>>([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState<{
    ambulance_id: string;
    vehicle_number: string;
    nearby_lights: Array<{
      id: string;
      name: string;
      esp32_id: string;
      distance: number;
      state: string;
    }>;
    timestamp: string;
  }[]>([]);
  const [realTimeStats, setRealTimeStats] = useState({
    totalUpdates: 0,
    lastUpdate: null as string | null,
    activeAmbulances: 0,
    lightsControlled: 0
  });
  const { toast } = useToast();

  // Helper function to add activity
  const addActivity = (type: any, message: string, severity?: 'info' | 'warning' | 'critical') => {
    setActivities(prev => [
      {
        id: `${Date.now()}-${Math.random()}`,
        type,
        message,
        timestamp: new Date().toISOString(),
        severity
      },
      ...prev.slice(0, 49) // Keep last 50 activities
    ]);
  };

  // Function to calculate distance between two coordinates
  const calculateDistance = (coord1: { latitude: number; longitude: number }, coord2: { latitude: number; longitude: number }) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = coord1.latitude * Math.PI/180;
    const φ2 = coord2.latitude * Math.PI/180;
    const Δφ = (coord2.latitude - coord1.latitude) * Math.PI/180;
    const Δλ = (coord2.longitude - coord1.longitude) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  // Function to check ambulance proximity and generate alerts
  const checkAmbulanceProximity = () => {
    console.log('🔍 Checking ambulance proximity...');
    console.log('📍 Ambulances:', ambulances.length, ambulances.map(a => ({
      id: a.id,
      vehicle: a.vehicle_number,
      lat: a.current_latitude,
      lng: a.current_longitude,
      hasCoords: !!(a.current_latitude && a.current_longitude)
    })));
    console.log('🚦 Traffic lights:', trafficLights.length, trafficLights.map(t => ({
      id: t.id,
      name: t.name,
      lat: t.latitude,
      lng: t.longitude
    })));

    const newAlerts: typeof emergencyAlerts = [];
    const PROXIMITY_THRESHOLD = 1000; // 1 kilometer

    ambulances.forEach(ambulance => {
      if (ambulance.current_latitude && ambulance.current_longitude) {
        console.log(`🚑 Checking ${ambulance.vehicle_number} at ${ambulance.current_latitude}, ${ambulance.current_longitude}`);
        
        const nearbyLights = trafficLights.filter(light => {
          const distance = calculateDistance(
            { latitude: ambulance.current_latitude!, longitude: ambulance.current_longitude! },
            { latitude: light.latitude, longitude: light.longitude }
          );
          console.log(`   📏 Distance to ${light.name}: ${distance.toFixed(0)}m`);
          return distance <= PROXIMITY_THRESHOLD;
        });

        console.log(`   🎯 Found ${nearbyLights.length} nearby lights for ${ambulance.vehicle_number}`);

        if (nearbyLights.length > 0) {
          const alert = {
            ambulance_id: ambulance.id,
            vehicle_number: ambulance.vehicle_number,
            nearby_lights: nearbyLights.map(light => ({
              id: light.id,
              name: light.name,
              esp32_id: light.esp32_id,
              distance: calculateDistance(
                { latitude: ambulance.current_latitude!, longitude: ambulance.current_longitude! },
                { latitude: light.latitude, longitude: light.longitude }
              ),
              state: 'EMERGENCY'
            })),
            timestamp: new Date().toISOString()
          };
          newAlerts.push(alert);
          console.log(`🚨 CREATING ALERT for ${ambulance.vehicle_number}:`, alert);
        }
      } else {
        console.log(`⚠️ ${ambulance.vehicle_number} has no coordinates`);
      }
    });

    console.log(`📊 Total new alerts: ${newAlerts.length}`);

    // Update alerts and show toast notifications for new alerts
    if (newAlerts.length > 0) {
      console.log('🚨 SETTING EMERGENCY ALERTS!');
      setEmergencyAlerts(prev => {
        const existingAlertIds = prev.map(a => a.ambulance_id);
        const newUniqueAlerts = newAlerts.filter(alert => !existingAlertIds.includes(alert.ambulance_id));
        
        // Show toast for new alerts
        newUniqueAlerts.forEach(alert => {
          console.log(`🚨 SHOWING TOAST for ${alert.vehicle_number}`);
          toast({
            title: "🚨 EMERGENCY ALERT",
            description: `Ambulance ${alert.vehicle_number} is within 1km of ${alert.nearby_lights.length} traffic light(s)`,
            duration: 10000,
          });
          addActivity('emergency_alert', `Emergency: ${alert.vehicle_number} within 1km of ${alert.nearby_lights.length} traffic light(s)`, 'critical');
        });

        // Keep only recent alerts (last 10 seconds)
        const recentAlerts = [...newAlerts, ...prev].filter(alert => 
          Date.now() - new Date(alert.timestamp).getTime() < 10000
        );
        
        console.log('📝 Updated alerts:', recentAlerts);
        return recentAlerts.slice(0, 10); // Keep max 10 alerts
      });
    } else {
      console.log('✅ No alerts to set');
      // Don't clear alerts immediately for debugging
      // setEmergencyAlerts([]);
    }
  };

  useEffect(() => {
    fetchAmbulances();
    fetchTrafficLights();

    // Set up WebSocket connection
    const websocket = new WebSocket(`ws://${window.location.hostname}:3000/ws?type=client`);
    
    websocket.onopen = () => {
      console.log('WebSocket connected');
      setWsConnected(true);
      setWs(websocket);
      addActivity('esp32_connected', 'Dashboard connected to server', 'info');
    };

    websocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message:', data);

        if (data.type === 'connected') {
          setConnectedESP32s(data.connected_esp32s || []);
        } else if (data.type === 'esp32_status') {
          addActivity('ambulance_update', `ESP32 ${data.esp32_id} sent status update`, 'info');
          setRealTimeStats(prev => ({
            ...prev,
            totalUpdates: prev.totalUpdates + 1,
            lastUpdate: new Date().toISOString()
          }));
        } else if (data.type === 'traffic_light_update') {
          addActivity('light_change', `Traffic light ${data.esp32_id} changed to ${data.command}`, 'warning');
        } else if (data.type === 'esp32_disconnected') {
          setConnectedESP32s(prev => prev.filter(id => id !== data.esp32_id));
          addActivity('esp32_disconnected', `ESP32 ${data.esp32_id} disconnected`, 'warning');
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      setWsConnected(false);
      setWs(null);
      addActivity('esp32_disconnected', 'Dashboard disconnected from server', 'warning');
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    const ambulanceRefreshInterval = setInterval(() => {
      fetchAmbulances();
    }, 3000);

    // Fetch traffic lights more frequently to catch rapid state changes
    const trafficLightRefreshInterval = setInterval(() => {
      fetchTrafficLights();
    }, 2000); // Check every 2 seconds to match backend polling

    const interval = setInterval(() => {
      fetchAmbulances();
      fetchTrafficLights();
    }, 10000);

    return () => {
      clearInterval(interval);
      clearInterval(ambulanceRefreshInterval);
      clearInterval(trafficLightRefreshInterval);
      if (websocket.readyState === WebSocket.OPEN) {
        websocket.close();
      }
    };
  }, []);

  // Periodically check ambulance proximity to traffic lights
  useEffect(() => {
    const proximityCheckInterval = setInterval(() => {
      checkAmbulanceProximity();
    }, 2000); // Check every 2 seconds

    return () => clearInterval(proximityCheckInterval);
  }, [ambulances, trafficLights]);

  const fetchAmbulances = async () => {
    try {
      const response = await fetch('/api/ambulances');
      const data = await response.json();
      if (data.ambulances) {
        const activeAmbulances = data.ambulances.filter((amb: any) => 
          amb.current_latitude !== null && amb.current_longitude !== null
        ).length;
        
        setRealTimeStats(prev => ({
          ...prev,
          activeAmbulances: activeAmbulances,
          lastUpdate: new Date().toISOString()
        }));
        
        setAmbulances(data.ambulances);
      }
    } catch (error) {
      console.error('Error fetching ambulances:', error);
    }
  };

  const fetchTrafficLights = async () => {
    try {
      const response = await fetch('/api/traffic-lights');
      const data = await response.json();
      if (data.traffic_lights) {
        console.log(`🚦 Fetched ${data.traffic_lights.length} traffic lights from API:`, 
          data.traffic_lights.map((l: any) => ({ id: l.id, name: l.name, esp32_id: l.esp32_id, state: l.current_state }))
        );
        setTrafficLights(data.traffic_lights);
      }
    } catch (error) {
      console.error('Error fetching traffic lights:', error);
    }
  };

  const handleOverride = async (lightId: string, command: string) => {
    try {
      const response = await fetch('/api/traffic-lights/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traffic_light_id: lightId,
          command,
        }),
      });

      if (response.ok) {
        toast({
          title: 'Command Sent',
          description: `Traffic light set to ${command}`,
        });
        fetchTrafficLights();
      }
    } catch (error) {
      console.error('Error sending override:', error);
    }
  };

  const activeAmbulances = ambulances.filter((a) => a.status === 'emergency' || a.status === 'active');
  const greenLights = trafficLights.filter((l) => l.current_state === 'GREEN');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">
              🚨 Emergency Traffic Control Center
            </h1>
            <p className="text-slate-600 mt-2">
              Real-time ambulance tracking with 1km proximity alerts
            </p>
          </div>
          <div className="flex items-center gap-4">
            <WebSocketStatus connected={wsConnected} connectedESP32s={connectedESP32s} />
            <UserMenu />
            <button
              onClick={() => {
                console.log('🧪 TEST ALERT BUTTON CLICKED');
                toast({
                  title: "🧪 TEST ALERT",
                  description: "This is a test emergency alert to verify the system works",
                  duration: 5000,
                });
                setEmergencyAlerts([{
                  ambulance_id: 'test-123',
                  vehicle_number: 'TEST-AMBULANCE',
                  nearby_lights: [{
                    id: 'test-light',
                    name: 'Test Traffic Light',
                    esp32_id: 'ESP32-TEST',
                    distance: 500,
                    state: 'EMERGENCY'
                  }],
                  timestamp: new Date().toISOString()
                }]);
                addActivity('emergency_alert', 'Test alert triggered', 'critical');
              }}
              className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
            >
              🧪 TEST ALERT
            </button>
          </div>
        </div>

        {/* Statistics Panel */}
        <StatisticsPanel 
          stats={{
            ...realTimeStats,
            connectedESP32s: connectedESP32s.length,
            wsConnected,
            lightsControlled: trafficLights.length
          }}
        />

        {/* Emergency Alerts Banner */}
        {emergencyAlerts.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-800">
                🚨 EMERGENCY ALERTS - AMBULANCES WITHIN 1KM
                <Badge variant="destructive">{emergencyAlerts.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {emergencyAlerts.map((alert, index) => (
                <div key={`${alert.ambulance_id}-${index}`} className="border border-red-200 rounded-lg p-3 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm text-red-800">
                      🚑 {alert.vehicle_number}
                    </span>
                    <span className="text-xs text-red-600">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-xs text-red-700">
                    <div className="font-medium mb-1">Within 1km of {alert.nearby_lights.length} traffic light(s):</div>
                    {alert.nearby_lights.map((light, lightIndex) => (
                      <div key={lightIndex} className="flex items-center justify-between">
                        <span>🚦 {light.name} ({light.esp32_id})</span>
                        <span className="text-green-600 font-medium">
                          {light.distance.toFixed(0)}m - EMERGENCY
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          
          {/* Map Section */}
          <div className="xl:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapIcon className="h-5 w-5" />
                  🗺️ Live Traffic Control Map
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="w-full h-[600px] border rounded-lg overflow-hidden relative">
                  <MapView trafficLights={trafficLights} />
                </div>
              </CardContent>
            </Card>

            {/* Traffic Light Controls Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🚦 Traffic Light Status Display
                  <Badge variant="outline">{trafficLights.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 justify-items-center">
                  {/* Debug: Log traffic lights array */}
                  {(() => {
                    console.log('🎨 RENDERING TRAFFIC LIGHTS:', {
                      count: trafficLights.length,
                      lights: trafficLights.map(l => ({ id: l.id, name: l.name, esp32: l.esp32_id })),
                      emergencyAlerts: emergencyAlerts.length
                    });
                    return null;
                  })()}
                  
                  {trafficLights.map((light) => {
                    // Check if this light has an emergency alert
                    const emergencyAlert = emergencyAlerts.find(alert => 
                      alert.nearby_lights.some(nearbyLight => nearbyLight.id === light.id)
                    );
                    const isEmergency = light.current_state === 'GREEN';
                    const ambulanceInfo = emergencyAlert?.nearby_lights.find(l => l.id === light.id);

                    // Debug: Log what we're rendering
                    console.log(`🚦 Rendering traffic light:`, {
                      id: light.id,
                      name: light.name,
                      esp32_id: light.esp32_id,
                      current_state: light.current_state,
                      isEmergency,
                      hasAlert: !!emergencyAlert,
                      ambulanceDistance: ambulanceInfo?.distance
                    });

                    return (
                      <TrafficLightUI
                        key={light.id}
                        id={light.id}
                        name={light.name}
                        esp32_id={light.esp32_id}
                        current_state={light.current_state}
                        isEmergency={isEmergency}
                        ambulanceDistance={ambulanceInfo?.distance}
                        vehicleNumber={emergencyAlert?.vehicle_number}
                      />
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side Panel */}
          <div className="space-y-6">
            
            {/* Activity Feed */}
            <ActivityFeed activities={activities} />
            
            {/* Ambulances Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🚑 Active Ambulances
                  <Badge variant="outline">{ambulances.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 max-h-[300px] overflow-y-auto">
                {ambulances.length === 0 ? (
                  <div className="py-8 text-center text-gray-500">
                    <div className="text-4xl mb-2">🚑</div>
                    <p>No ambulances registered</p>
                    <p className="text-xs">Start test script to see ambulances</p>
                  </div>
                ) : (
                  ambulances.map((ambulance) => (
                    <div key={ambulance.id} className="border rounded-lg p-3 bg-gray-50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-sm">🚑 {ambulance.vehicle_number}</span>
                        <Badge 
                          variant={ambulance.status === 'emergency' ? 'destructive' : 'default'}
                          className="text-xs"
                        >
                          {ambulance.status.toUpperCase()}
                        </Badge>
                      </div>
                      {ambulance.current_latitude && ambulance.current_longitude ? (
                        <div className="text-xs text-gray-600 space-y-1">
                          <div>📍 {ambulance.current_latitude.toFixed(4)}, {ambulance.current_longitude.toFixed(4)}</div>
                          <div>⏰ {new Date(ambulance.last_update).toLocaleTimeString()}</div>
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400">No GPS data available</div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Traffic Lights Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🚦 Traffic Light Control
                  <Badge variant="outline">{trafficLights.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 max-h-[300px] overflow-y-auto">
                {trafficLights.map((light) => (
                  <div key={light.id} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm">🚦 {light.name}</span>
                      <Badge 
                        variant={light.current_state === 'EMERGENCY' ? 'default' : 'destructive'}
                        className="text-xs"
                      >
                        {light.current_state}
                      </Badge>
                    </div>
                    
                    <div className="text-xs text-gray-600 mb-3">
                      <div>📡 {light.esp32_id}</div>
                      <div>📍 {light.latitude.toFixed(4)}, {light.longitude.toFixed(4)}</div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleOverride(light.id, 'EMERGENCY')}
                        className="flex-1 bg-green-500 hover:bg-green-600 text-white text-xs py-1 px-2 rounded"
                      >
                        EMERGENCY
                      </button>
                      <button
                        onClick={() => handleOverride(light.id, 'NORMAL')}
                        className="flex-1 bg-red-500 hover:bg-red-600 text-white text-xs py-1 px-2 rounded"
                      >
                        NORMAL
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}