-- Create tables for the Emergency Traffic Control System

-- Profiles table for user authentication with vehicle details
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    vehicle_id TEXT UNIQUE,
    vehicle_type TEXT CHECK (vehicle_type IN ('ambulance', 'firetruck', 'navigation_details')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Traffic Lights table
CREATE TABLE traffic_lights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    esp32_id VARCHAR(50) UNIQUE NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    proximity_radius INTEGER NOT NULL DEFAULT 100,
    current_state VARCHAR(20) DEFAULT 'NORMAL',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_update TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ambulances table
CREATE TABLE ambulances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_number VARCHAR(20) UNIQUE NOT NULL,
    current_latitude DECIMAL(10, 8),
    current_longitude DECIMAL(11, 8),
    current_speed INTEGER,
    status VARCHAR(20) DEFAULT 'inactive',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_update TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Control Events table for logging
CREATE TABLE control_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    traffic_light_id UUID REFERENCES traffic_lights(id),
    ambulance_id UUID REFERENCES ambulances(id),
    command VARCHAR(20) NOT NULL,
    trigger_type VARCHAR(20) NOT NULL,
    distance INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert sample data
INSERT INTO traffic_lights (name, esp32_id, latitude, longitude, proximity_radius)
VALUES 
    ('Pala Gate', 'ESP32-001', 9.6897, 76.6331, 100),
    ('Pala Junction', 'ESP32-002', 9.7093, 76.6661, 100),
    ('Kottayam Signal', 'ESP32-003', 9.5916, 76.5221, 100);

INSERT INTO ambulances (vehicle_number, status)
VALUES 
    ('Ambulance-01', 'active'),
    ('KL-01-EM-1234', 'inactive');
