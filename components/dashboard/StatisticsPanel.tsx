'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Signal, Clock, Zap } from 'lucide-react';

interface StatisticsPanelProps {
  stats: {
    totalUpdates: number;
    lastUpdate: string | null;
    activeAmbulances: number;
    lightsControlled: number;
    connectedESP32s: number;
    wsConnected: boolean;
  };
}

export default function StatisticsPanel({ stats }: StatisticsPanelProps) {
  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Ambulances</CardTitle>
          <Activity className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.activeAmbulances}</div>
          <p className="text-xs text-muted-foreground">Emergency vehicles tracked</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">ESP32 Devices</CardTitle>
          <Signal className={`h-4 w-4 ${stats.wsConnected ? 'text-green-500' : 'text-gray-400'}`} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.connectedESP32s}</div>
          <p className="text-xs text-muted-foreground">
            {stats.wsConnected ? 'Connected online' : 'Disconnected'}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Lights Controlled</CardTitle>
          <Zap className="h-4 w-4 text-amber-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.lightsControlled}</div>
          <p className="text-xs text-muted-foreground">Traffic signals managed</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Last Update</CardTitle>
          <Clock className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatTime(stats.lastUpdate)}</div>
          <p className="text-xs text-muted-foreground">
            {stats.totalUpdates} total updates
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
