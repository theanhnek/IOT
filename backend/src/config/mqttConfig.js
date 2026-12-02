require('dotenv').config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://broker.hivemq.com:1883';
const PREFIX = process.env.MQTT_TOPIC_PREFIX || 'device';

// Đồng bộ theo Hình 6 trong Báo cáo thuyết minh:
// device/soil, device/dht, device/pump, device/buzzer
const TOPICS = {
  SOIL_MOISTURE_DATA: `${PREFIX}/soil`,
  SOIL_MOISTURE_REQ: `${PREFIX}/soil/request`,
  DHT11_DATA: `${PREFIX}/dht`,
  DHT11_REQ: `${PREFIX}/dht/request`,
  PUMP_CONTROL: `${PREFIX}/pump`,
  PUMP_STATUS: `${PREFIX}/pump/status`,
  LOCATE_CONTROL: `${PREFIX}/buzzer`,
  LOCATE_STATUS: `${PREFIX}/buzzer/status`,
};

const mqttOptions = {
  clientId: `${process.env.MQTT_CLIENT_ID || 'express_backend'}_${Math.random().toString(16).substring(2, 8)}`,
  clean: true,
  connectTimeout: 4000,
  reconnectPeriod: 2000,
};

module.exports = {
  MQTT_BROKER_URL,
  TOPICS,
  mqttOptions,
};
