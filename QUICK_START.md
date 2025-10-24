# Quick Start Guide

Get your Emergency Traffic Control System running in 5 minutes!

## Step 1: Database Setup (2 minutes)

1. Open your Supabase project dashboard at the URL in your `.env` file
2. Go to **SQL Editor**
3. Copy and paste the entire SQL from `DATABASE_SETUP.md`
4. Click **Run** to create all tables
5. Verify tables appear in **Table Editor**

## Step 2: Add Sample Data (1 minute)

In Supabase SQL Editor, run:

```sql
-- Add a test ambulance
INSERT INTO ambulances (vehicle_number, status)
VALUES ('AMB-001', 'active')
RETURNING id;

-- Note the ID from above, then add a traffic light
INSERT INTO traffic_lights (name, latitude, longitude, esp32_id, proximity_radius)
VALUES ('Main Street & 5th Ave', 40.7128, -74.0060, 'ESP32-001', 100);
```

## Step 3: Start the Application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Step 4: Test Without Hardware (Optional)

### Test 1: View Dashboard
- You should see the map with the traffic light marker
- Click on different tabs (Map, Ambulances, Traffic Lights)

### Test 2: Simulate Ambulance GPS

Create a file `test-gps.js`:

```javascript
const ambulanceId = 'YOUR_AMBULANCE_ID_FROM_STEP_2';

let lat = 40.7128;
let lng = -74.0060;

setInterval(async () => {
  lat += 0.0001;
  lng += 0.0001;

  const response = await fetch('http://localhost:3000/api/ambulance/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ambulance_id: ambulanceId,
      latitude: lat,
      longitude: lng,
      speed: 45
    })
  });

  console.log('GPS sent:', await response.json());
}, 2000);
```

Run it:
```bash
node test-gps.js
```

Watch the ambulance move on the map!

### Test 3: Manual Traffic Light Control
1. Go to **Traffic Lights** tab
2. Click **Green** button
3. The status should change (ESP32 won't respond without hardware)

## Step 5: Connect ESP32 (Optional)

Follow `ESP32_SETUP.md` for:
1. Hardware wiring
2. Upload Arduino code
3. See traffic light respond automatically

## What's Next?

### For Testing
- Use the Python script in `MOBILE_APP_GUIDE.md` to simulate realistic routes
- Test proximity detection by moving ambulance near traffic lights
- Try manual overrides

### For Production
1. Deploy to Vercel/Railway
2. Set up real mobile GPS tracking
3. Connect actual ESP32 hardware
4. Configure multiple traffic lights
5. Add authentication

## Troubleshooting

### "Database tables not found"
- Go back to Step 1 and run the SQL setup

### "Map not showing"
- Check browser console for errors
- Ensure Leaflet CSS is loading

### "Ambulance not moving"
- Verify ambulance ID is correct
- Check network tab for API errors
- Look at server console logs

### Need Help?
Check the detailed guides:
- `DATABASE_SETUP.md` - Database issues
- `ESP32_SETUP.md` - Hardware issues
- `MOBILE_APP_GUIDE.md` - GPS tracking issues
- `README.md` - General documentation

## Tips

1. **Keep browser console open** to see real-time WebSocket messages
2. **Use multiple browser tabs** to see real-time sync
3. **Check server logs** for debugging
4. **Test manual override first** before setting up GPS tracking
5. **Start with one traffic light** before scaling up

## Common Workflows

### Adding a New Traffic Light
```sql
INSERT INTO traffic_lights (name, latitude, longitude, esp32_id, proximity_radius)
VALUES ('Broadway & 42nd', 40.7580, -73.9855, 'ESP32-002', 150);
```

### Adding a New Ambulance
```sql
INSERT INTO ambulances (vehicle_number, status)
VALUES ('AMB-002', 'inactive');
```

### Viewing Control History
```sql
SELECT
  ce.*,
  tl.name as light_name,
  a.vehicle_number
FROM control_events ce
JOIN traffic_lights tl ON ce.traffic_light_id = tl.id
JOIN ambulances a ON ce.ambulance_id = a.id
ORDER BY ce.timestamp DESC
LIMIT 10;
```

## Success Indicators

You'll know it's working when:
- ✅ Map loads with OpenStreetMap tiles
- ✅ Traffic light markers appear
- ✅ Ambulances show on map when GPS data sent
- ✅ Manual override buttons work
- ✅ WebSocket shows connected in console
- ✅ Real-time updates work across browser tabs

Enjoy your Emergency Traffic Control System!
