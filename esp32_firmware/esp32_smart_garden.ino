/*
 * ==================================================================================
 * MINI SMART PLANT POT — FIRMWARE ESP32 (ĐẦY ĐỦ 5 CHỨC NĂNG PHẦN CỨNG)
 * ==================================================================================
 * - ID 1: Cảm biến độ ẩm đất (Soil Moisture) -> MQTT -> Web
 * - ID 2: Web -> MQTT -> Relay + Máy bơm nước mini
 * - ID 3: Cảm biến ánh sáng (LDR) -> ESP32 -> Đèn LED quang hợp (Tự động tại chỗ)
 * - ID 4: Cảm biến DHT11 (Nhiệt độ & Độ ẩm không khí) -> MQTT -> Web
 * - ID 5: Web -> MQTT -> Còi báo động (Buzzer) tìm chậu
 *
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
const char* ssid = "P16.08";          // Đổi thành tên WiFi của bạn
const char* password = "AIY982005";  // Đổi thành mật khẩu WiFi

// 2. Cấu hình MQTT Broker (Khớp với backend/.env và Hình 6 báo cáo)
const char* mqtt_server = "broker.hivemq.com"; // Hoặc IP máy chạy Mosquitto
const int mqtt_port = 1883;
const char* mqtt_prefix = "group015/iot/mini_smart_pot/na_ta";

// 3. Khai báo chân GPIO trên ESP32
#define SOIL_MOISTURE_PIN 34    // Input 1: Cảm biến độ ẩm đất (ADC)
#define LDR_PIN           35    // Input 2: Cảm biến ánh sáng LDR (AO - ADC hoặc DO)
#define DHTPIN             4    // Input 3: Cảm biến nhiệt độ & độ ẩm DHT11
#define DHTTYPE        DHT11

#define RELAY_PUMP_PIN    26    // Output 1: Module Relay điều khiển Máy bơm nước mini
#define LED_GROW_PIN      27    // Output 2: Đèn LED quang hợp (Tự động bật khi trời tối)
#define BUZZER_PIN        25    // Output 3: Còi báo động (Buzzer) định vị chậu

// Ngưỡng ánh sáng (Module LDR analog: trời càng tối giá trị ADC càng cao, từ 0 - 4095)
// Nếu bạn dùng chân DO (Digital) thì đổi logic đọc sang digitalRead(LDR_PIN) == HIGH
#define LDR_DARK_THRESHOLD 2500

// Khởi tạo đối tượng
DHT dht(DHTPIN, DHTTYPE);
WiFiClient espClient;
PubSubClient client(espClient);

// Các Topic MQTT khớp Hình 6 báo cáo
String topic_soil_data;
String topic_soil_req;
String topic_dht_data;
String topic_dht_req;
String topic_pump_ctrl;
String topic_pump_status;
String topic_buzzer_ctrl;
String topic_buzzer_status;

// ===== THỜI GIAN TÍNH BẰNG GIÂY (millis() / 1000) =====
unsigned long lastSend = 0;                 // Mốc giây gửi dữ liệu MQTT lần cuối
const unsigned long interval = 5;           // Tự động gửi dữ liệu cảm biến mỗi 5 GIÂY

unsigned long lastLdrRead = 0;              // Mốc giây đọc LDR lần cuối
const unsigned long ldrInterval = 2;        // Đọc cảm biến ánh sáng mỗi 2 GIÂY

bool lastGrowLedState = false;

void setupTopics() {
  topic_soil_data     = String(mqtt_prefix) + "/soil";
  topic_soil_req      = String(mqtt_prefix) + "/soil/request";
  topic_dht_data      = String(mqtt_prefix) + "/dht";
  topic_dht_req       = String(mqtt_prefix) + "/dht/request";
  topic_pump_ctrl     = String(mqtt_prefix) + "/pump";
  topic_pump_status   = String(mqtt_prefix) + "/pump/status";
  topic_buzzer_ctrl   = String(mqtt_prefix) + "/buzzer";
  topic_buzzer_status = String(mqtt_prefix) + "/buzzer/status";
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n--- Khoi dong Mini Smart Plant Pot (ESP32) ---");

  setupTopics();

  // Cấu hình Input / Output
  pinMode(LDR_PIN, INPUT);
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  pinMode(LED_GROW_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  // Trạng thái tắt ban đầu
  digitalWrite(RELAY_PUMP_PIN, HIGH); // Đổi thành HIGH nếu dùng Relay kích mức thấp
  digitalWrite(LED_GROW_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  dht.begin();
  setup_wifi();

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

// =========================================================================
// ID 3: XỬ LÝ TẠI CHỖ (KHÔNG QUA WEB) - LDR TỰ ĐỘNG BẬT/TẮT LED QUANG HỢP
// Chỉ đọc LDR 1 lần mỗi 2 giây (đo bằng millis() / 1000), không đọc liên tục
// =========================================================================
void handleAutoGrowLight() {
  unsigned long nowSec = millis() / 1000;

  // Chưa đủ 2 giây kể từ lần đọc trước -> thoát, không đọc cảm biến
  if (nowSec - lastLdrRead < ldrInterval) {
    return;
  }
  lastLdrRead = nowSec;

  int lightValue = analogRead(LDR_PIN);
  bool isDark = (lightValue >= LDR_DARK_THRESHOLD);

  digitalWrite(LED_GROW_PIN, isDark ? HIGH : LOW);

  if (isDark != lastGrowLedState) {
    lastGrowLedState = isDark;
    Serial.print("[LDR Local] Gia tri anh sang = ");
    Serial.print(lightValue);
    Serial.println(isDark ? " => Troi toi -> TU DONG BAT LED quang hop!" : " => Du sang -> TAT LED quang hop.");
  }
}

// Xử lý lệnh nhận từ Web Frontend qua Backend Express
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.print("[MQTT Nhan Lenh] [");
  Serial.print(topic);
  Serial.print("]: ");
  Serial.println(message);

  // ID 2: Điều khiển Máy bơm nước qua Relay
  if (String(topic) == topic_pump_ctrl) {
    if (message == "ON") {
      digitalWrite(RELAY_PUMP_PIN, LOW);
      client.publish(topic_pump_status.c_str(), "ON");
      Serial.println("=> Relay May bom: DA BAT (ON)");
    } else if (message == "OFF") {
      digitalWrite(RELAY_PUMP_PIN, HIGH);
      client.publish(topic_pump_status.c_str(), "OFF");
      Serial.println("=> Relay May bom: DA TAT (OFF)");
    }
  }

  // ID 5: Điều khiển Còi báo động (Buzzer) tìm chậu
  else if (String(topic) == topic_buzzer_ctrl) {
    if (message == "ON") {
      digitalWrite(BUZZER_PIN, HIGH);
      client.publish(topic_buzzer_status.c_str(), "ON");
      Serial.println("=> Coi bao dong (Buzzer): DA BAT (ON)");
    } else if (message == "OFF") {
      digitalWrite(BUZZER_PIN, LOW);
      client.publish(topic_buzzer_status.c_str(), "OFF");
      Serial.println("=> Coi bao dong (Buzzer): DA TAT (OFF)");
    }
  }

  // ID 1: Yêu cầu đọc cảm biến độ ẩm đất ngay
  else if (String(topic) == topic_soil_req) {
    readAndSendSoilMoisture();
  }

  // ID 4: Yêu cầu đọc cảm biến DHT11 ngay
  else if (String(topic) == topic_dht_req) {
    readAndSendDHT11();
  }
}

void reconnect() {
  while (!client.connected()) {
    // Vẫn giữ đèn quang hợp tự động hoạt động ngay cả khi mất mạng WiFi/MQTT
    handleAutoGrowLight();

    Serial.print("Dang ket noi MQTT Broker...");
    String clientId = "ESP32_PlantPot_" + String(random(0xffff), HEX);

    if (client.connect(clientId.c_str())) {
      Serial.println(" Da ket noi thanh cong!");
      client.subscribe(topic_pump_ctrl.c_str());
      client.subscribe(topic_buzzer_ctrl.c_str());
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

// ID 1: Đọc độ ẩm đất & gửi MQTT
void readAndSendSoilMoisture() {
  int rawValue = analogRead(SOIL_MOISTURE_PIN);
  int moisturePercent = map(rawValue, 4095, 1200, 0, 100);
  moisturePercent = constrain(moisturePercent, 0, 100);

  String payload = String(moisturePercent);
  client.publish(topic_soil_data.c_str(), payload.c_str());
  Serial.print("=> Gui do am dat: ");
  Serial.print(moisturePercent);
  Serial.println("%");
}

// ID 4: Đọc nhiệt độ & độ ẩm không khí DHT11 & gửi MQTT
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
  // ID 3: Xử lý tại chỗ LDR -> LED quang hợp (hàm tự giới hạn 2 giây/lần)
  handleAutoGrowLight();

  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Định kỳ gửi dữ liệu cảm biến lên MQTT (tính bằng giây)
  unsigned long nowSec = millis() / 1000;
  if (nowSec - lastSend >= interval) {
    lastSend = nowSec;
    readAndSendSoilMoisture();
    readAndSendDHT11();
  }
}