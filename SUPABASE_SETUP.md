# Supabase Database Setup for Ambulance Tracking

## Quick Setup Instructions

### 1. Get Your Supabase Credentials

1. Go to your Supabase project dashboard: https://supabase.com/dashboard
2. Click on your project
3. Go to **Settings** → **API**
4. Copy these values:
   - **Project URL** (e.g., `https://your-project-id.supabase.co`)
   - **Anon/Public Key** (the `anon` key, not the `service_role` key)

### 2. Update the Test Script

1. Open `test-ambulance-db.js`
2. Replace these lines at the top:
   ```javascript
   const SUPABASE_URL = 'https://your-project.supabase.co'; // Replace with your Project URL
   const SUPABASE_ANON_KEY = 'your-anon-key'; // Replace with your Anon Key
   ```

### 3. Database Schema

Make sure your `ambulances` table has these columns:
- `id` (text, primary key)
- `vehicle_number` (text)
- `current_latitude` (float8)
- `current_longitude` (float8)  
- `current_speed` (float8)
- `status` (text)
- `last_update` (timestamptz)

### 4. Run the Database Simulator

```bash
node test-ambulance-db.js
```

This will:
- Update coordinates for ambulances `KA-01-EM-1234` and `KA-01-EM-5678`
- Insert/update records directly in your Supabase database
- Simulate movement along predefined routes in Bangalore

### 5. View Real-time Updates

1. Start your Next.js app: `npm run dev`
2. Open http://localhost:3000
3. You should see both ambulances moving on the map
4. The frontend fetches coordinates from the database every 2 seconds

## Features

- ✅ Direct database updates (bypasses API)
- ✅ Two ambulances with different routes
- ✅ Real-time coordinate simulation
- ✅ Frontend fetches from database periodically
- ✅ Live map visualization with ambulance movement

## Troubleshooting

1. **Database connection errors**: Check your Supabase URL and key
2. **No ambulances showing**: Check browser console for API errors
3. **RLS (Row Level Security)**: Make sure your table allows public insert/update access for testing