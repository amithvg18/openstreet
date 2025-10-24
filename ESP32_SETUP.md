`# ESP32 Setup Guide

## Overview
This guide explains how to set up an ESP32 microcontroller to connect to the traffic control system and receive commands to control traffic lights.

## Hardware Requirements
- ESP32 development board
- LEDs (Red, Yellow, Green) or traffic light module
- Resistors (220Ω for each LED)
- Breadboard and jumper wires
- USB cable for programming

## Wiring Diagram
```
ESP32 GPIO Pins:
- GPIO 25 → Red LED (+ 220Ω resistor) → GND
- GPIO 26 → Yellow LED (+ 220Ω resistor) → GND
- GPIO 27 → Green LED (+ 220Ω resistor) → GND
```

## Arduino Code

### Required Libraries
Install these libraries via Arduino Library Manager:
- `WiFi` (built-in)
- `WebSockets` by Markus Sattler

### Complete ESP32 Code

```cpp
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>

// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// WebSocket server details
const char* wsHost = "192.168.1.100";  // Your server IP
const int wsPort = 3000;
const char* wsPath = "/ws?type=esp32&esp32_id=ESP32-001";

// LED pins
const int RED_PIN = 25;
const int YELLOW_PIN = 26;
const int GREEN_PIN = 27;

WebSocketsClient webSocket;

void setup() {
  Serial.begin(115200);

  // Initialize LED pins
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);

  // Start in NORMAL mode (Red light)
  setLightState("NORMAL");

  // Connect to WiFi
  Serial.println("Connecting to WiFi...");
  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi connected");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());

  // Connect to WebSocket server
  webSocket.begin(wsHost, wsPort, wsPath);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(5000);
}

void loop() {
  webSocket.loop();
}

void webSocketEvent(WStype_t type, uint8_t * payload, size_t length) {
  switch(type) {
    case WStype_DISCONNECTED:
      Serial.println("WebSocket Disconnected");
      setLightState("NORMAL"); // Default to red when disconnected
      break;

    case WStype_CONNECTED:
      Serial.println("WebSocket Connected");
      sendStatus("connected");
      break;

    case WStype_TEXT:
      Serial.printf("Received: %s\n", payload);
      handleCommand((char*)payload);
      break;

    case WStype_ERROR:
      Serial.println("WebSocket Error");
      break;
  }
}

void handleCommand(char* json) {
  StaticJsonDocument<200> doc;
  DeserializationError error = deserializeJson(doc, json);

  if (error) {
    Serial.print("JSON parsing failed: ");
    Serial.println(error.c_str());
    return;
  }

  const char* command = doc["command"];

  if (command != nullptr) {
    Serial.print("Command received: ");
    Serial.println(command);

    setLightState(command);
    sendStatus(command);
  }
}

void setLightState(const char* state) {
  if (strcmp(state, "GREEN") == 0) {
    // Green for ambulance
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    Serial.println("Light: GREEN (Ambulance Priority)");
  }
  else if (strcmp(state, "YELLOW") == 0) {
    // Yellow
    digitalWrite(RED_PIN, LOW);
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(GREEN_PIN, LOW);
    Serial.println("Light: YELLOW");
  }
  else if (strcmp(state, "RED") == 0) {
    // Red
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, LOW);
    Serial.println("Light: RED");
  }
  else {
    // NORMAL mode - Red (default)
    digitalWrite(RED_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(GREEN_PIN, LOW);
    Serial.println("Light: NORMAL (Red)");
  }
}

void sendStatus(const char* status) {
  StaticJsonDocument<200> doc;
  doc["type"] = "status";
  doc["status"] = status;
  doc["esp32_id"] = "ESP32-001";

  String jsonString;
  serializeJson(doc, jsonString);
  webSocket.sendTXT(jsonString);
}
```

## Setup Steps

### 1. Configure WiFi
Replace in the code:
```cpp
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
```

### 2. Configure Server
Replace with your server IP:
```cpp
const char* wsHost = "192.168.1.100";  // Your Next.js server IP
```

### 3. Set ESP32 ID
Make sure the ESP32 ID matches what you register in the database:
```cpp
const char* wsPath = "/ws?type=esp32&esp32_id=ESP32-001";
```

### 4. Upload to ESP32
1. Connect ESP32 to your computer via USB
2. Select the correct board: `Tools > Board > ESP32 Dev Module`
3. Select the correct port: `Tools > Port > [Your ESP32 Port]`
4. Click Upload

### 5. Monitor Serial Output
Open Serial Monitor (115200 baud) to see connection status and commands

## Testing

### 1. Power on ESP32
- Should connect to WiFi
- Should connect to WebSocket server
- Should show "Light: NORMAL (Red)"

### 2. Test from Dashboard
- Open the web dashboard
- Find your traffic light
- Click "Green" button
- ESP32 should turn green LED on

### 3. Test with Ambulance
- Send ambulance GPS data near the traffic light
- ESP32 should automatically turn green
- When ambulance moves away, should return to normal (red)

## Troubleshooting

### ESP32 won't connect to WiFi
- Check SSID and password
- Ensure 2.4GHz WiFi (ESP32 doesn't support 5GHz)
- Check WiFi signal strength

### WebSocket connection fails
- Verify server IP address
- Check if port 3000 is accessible
- Ensure firewall allows connections
- Check server logs

### LEDs don't light up
- Verify wiring connections
- Check LED polarity (long leg = positive)
- Test LEDs individually with digitalWrite
- Verify GPIO pin numbers

### Commands not received
- Check Serial Monitor for errors
- Verify ESP32 ID matches database entry
- Check WebSocket connection status
- Ensure JSON parsing is working

## Production Tips

1. Use a reliable power supply (not USB)
2. Add capacitors to smooth power
3. Use optocouplers to interface with real traffic lights
4. Implement watchdog timer for reliability
5. Add OTA (Over-The-Air) update capability
6. Use secure WebSocket (WSS) in production
7. Implement authentication tokens
`