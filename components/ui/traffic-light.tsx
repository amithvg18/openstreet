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
      return `EMERGENCY - ${vehicleNumber || 'Ambulance'} approaching (${ambulanceDistance?.toFixed(0)}m)`;
    }
    return current_state?.toUpperCase() || 'UNKNOWN';
  };

  return (
    <Card className={`w-32 h-40 transition-all duration-300 ${isEmergency ? 'border-green-400 bg-green-50' : 'border-gray-200'} ${getGlowEffect()}`}>
      <CardContent className="p-3 flex flex-col items-center justify-between h-full">
        {/* Traffic Light Housing */}
        <div className="bg-black rounded-lg p-2 w-full flex flex-col items-center space-y-1">
          {/* Red Light */}
          <div className={`w-4 h-4 rounded-full transition-all duration-300 ${
            current_state?.toLowerCase() === 'red' && !isEmergency 
              ? 'bg-red-500 shadow-lg shadow-red-400/50' 
              : 'bg-gray-700'
          }`} />
          
          {/* Yellow Light */}
          <div className={`w-4 h-4 rounded-full transition-all duration-300 ${
            current_state?.toLowerCase() === 'yellow' && !isEmergency 
              ? 'bg-yellow-500 shadow-lg shadow-yellow-400/50' 
              : 'bg-gray-700'
          }`} />
          
          {/* Green Light */}
          <div className={`w-4 h-4 rounded-full transition-all duration-300 ${
            current_state?.toLowerCase() === 'green' || isEmergency 
              ? 'bg-green-500 shadow-lg shadow-green-400/50' 
              : 'bg-gray-700'
          }`} />
        </div>

        {/* ESP32 ID */}
        <Badge 
          variant={isEmergency ? "destructive" : "secondary"} 
          className={`text-xs font-mono ${isEmergency ? 'bg-green-600 text-white animate-pulse' : ''}`}
        >
          {esp32_id}
        </Badge>

        {/* Traffic Light Name */}
        <div className="text-center">
          <p className="text-xs font-semibold text-gray-700 leading-tight">
            {name}
          </p>
          <p className={`text-xs mt-1 font-medium ${
            isEmergency ? 'text-green-600 font-bold' : 'text-gray-500'
          }`}>
            {getStatusText()}
          </p>
        </div>

        {/* Emergency Indicator */}
        {isEmergency && (
          <div className="absolute -top-2 -right-2">
            <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-white text-xs font-bold">🚨</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}