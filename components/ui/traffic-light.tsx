import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface TrafficLightProps {
  id: string;
  name: string;
  esp32_id: string;
  current_state: string;
  isEmergency?: boolean;
  ambulanceDistance?: number;
  vehicleNumber?: string;
}

export function TrafficLightUI({
  id,
  name,
  esp32_id,
  current_state,
  isEmergency = false,
  ambulanceDistance,
  vehicleNumber
}: TrafficLightProps) {
  // Debug: Log component props on every render
  console.log(`🎨 TrafficLightUI render - ID: ${id}, ESP32: ${esp32_id}, Name: ${name}, State: ${current_state}`);
  
  // Determine the light color based on state
  const getLightColor = () => {
    if (isEmergency) return 'bg-green-500';
    
    switch (current_state?.toLowerCase()) {
      case 'green':
        return 'bg-green-500';
      case 'yellow':
      case 'amber':
        return 'bg-yellow-500';
      case 'red':
        return 'bg-red-500';
      default:
        return 'bg-gray-400';
    }
  };

  // Get the glow effect for emergency
  const getGlowEffect = () => {
    if (isEmergency) {
      return 'shadow-lg shadow-green-400/50 ring-4 ring-green-400/30';
    }
    return '';
  };

  // Get status text
  const getStatusText = () => {
    if (isEmergency) {
      return `🚨 EMERGENCY`;
    }
    return current_state?.toUpperCase() || 'NORMAL';
  };

  // Get detailed status for tooltip
  const getDetailedStatus = () => {
    if (isEmergency) {
      return `Emergency Mode: ${vehicleNumber || 'Ambulance'} at ${ambulanceDistance?.toFixed(0)}m - Signal GREEN`;
    }
    switch (current_state?.toLowerCase()) {
      case 'emergency':
        return 'Emergency Mode - Signal GREEN';
      case 'normal':
        return 'Normal Operation - Signal RED';
      case 'green':
        return 'Signal GREEN';
      case 'yellow':
      case 'amber':
        return 'Signal YELLOW';
      case 'red':
        return 'Signal RED';
      default:
        return 'Status Unknown';
    }
  };

  return (
    <Card className={`w-36 h-48 transition-all duration-300 ${isEmergency ? 'border-green-400 bg-green-50' : 'border-gray-200'} ${getGlowEffect()}`}>
      <CardContent className="p-3 flex flex-col items-center justify-between h-full">
        {/* Traffic Light Housing */}
        <div className="bg-black rounded-lg p-2 w-full flex flex-col items-center space-y-1">
          {/* Red Light */}
          <div className={`w-5 h-5 rounded-full transition-all duration-300 ${
            (current_state?.toLowerCase() === 'red' || current_state?.toLowerCase() === 'normal') && !isEmergency 
              ? 'bg-red-500 shadow-lg shadow-red-400/50' 
              : 'bg-gray-700'
          }`} />
          
          {/* Yellow Light */}
          <div className={`w-5 h-5 rounded-full transition-all duration-300 ${
            current_state?.toLowerCase() === 'yellow' && !isEmergency 
              ? 'bg-yellow-500 shadow-lg shadow-yellow-400/50' 
              : 'bg-gray-700'
          }`} />
          
          {/* Green Light */}
          <div className={`w-5 h-5 rounded-full transition-all duration-300 ${
            current_state?.toLowerCase() === 'green' || current_state?.toLowerCase() === 'emergency' || isEmergency 
              ? 'bg-green-500 shadow-lg shadow-green-400/50' 
              : 'bg-gray-700'
          }`} />
        </div>

        {/* ESP32 ID */}
        <Badge 
          variant={isEmergency ? "destructive" : "secondary"} 
          className={`text-xs font-mono ${isEmergency ? 'bg-green-600 text-white animate-pulse' : ''}`}
          title={`Full ID: ${id}`}
        >
          {esp32_id}
        </Badge>

        {/* Traffic Light Name */}
        <div className="text-center">
          <p className="text-xs font-semibold text-gray-700 leading-tight mb-1" title={`ID: ${id}`}>
            {name}
          </p>
          <p className={`text-xs font-medium ${
            isEmergency ? 'text-green-600 font-bold' : 'text-gray-600'
          }`}>
            {getStatusText()}
          </p>
          {isEmergency && ambulanceDistance && (
            <p className="text-xs text-green-700 mt-1">
              {vehicleNumber} - {ambulanceDistance.toFixed(0)}m
            </p>
          )}
        </div>

        {/* Emergency Indicator */}
        {isEmergency && (
          <div className="absolute -top-2 -right-2">
            <div className="w-7 h-7 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-white text-sm font-bold">🚨</span>
            </div>
          </div>
        )}

        {/* Status indicator at bottom */}
        <div className={`w-full text-center py-1 px-2 rounded text-xs font-bold ${
          isEmergency 
            ? 'bg-green-500 text-white' 
            : current_state?.toLowerCase() === 'normal' 
              ? 'bg-red-500 text-white' 
              : 'bg-gray-400 text-white'
        }`}>
          {isEmergency ? 'GREEN' : current_state?.toLowerCase() === 'normal' ? 'RED' : current_state?.toUpperCase()}
        </div>
      </CardContent>
    </Card>
  );
}