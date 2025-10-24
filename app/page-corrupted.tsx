'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase-client';
import { Ambulance } from '@/lib/types';
import TrafficLightCard from '@/components/dashboard/TrafficLightCard';
import AmbulanceCard from '@/components/dashboard/AmbulanceCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Activity, Map as MapIcon, Settings, Wifi, WifiOff } from 'lucide-react';

// Dynamically import map component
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
    });
  const { toast } = useToast();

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
    const newAlerts: typeof emergencyAlerts = [];
    const PROXIMITY_THRESHOLD = 1000; // 1 kilometer

    ambulances.forEach(ambulance => {
      if (ambulance.current_latitude && ambulance.current_longitude) {
        const nearbyLights = trafficLights.filter(light => {
          const distance = calculateDistance(
            { latitude: ambulance.current_latitude!, longitude: ambulance.current_longitude! },
            { latitude: light.latitude, longitude: light.longitude }
          );
          return distance <= PROXIMITY_THRESHOLD;
        });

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
        }
      }
    });

    // Update alerts and show toast notifications for new alerts
    if (newAlerts.length > 0) {
      setEmergencyAlerts(prev => {
        const existingAlertIds = prev.map(a => a.ambulance_id);
        const newUniqueAlerts = newAlerts.filter(alert => !existingAlertIds.includes(alert.ambulance_id));
        
        // Show toast for new alerts
        newUniqueAlerts.forEach(alert => {
          toast({
            title: "🚨 EMERGENCY ALERT",
            description: `Ambulance ${alert.vehicle_number} is within 1km of ${alert.nearby_lights.length} traffic light(s)`,
            duration: 5000,
          });
        });

        // Keep only recent alerts (last 30 seconds)
        const recentAlerts = [...newAlerts, ...prev].filter(alert => 
          Date.now() - new Date(alert.timestamp).getTime() < 30000
        );
        
        return recentAlerts.slice(0, 5); // Keep max 5 alerts
      });
    } else {
      // Clear alerts if no ambulances are nearby
      setEmergencyAlerts([]);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchAmbulances();
    fetchTrafficLights();

    // Set up periodic refresh for database changes (every 3 seconds)
    const ambulanceRefreshInterval = setInterval(() => {
      console.log('🔄 HomePage: Refreshing ambulance data from database...');
      fetchAmbulances();
    }, 3000);

    const ambulanceSubscription = supabase
      .channel('ambulances-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ambulances' },
        (payload) => {
          console.log('📡 Supabase ambulance update:', payload);
          fetchAmbulances();
        }
      )
      .subscribe();

    const trafficLightSubscription = supabase
      .channel('traffic-lights-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'traffic_lights' },
        (payload) => {
          fetchTrafficLights();
        }
      )
      .subscribe();

    const websocket = new WebSocket(`ws://${window.location.hostname}:3000/ws?type=client`);

    websocket.onopen = () => {
      console.log('🔗 Emergency Control Center - WebSocket connected');
    };

    websocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'connected') {
          setConnectedESP32s(data.connected_esp32s || []);
        } else if (data.type === 'ambulance_location_update') {
          console.log('🚨 Ambulance location update:', data);
          
          // Update real-time stats
          setRealTimeStats(prev => ({
            ...prev,
            totalUpdates: prev.totalUpdates + 1,
            lastUpdate: new Date().toLocaleTimeString(),
            activeAmbulances: 1,
            lightsControlled: data.nearby_lights?.length || 0
          }));

          // Handle emergency alerts when ambulance is near traffic lights
          if (data.nearby_lights && data.nearby_lights.length > 0) {
            console.log(`🚨 EMERGENCY ALERT: Ambulance ${data.ambulance_id} near ${data.nearby_lights.length} traffic lights`);
            
            // Add emergency alert
            const newAlert = {
              ambulance_id: data.ambulance_id,
              vehicle_number: data.ambulance_id, // Use ambulance_id as vehicle_number for now
              nearby_lights: data.nearby_lights,
              timestamp: new Date().toISOString()
            };
            
            setEmergencyAlerts(prev => {
              // Keep only the last 5 alerts and remove duplicates
              const filtered = prev.filter(alert => 
                alert.ambulance_id !== data.ambulance_id || 
                Date.now() - new Date(alert.timestamp).getTime() > 30000 // Keep alerts for 30 seconds
              );
              return [newAlert, ...filtered].slice(0, 5);
            });

            // Show toast notification
            toast({
              title: "🚨 EMERGENCY ALERT",
              description: `Ambulance ${data.ambulance_id} is within 1km of ${data.nearby_lights.length} traffic light(s). Lights switched to GREEN.`,
              duration: 5000,
            });

            // Refresh traffic lights to show updated states
            fetchTrafficLights();
          }
        } else if (data.type === 'ambulance_location') {
          setRealTimeStats(prev => ({
            ...prev,
            totalUpdates: prev.totalUpdates + 1,
            lastUpdate: new Date().toLocaleTimeString(),
            activeAmbulances: 1,
            lightsControlled: data.affected_lights?.length || 0
          }));
        } else if (data.type === 'esp32_status') {
          console.log('ESP32 status update:', data);
        } else if (data.type === 'esp32_disconnected') {
          setConnectedESP32s((prev) => prev.filter((id) => id !== data.esp32_id));
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    websocket.onclose = () => {
      console.log('WebSocket disconnected');
    };

    setWs(websocket);

    const interval = setInterval(() => {
      fetchAmbulances();
      fetchTrafficLights();
    }, 10000); // Refresh every 10 seconds

    return () => {
      ambulanceSubscription.unsubscribe();
      trafficLightSubscription.unsubscribe();
      websocket.close();
      clearInterval(interval);
      clearInterval(ambulanceRefreshInterval);
    };
  }, []);

  // Periodically check ambulance proximity to traffic lights
  useEffect(() => {
    const proximityCheckInterval = setInterval(() => {
      checkAmbulanceProximity();
    }, 2000); // Check every 2 seconds

    return () => clearInterval(proximityCheckInterval);
  }, [ambulances, trafficLights]); // Re-run when ambulances or traffic lights change

  const fetchAmbulances = async () => {
    try {
      const response = await fetch('/api/ambulances');
      const data = await response.json();
      console.log('HomePage: Fetched ambulances from database:', data.ambulances);
      if (data.ambulances) {
        // Update active ambulances count for real-time stats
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

      const data = await response.json();

      if (response.ok) {
        toast({
          title: 'Command Sent',
          description: `Traffic light set to ${command}`,
        });
        fetchTrafficLights();
      } else {
        toast({
          title: 'Error',
          description: data.error || 'Failed to send command',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error sending override:', error);
      toast({
        title: 'Error',
        description: 'Failed to send command to ESP32',
        variant: 'destructive',
      });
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
              Real-time ambulance tracking and intelligent traffic management
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="px-3 py-1">
              <Activity className="h-4 w-4 mr-2 text-green-500" />
              {activeAmbulances.length} Active
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              {connectedESP32s.length > 0 ? (
                <Wifi className="h-4 w-4 mr-2 text-green-500" />
              ) : (
                <WifiOff className="h-4 w-4 mr-2 text-red-500" />
              )}
              {connectedESP32s.length} ESP32 Online
            </Badge>
            <Badge variant="outline" className="px-3 py-1">
              <Settings className="h-4 w-4 mr-2 text-orange-500" />
              {greenLights.length} Lights GREEN
            </Badge>
          </div>
        </div>

        {/* Real-time Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Updates</p>
                  <p className="text-2xl font-bold text-blue-600">{realTimeStats.totalUpdates}</p>
                </div>
                <div className="text-2xl">📡</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Last Update</p>
                  <p className="text-sm font-bold text-green-600">{realTimeStats.lastUpdate || 'None'}</p>
                </div>
                <div className="text-2xl">⏰</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Traffic Lights</p>
                  <p className="text-2xl font-bold text-orange-600">{trafficLights.length}</p>
                </div>
                <div className="text-2xl">🚦</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">System Status</p>
                  <p className="text-sm font-bold text-green-600">OPERATIONAL</p>
                </div>
                <div className="text-2xl">✅</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          
          {/* Map Section - Takes up 2 columns */}
          <div className="xl:col-span-2">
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
          </div>

          {/* Side Panel - Emergency Alerts, Ambulances and Traffic Lights */}
          <div className="space-y-6">
            
            {/* Emergency Alerts Section */}
            {emergencyAlerts.length > 0 && (
              <Card className="border-red-200 bg-red-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-800">
                    🚨 Emergency Alerts
                    <Badge variant="destructive">{emergencyAlerts.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 max-h-[200px] overflow-y-auto">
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
                              {light.distance.toFixed(0)}m - {light.state}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
            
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
                {trafficLights.length === 0 ? (
                  <div className="py-8 text-center text-gray-500">
                    <div className="text-4xl mb-2">🚦</div>
                    <p>No traffic lights configured</p>
                  </div>
                ) : (
                  trafficLights.map((light) => (
                    <div key={light.id} className="border rounded-lg p-3 bg-gray-50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-sm">🚦 {light.name}</span>
                        <div className="flex items-center gap-2">
                          {connectedESP32s.includes(light.esp32_id) ? (
                            <Wifi className="h-3 w-3 text-green-500" />
                          ) : (
                            <WifiOff className="h-3 w-3 text-red-500" />
                          )}
                          <Badge 
                            variant={light.current_state === 'GREEN' ? 'default' : 'destructive'}
                            className="text-xs"
                          >
                            {light.current_state}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-600 mb-3">
                        <div>📡 {light.esp32_id}</div>
                        <div>📏 {light.proximity_radius}m radius</div>
                      </div>
                      
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleOverride(light.id, 'GREEN')}
                          disabled={light.current_state === 'GREEN' || !connectedESP32s.includes(light.esp32_id)}
                          className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white text-xs py-1 px-2 rounded transition-colors"
                        >
                          GREEN
                        </button>
                        <button
                          onClick={() => handleOverride(light.id, 'NORMAL')}
                          disabled={light.current_state === 'NORMAL' || !connectedESP32s.includes(light.esp32_id)}
                          className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 text-white text-xs py-1 px-2 rounded transition-colors"
                        >
                          NORMAL
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer Stats */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center gap-4">
                <span>🔄 Auto-refresh: 10s</span>
                <span>📡 WebSocket: {ws?.readyState === 1 ? '🟢 Connected' : '🔴 Disconnected'}</span>
                <span>🎯 System: Operational</span>
              </div>
              <div className="flex items-center gap-4">
                <span>Active: {activeAmbulances.length} ambulances</span>
                <span>Controlled: {greenLights.length} lights</span>
                <span>Online: {connectedESP32s.length} ESP32s</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}