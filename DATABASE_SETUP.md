# Database Setup Instructions

## Overview
This application requires a Supabase database with specific tables for ambulance tracking and traffic light control.

## Required Tables

### 1. ambulances
```sql
CREATE TABLE IF NOT EXISTS ambulances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'inactive',
  current_lat double precision,
  current_lng double precision,
  last_update timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ambulances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view ambulances"
  ON ambulances FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Service can insert ambulances"
  ON ambulances FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Service can update ambulances"
  ON ambulances FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
```

### 2. traffic_lights
```sql
CREATE TABLE IF NOT EXISTS traffic_lights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  esp32_id text UNIQUE NOT NULL,
  current_state text NOT NULL DEFAULT 'NORMAL',
  proximity_radius integer DEFAULT 100,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE traffic_lights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view traffic lights"
  ON traffic_lights FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Service can insert traffic lights"
  ON traffic_lights FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Service can update traffic lights"
  ON traffic_lights FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
```

### 3. tracking_logs
```sql
CREATE TABLE IF NOT EXISTS tracking_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ambulance_id uuid NOT NULL REFERENCES ambulances(id) ON DELETE CASCADE,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  speed double precision DEFAULT 0,
  timestamp timestamptz DEFAULT now()
);

ALTER TABLE tracking_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view tracking logs"
  ON tracking_logs FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Service can insert tracking logs"
  ON tracking_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);
```

### 4. control_events
```sql
CREATE TABLE IF NOT EXISTS control_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  traffic_light_id uuid NOT NULL REFERENCES traffic_lights(id) ON DELETE CASCADE,
  ambulance_id uuid NOT NULL REFERENCES ambulances(id) ON DELETE CASCADE,
  command text NOT NULL,
  distance double precision NOT NULL,
  timestamp timestamptz DEFAULT now()
);

ALTER TABLE control_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view control events"
  ON control_events FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Service can insert control events"
  ON control_events FOR INSERT
  TO authenticated
  WITH CHECK (true);
```

### 5. Create Indexes
```sql
CREATE INDEX IF NOT EXISTS idx_ambulances_status ON ambulances(status);
CREATE INDEX IF NOT EXISTS idx_ambulances_last_update ON ambulances(last_update);
CREATE INDEX IF NOT EXISTS idx_tracking_logs_ambulance ON tracking_logs(ambulance_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_control_events_timestamp ON control_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_lights_esp32 ON traffic_lights(esp32_id);
```

## Setup Steps

1. Open your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy and paste each SQL block above
4. Execute them in order
5. Verify all tables are created in the Table Editor

## Sample Data (Optional)

### Add a test ambulance:
```sql
INSERT INTO ambulances (vehicle_number, status)
VALUES ('AMB-001', 'active');
```

### Add a test traffic light:
```sql
INSERT INTO traffic_lights (name, latitude, longitude, esp32_id, proximity_radius)
VALUES ('Main Street & 5th Ave', 40.7128, -74.0060, 'ESP32-001', 100);
```
