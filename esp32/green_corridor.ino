/*
 * ESP32 Green Corridor Traffic Light Controller
 * 
 * This code connects ESP32 to HiveMQ broker and subscribes to trafcon360/control topic.
 * It controls traffic lights based on MQTT messages:
 * - LANE_1_GREEN: Turns Green LED ON (GPIO 12), Red LED OFF
 * - NORMAL_FLOW: Turns Red LED ON (GPIO 13), Green LED OFF
 * 
 * Hardware Connections:
 * - Green LED: GPIO 12 (with 220Ω resistor)
 * - Red LED: GPIO 13 (with 220Ω resistor)
 */

#include <WiFi.h>
#include <PubSubClient.h>

// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";           // Replace with your WiFi SSID
const char* password = "YOUR_WIFI_PASSWORD";   // Replace with your WiFi password

// MQTT Broker settings
const char* mqtt_broker = "broker.hivemq.com";
const int mqtt_port = 1883;
const char* mqtt_topic = "trafcon360/control";
const char* client_id = "ESP32_TrafficLight_001";  // Unique client ID

// LED GPIO pins
const int GREEN_LED_PIN = 12;
const int RED_LED_PIN = 13;

// WiFi and MQTT clients
WiFiClient espClient;
PubSubClient client(espClient);

// Function declarations
void setupWiFi();
void reconnectMQTT();
void mqttCallback(char* topic, byte* payload, unsigned int length);
void setGreenCorridor();
void setNormalFlow();

void setup() {
  // Initialize Serial Monitor
  Serial.begin(115200);
  Serial.println("\n\n=== ESP32 Green Corridor Traffic Light ===");
  
  // Configure LED pins as outputs
  pinMode(GREEN_LED_PIN, OUTPUT);
  pinMode(RED_LED_PIN, OUTPUT);
  
  // Initial state: Normal flow (Red ON)
  setNormalFlow();
  
  // Connect to WiFi
  setupWiFi();
  
  // Configure MQTT
  client.setServer(mqtt_broker, mqtt_port);
  client.setCallback(mqttCallback);
  
  Serial.println("Setup complete!");
}

void loop() {
  // Ensure MQTT connection is maintained
  if (!client.connected()) {
    reconnectMQTT();
  }
  client.loop();
  
  // Small delay to prevent overwhelming the processor
  delay(10);
}

/**
 * Connect to WiFi network
 */
void setupWiFi() {
  Serial.print("\nConnecting to WiFi: ");
  Serial.println(ssid);
  
  WiFi.begin(ssid, password);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 50) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✓ WiFi connected!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n✗ WiFi connection failed!");
    Serial.println("Please check credentials and restart.");
  }
}

/**
 * Reconnect to MQTT broker
 */
void reconnectMQTT() {
  while (!client.connected()) {
    Serial.print("Connecting to MQTT broker... ");
    
    if (client.connect(client_id)) {
      Serial.println("✓ Connected!");
      
      // Subscribe to control topic
      if (client.subscribe(mqtt_topic)) {
        Serial.print("✓ Subscribed to topic: ");
        Serial.println(mqtt_topic);
      } else {
        Serial.println("✗ Subscription failed!");
      }
    } else {
      Serial.print("✗ Failed, rc=");
      Serial.print(client.state());
      Serial.println(" Retrying in 5 seconds...");
      delay(5000);
    }
  }
}

/**
 * MQTT callback function - called when message is received
 */
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  // Convert payload to string
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  Serial.println("\n--- MQTT Message Received ---");
  Serial.print("Topic: ");
  Serial.println(topic);
  Serial.print("Message: ");
  Serial.println(message);
  
  // Process commands
  if (message == "LANE_1_GREEN") {
    Serial.println("🚨 GREEN CORRIDOR ACTIVATED!");
    setGreenCorridor();
  } 
  else if (message == "NORMAL_FLOW") {
    Serial.println("🔴 Normal traffic flow resumed");
    setNormalFlow();
  } 
  else {
    Serial.println("⚠️ Unknown command received");
  }
  
  Serial.println("-----------------------------\n");
}

/**
 * Activate Green Corridor - Green LED ON, Red LED OFF
 */
void setGreenCorridor() {
  digitalWrite(GREEN_LED_PIN, HIGH);  // Turn ON Green LED
  digitalWrite(RED_LED_PIN, LOW);     // Turn OFF Red LED
  
  Serial.println("LED Status: GREEN ON | RED OFF");
}

/**
 * Set Normal Traffic Flow - Red LED ON, Green LED OFF
 */
void setNormalFlow() {
  digitalWrite(GREEN_LED_PIN, LOW);   // Turn OFF Green LED
  digitalWrite(RED_LED_PIN, HIGH);    // Turn ON Red LED
  
  Serial.println("LED Status: GREEN OFF | RED ON");
}
