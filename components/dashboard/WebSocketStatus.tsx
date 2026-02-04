'use client';

import { Badge } from '@/components/ui/badge';
import { Wifi, WifiOff } from 'lucide-react';

interface WebSocketStatusProps {
  connected: boolean;
  connectedESP32s: string[];
}

export default function WebSocketStatus({ connected, connectedESP32s }: WebSocketStatusProps) {
  return (
    <div className="flex items-center gap-2">
      {connected ? (
        <>
          <Wifi className="h-4 w-4 text-green-500 animate-pulse" />
          <Badge variant="outline" className="bg-green-50 border-green-200">
            <span className="text-green-700">WebSocket Connected</span>
          </Badge>
          {connectedESP32s.length > 0 && (
            <Badge variant="outline" className="bg-blue-50 border-blue-200">
              <span className="text-blue-700">{connectedESP32s.length} ESP32 Online</span>
            </Badge>
          )}
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4 text-red-500" />
          <Badge variant="outline" className="bg-red-50 border-red-200">
            <span className="text-red-700">Disconnected</span>
          </Badge>
        </>
      )}
    </div>
  );
}
