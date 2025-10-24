'use client';

import { Ambulance } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Ambulance as AmbulanceIcon, Clock, MapPin } from 'lucide-react';

interface AmbulanceCardProps {
  ambulance: Ambulance;
}

export default function AmbulanceCard({ ambulance }: AmbulanceCardProps) {
  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case 'emergency':
        return 'destructive';
      case 'active':
        return 'default';
      default:
        return 'secondary';
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSecs = Math.floor(diffMs / 1000);

    if (diffSecs < 60) return `${diffSecs}s ago`;
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
    return date.toLocaleTimeString();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <AmbulanceIcon className="h-5 w-5 text-red-500" />
            <CardTitle className="text-lg">{ambulance.vehicle_number}</CardTitle>
          </div>
          <Badge variant={getStatusBadgeVariant(ambulance.status)}>
            {ambulance.status.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {ambulance.current_latitude && ambulance.current_longitude ? (
          <div className="space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
              <div>
                <p className="text-gray-500">Current Location</p>
                <p className="font-mono text-xs">
                  {ambulance.current_latitude.toFixed(6)}, {ambulance.current_longitude.toFixed(6)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <Clock className="h-4 w-4 text-gray-500 mt-0.5" />
              <div>
                <p className="text-gray-500">Last Update</p>
                <p className="font-semibold">{formatTime(ambulance.last_update)}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-gray-400 text-sm">
            No GPS data available
          </div>
        )}
      </CardContent>
    </Card>
  );
}
