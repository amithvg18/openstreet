'use client';

import { TrafficLight } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { Lightbulb, Wifi, WifiOff } from 'lucide-react';

interface TrafficLightCardProps {
  light: TrafficLight;
  isConnected: boolean;
  onOverride: (lightId: string, command: string) => Promise<void>;
}

export default function TrafficLightCard({ light, isConnected, onOverride }: TrafficLightCardProps) {
  const [loading, setLoading] = useState(false);

  const handleOverride = async (command: string) => {
    setLoading(true);
    try {
      await onOverride(light.id, command);
    } finally {
      setLoading(false);
    }
  };

  const getStateColor = (state: string) => {
    switch (state) {
      case 'RED':
        return 'bg-red-500';
      case 'YELLOW':
        return 'bg-yellow-500';
      case 'GREEN':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStateBadgeVariant = (state: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (state) {
      case 'RED':
        return 'destructive';
      case 'GREEN':
        return 'default';
      default:
        return 'secondary';
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <CardTitle className="text-lg">{light.name}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Wifi className="h-4 w-4 text-green-500" />
            ) : (
              <WifiOff className="h-4 w-4 text-red-500" />
            )}
            <Badge variant={getStateBadgeVariant(light.current_state)}>
              {light.current_state}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">ESP32 ID:</span>
            <p className="font-mono text-xs">{light.esp32_id}</p>
          </div>
          <div>
            <span className="text-gray-500">Radius:</span>
            <p className="font-semibold">{light.proximity_radius}m</p>
          </div>
          <div>
            <span className="text-gray-500">Location:</span>
            <p className="font-mono text-xs">
              {light.latitude.toFixed(4)}, {light.longitude.toFixed(4)}
            </p>
          </div>
          <div>
            <span className="text-gray-500">Status:</span>
            <p className={`font-semibold ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
              {isConnected ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>

        <div className="pt-2 border-t">
          <p className="text-xs text-gray-500 mb-2">Manual Override</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOverride('GREEN')}
              disabled={loading || !isConnected || light.current_state === 'GREEN'}
              className="bg-green-50 hover:bg-green-100 border-green-300"
            >
              <div className={`w-3 h-3 rounded-full bg-green-500 mr-2`} />
              Green
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOverride('NORMAL')}
              disabled={loading || !isConnected || light.current_state === 'NORMAL'}
              className="bg-gray-50 hover:bg-gray-100"
            >
              <div className={`w-3 h-3 rounded-full bg-gray-500 mr-2`} />
              Normal
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
