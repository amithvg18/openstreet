'use client';

import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';

interface RoutingMachineProps {
  startCoords: [number, number] | null;
  waypoints: [number, number][];
  endCoords: [number, number];
}

export function RoutingMachine({ startCoords, waypoints, endCoords }: RoutingMachineProps) {
  const map = useMap();
  const routingControlRef = useRef<L.Routing.Control | null>(null);

  useEffect(() => {
    // Guard clauses: check for null/undefined
    if (!map) {
      console.log('RoutingMachine: No map available');
      return;
    }

    if (!startCoords) {
      console.log('RoutingMachine: No start coordinates provided');
      return;
    }

    // Remove existing routing control if it exists
    if (routingControlRef.current) {
      try {
        if (map && typeof map.removeControl === 'function') {
          map.removeControl(routingControlRef.current);
        }
      } catch (e) {
        console.warn('Error removing previous routing control:', e);
      } finally {
        routingControlRef.current = null;
      }
    }

    try {
      // Build route points: start -> waypoints -> end
      const routePoints = [startCoords, ...waypoints, endCoords];
      
      // Validate all coordinates before using them
      const allValid = routePoints.every(point => {
        if (!Array.isArray(point) || point.length !== 2) return false;
        const [lat, lon] = point;
        return typeof lat === 'number' && typeof lon === 'number' && 
               !isNaN(lat) && !isNaN(lon) &&
               lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      });
      
      if (!allValid) {
        console.warn('⚠️ Invalid waypoint coordinates, skipping routing', routePoints);
        return;
      }
      
      console.log('🗺️ Creating route with points:', routePoints);
      
      // Create routing control with OSRM routing engine
      const routingControl = L.Routing.control({
        waypoints: routePoints.map(point => L.latLng(point[0], point[1])),
        routeWhileDragging: false,
        addWaypoints: false,
        fitSelectedRoutes: true,
        showAlternatives: false,
        lineOptions: {
          styles: [
            {
              color: '#FF8C00',
              opacity: 0.85,
              weight: 5
            }
          ],
          extendToWaypoints: true,
          missingRouteTolerance: 0
        },
        router: L.Routing.osrmv1({
          serviceUrl: 'https://router.project-osrm.org/route/v1',
          profile: 'driving',
          timeout: 10000
        })
      } as any);

      // Disable waypoint marker creation
      const originalCreateMarker = routingControl.options.createMarker;
      (routingControl.options as any).createMarker = () => null;

      // Route event handlers
      routingControl.on('routeselected', (e: any) => {
        console.log('✅ Route calculated successfully');
        
        // Fit bounds to show the entire route
        if (e.route && e.route.bbox) {
          const bounds = L.latLngBounds(
            [e.route.bbox.min.lat, e.route.bbox.min.lng],
            [e.route.bbox.max.lat, e.route.bbox.max.lng]
          );
          map.fitBounds(bounds, { padding: [50, 50] });
          console.log('🏔️ Map fitted to route bounds');
        }
      });

      routingControl.on('routingerror', (e: any) => {
        console.warn('⚠️ Routing error:', e);
      });

      // Add to map
      if (map && typeof map.addControl === 'function') {
        routingControl.addTo(map);
        routingControlRef.current = routingControl;
        console.log('✅ Routing control added to map');
      }

      // Hide the instruction container
      setTimeout(() => {
        const container = document.querySelector('.leaflet-routing-container');
        if (container instanceof HTMLElement) {
          container.style.display = 'none';
        }
      }, 500);

    } catch (error) {
      console.error('❌ Error creating routing control:', error);
      routingControlRef.current = null;
    }

    // Cleanup function with proper null checks
    return () => {
      if (routingControlRef.current && map) {
        try {
          if (typeof map.removeControl === 'function') {
            map.removeControl(routingControlRef.current);
            console.log('🗑️ Routing control removed during cleanup');
          }
        } catch (e) {
          console.warn('Error during cleanup:', e);
        } finally {
          routingControlRef.current = null;
        }
      }
    };
  }, [map, startCoords, waypoints, endCoords]);

  return null;
}
