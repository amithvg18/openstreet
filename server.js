const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { WebSocketServer } = require('ws');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = 3000;

console.log(`🚀 Starting Next.js on ${hostname}:${port}`);
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  console.log('✅ Next.js app prepared successfully');
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const wss = new WebSocketServer({ noServer: true });

  const esp32Connections = new Map();
  const clientConnections = new Set();

  wss.on('connection', (ws, request) => {
    const url = new URL(request.url, `http://${request.headers.host}`);
    const clientType = url.searchParams.get('type');
    const esp32Id = url.searchParams.get('esp32_id');

    if (clientType === 'esp32' && esp32Id) {
      console.log(`ESP32 connected: ${esp32Id}`);
      esp32Connections.set(esp32Id, ws);

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          console.log(`Message from ESP32 ${esp32Id}:`, data);

          // Broadcast status to all clients
          broadcastToClients({
            type: 'esp32_status',
            esp32_id: esp32Id,
            data
          });

          // If this is a state change confirmation, log it
          if (data.type === 'state_change') {
            console.log(`Traffic light ${esp32Id} changed to ${data.state}`);
          }
        } catch (error) {
          console.error('Error parsing ESP32 message:', error);
        }
      });

      ws.on('close', () => {
        console.log(`ESP32 disconnected: ${esp32Id}`);
        esp32Connections.delete(esp32Id);

        broadcastToClients({
          type: 'esp32_disconnected',
          esp32_id: esp32Id
        });
      });

      ws.send(JSON.stringify({ type: 'connected', esp32_id: esp32Id }));
    } else if (clientType === 'client') {
      console.log('🌐 Web client connected - Dashboard can now receive real-time updates');
      clientConnections.add(ws);

      // Send initial connection confirmation
      ws.send(JSON.stringify({
        type: 'connected',
        connected_esp32s: Array.from(esp32Connections.keys()),
        message: 'Dashboard connected to Emergency Traffic Control System'
      }));

      ws.on('close', () => {
        console.log('🌐 Web client disconnected');
        clientConnections.delete(ws);
      });
    } else {
      console.log('❓ Unknown client type:', clientType);
    }

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  function broadcastToClients(message) {
    const messageStr = JSON.stringify(message);
    console.log(`📢 Broadcasting to ${clientConnections.size} clients:`, message.type);
    
    if (clientConnections.size === 0) {
      console.log('⚠️  No web clients connected to receive broadcast');
      return;
    }
    
    let successCount = 0;
    clientConnections.forEach((client) => {
      if (client.readyState === 1) { // WebSocket.OPEN
        try {
          client.send(messageStr);
          successCount++;
        } catch (error) {
          console.error('Error sending to client:', error);
          clientConnections.delete(client);
        }
      } else {
        console.log('Removing disconnected client');
        clientConnections.delete(client);
      }
    });
    
    console.log(`✅ Successfully sent to ${successCount}/${clientConnections.size} clients`);
  }

  // Make functions available globally for API routes
  global.sendCommandToESP32 = (esp32Id, command) => {
    const ws = esp32Connections.get(esp32Id);
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(command));
      console.log(`✅ Command sent to ESP32 ${esp32Id}:`, command);
      
      // Broadcast traffic light update to clients
      broadcastToClients({
        type: 'traffic_light_update',
        esp32_id: esp32Id,
        command: command.command,
        timestamp: new Date().toISOString()
      });
      
      return true;
    }
    console.error(`❌ ESP32 ${esp32Id} not connected`);
    return false;
  };

  global.isESP32Connected = (esp32Id) => {
    const ws = esp32Connections.get(esp32Id);
    return ws !== undefined && ws.readyState === 1;
  };

  global.broadcastToClients = broadcastToClients;

  server.on('upgrade', (request, socket, head) => {
    const { pathname } = parse(request.url);

    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  server.listen(port, (err) => {
    if (err) {
      console.error('❌ Error binding to port:', err);
      throw err;
    }
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> WebSocket server ready on ws://${hostname}:${port}/ws`);
  });
}).catch((err) => {
  console.error('❌ Failed to prepare app:', err);
  process.exit(1);
});
