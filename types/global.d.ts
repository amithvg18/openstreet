import { WebSocketServer } from 'ws';

declare global {
  var wss: WebSocketServer;
  var sendCommandToESP32: ((esp32Id: string, command: any) => boolean) | undefined;
  var isESP32Connected: ((esp32Id: string) => boolean) | undefined;
  var broadcastToClients: ((message: any) => void) | undefined;
  
  namespace NodeJS {
    interface Global {
      wss: WebSocketServer;
      sendCommandToESP32: ((esp32Id: string, command: any) => boolean) | undefined;
      isESP32Connected: ((esp32Id: string) => boolean) | undefined;
      broadcastToClients: ((message: any) => void) | undefined;
    }
  }
}

export {};
