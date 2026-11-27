/*
 * ==================================================================================
 * HỆ THỐNG IoT GIÁM SÁT & ĐIỀU KHIỂN CÂY TRỒNG THÔNG MINH - ESP32
 * ==================================================================================
 * Thư viện cần cài trong Arduino IDE:
 * 1. PubSubClient (bởi Nick O'Leary)
 * 2. DHT sensor library (bởi Adafruit)
 * 3. Adafruit Unified Sensor
 * ==================================================================================
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include "DHT.h"

// 1. Cấu hình WiFi
const char* ssid = "YOUR_WIFI_SSID";          // Tên WiFi nhà bạn
const char* password = "YOUR_WIFI_PASSWORD";  // Mật khẩu WiFi

// 2. Cấu hình MQTT Broker (Trùng với file .env của Express Backend)
const char* mqtt_server = "broker.hivemq.com";
const int mqtt_port = 1883;
const char* mqtt_prefix = "iot_garden_2026";

// 3. Khai báo chân GPIO trên ESP32
#define SOIL_MOISTURE_PIN 34    // Chân Analog ADC đọc cảm biến độ ẩm đất
#define DHTPIN 4                // Chân Data cảm biến DHT11
#define DHTTYPE DHT11           // Loại cảm biến DHT11
#define RELAY_PUMP_PIN 26       // Chân điều khiển Relay Máy bơm nước mini (Luồng 2)
#define RELAY_LOCATE_PIN 25     // Chân điều khiển Relay Định vị chậu (Còi/Đèn)

// Khởi tạo đối tượng
DHT dht(DHTPIN, DHTTYPE);
WiFiClient espClient;
PubSubClient client(espClient);

// Định nghĩa Topic MQTT
String topic_soil_data;
String topic_soil_req;
String topic_dht_data;
String topic_dht_req;
String topic_pump_ctrl;
String topic_pump_status;
String topic_locate_ctrl;
String topic_locate_status;

unsigned long lastSend = 0;
const long interval = 5000; // Tự động gửi dữ liệu định kỳ mỗi 5 giây

void setupTopics() {
  topic_soil_data     = String(mqtt_prefix) + "/soil_moisture";
  topic_soil_req      = String(mqtt_prefix) + "/moisture/request";
  topic_dht_data      = String(mqtt_prefix) + "/dht11";
  topic_dht_req       = String(mqtt_prefix) + "/dht/request";
  topic_pump_ctrl     = String(mqtt_prefix) + "/pump/control";
  topic_pump_status   = String(mqtt_prefix) + "/pump/status";
  topic_locate_ctrl   = String(mqtt_prefix) + "/locate/control";
  topic_locate_status = String(mqtt_prefix) + "/locate/status";
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n--- Khoi dong He thong IoT Smart Garden ESP32 ---");

  setupTopics();

  // Cấu hình chân Relay là OUTPUT (Mặc định ngắt Relay)
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  pinMode(RELAY_LOCATE_PIN, OUTPUT);
  digitalWrite(RELAY_PUMP_PIN, LOW);   // Hoặc HIGH tùy loại module relay kích mức cao/thấp
  digitalWrite(RELAY_LOCATE_PIN, LOW);

  // Khởi động cảm biến DHT11
  dht.begin();

  // Kết nối WiFi
  setup_wifi();

  // Cấu hình MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(mqttCallback);
}

void setup_wifi() {
  delay(10);
  Serial.print("Dang ket noi WiFi: ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi da ket noi thanh cong!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
}

// Xử lý lệnh nhận được từ Web Frontend qua Backend Express
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.print("[MQTT Nhan Lenh] [");
  Serial.print(topic);
  Serial.print("]: ");
  Serial.println(message);

  // 1. Luồng 2: Lệnh bật/tắt máy bơm tưới cây
  if (String(topic) == topic_pump_ctrl) {
    if (message == "ON") {
      digitalWrite(RELAY_PUMP_PIN, HIGH);
      client.publish(topic_pump_status.c_str(), "ON");
      Serial.println("=> Relay May bom: DA BAT (ON)");
    } else if (message == "OFF") {
      digitalWrite(RELAY_PUMP_PIN, LOW);
      client.publish(topic_pump_status.c_str(), "OFF");
      Serial.println("=> Relay May bom: DA TAT (OFF)");
    }
  }

  // 2. Lệnh Định vị chậu cây qua Relay
  else if (String(topic) == topic_locate_ctrl) {
    if (message == "ON") {
      digitalWrite(RELAY_LOCATE_PIN, HIGH);
      client.publish(topic_locate_status.c_str(), "ON");
      Serial.println("=> Relay Dinh vi: DA BAT (ON)");
    } else if (message == "OFF") {
      digitalWrite(RELAY_LOCATE_PIN, LOW);
      client.publish(topic_locate_status.c_str(), "OFF");
      Serial.println("=> Relay Dinh vi: DA TAT (OFF)");
    }
  }

  // 3. Yêu cầu đọc cảm biến độ ẩm đất ngay lập tức
  else if (String(topic) == topic_soil_req) {
    readAndSendSoilMoisture();
  }

  // 4. Yêu cầu đọc cảm biến DHT11 ngay lập tức
  else if (String(topic) == topic_dht_req) {
    readAndSendDHT11();
  }
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Dang ket noi MQTT Broker...");
    String clientId = "ESP32_Garden_" + String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str())) {
      Serial.println(" Da ket noi thanh cong!");
      // Đăng ký nhận lệnh từ Web
      client.subscribe(topic_pump_ctrl.c_str());
      client.subscribe(topic_locate_ctrl.c_str());
      client.subscribe(topic_soil_req.c_str());
      client.subscribe(topic_dht_req.c_str());
      Serial.println("Da subscribe cac topic dieu khien.");
    } else {
      Serial.print("That bai, rc=");
      Serial.print(client.state());
      Serial.println(" Thu lai sau 3 giay...");
      delay(3000);
    }
  }
}

// Hàm đọc độ ẩm đất & chuyển đổi sang % (0% - 100%)
void readAndSendSoilMoisture() {
  int rawValue = analogRead(SOIL_MOISTURE_PIN);
  // Hiệu chuẩn giá trị Analog ADC ESP32 (0-4095): Càng khô số càng cao, càng ẩm số càng thấp
  int moisturePercent = map(rawValue, 4095, 1200, 0, 100);
  moisturePercent = constrain(moisturePercent, 0, 100);

  String payload = String(moisturePercent);
  client.publish(topic_soil_data.c_str(), payload.c_str());
  Serial.print("=> Gui do am dat: ");
  Serial.print(moisturePercent);
  Serial.println("%");
}

// Hàm đọc nhiệt độ & độ ẩm không khí từ DHT11
void readAndSendDHT11() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();

  if (isnan(h) || isnan(t)) {
    Serial.println("Loi: Khong doc duoc du lieu tu cam bien DHT11!");
    return;
  }

  String jsonPayload = "{\"temperature\":" + String(t, 1) + ",\"humidity\":" + String((int)h) + "}";
  client.publish(topic_dht_data.c_str(), jsonPayload.c_str());
  Serial.print("=> Gui DHT11: ");
  Serial.println(jsonPayload);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Tự động đọc và gửi định kỳ mỗi 5 giây
  unsigned long now = millis();
  if (now - lastSend > interval) {
    lastSend = now;
    readAndSendSoilMoisture();
    readAndSendDHT11();
  }
}
