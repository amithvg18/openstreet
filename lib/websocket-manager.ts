import { WebSocket } from 'ws';
import { ESP32Command } from './types';

class WebSocketManager {
  private esp32Connections: Map<string, WebSocket> = new Map();

  registerESP32(esp32Id: string, ws: WebSocket) {
    this.esp32Connections.set(esp32Id, ws);
    console.log(`ESP32 ${esp32Id} connected`);

    ws.on('close', () => {
      this.esp32Connections.delete(esp32Id);
      console.log(`ESP32 ${esp32Id} disconnected`);
    });

    ws.on('error', (error) => {
      console.error(`ESP32 ${esp32Id} error:`, error);
      this.esp32Connections.delete(esp32Id);
    });
  }

  sendCommandToESP32(esp32Id: string, command: ESP32Command): boolean {
    const ws = this.esp32Connections.get(esp32Id);

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.error(`ESP32 ${esp32Id} not connected or not ready`);
      return false;
    }

    try {
      ws.send(JSON.stringify(command));
      console.log(`Command sent to ESP32 ${esp32Id}:`, command);
      return true;
    } catch (error) {
      console.error(`Failed to send command to ESP32 ${esp32Id}:`, error);
      return false;
    }
  }

  isESP32Connected(esp32Id: string): boolean {
    const ws = this.esp32Connections.get(esp32Id);
    return ws !== undefined && ws.readyState === WebSocket.OPEN;
  }

  getConnectedESP32s(): string[] {
    return Array.from(this.esp32Connections.keys()).filter(id =>
      this.isESP32Connected(id)
    );
  }
}

export const websocketManager = new WebSocketManager();
