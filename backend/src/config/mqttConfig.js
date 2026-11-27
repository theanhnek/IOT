require('dotenv').config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://broker.hivemq.com:1883';
const PREFIX = process.env.MQTT_TOPIC_PREFIX || 'iot_garden_2026';

const TOPICS = {
  SOIL_MOISTURE_DATA: `${PREFIX}/soil_moisture`,
  SOIL_MOISTURE_REQ: `${PREFIX}/moisture/request`,
  DHT11_DATA: `${PREFIX}/dht11`,
  DHT11_REQ: `${PREFIX}/dht/request`,
  PUMP_CONTROL: `${PREFIX}/pump/control`,
  PUMP_STATUS: `${PREFIX}/pump/status`,
  LOCATE_CONTROL: `${PREFIX}/locate/control`,
  LOCATE_STATUS: `${PREFIX}/locate/status`,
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
