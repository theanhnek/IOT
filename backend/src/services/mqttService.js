const mqtt = require('mqtt');
const { MQTT_BROKER_URL, TOPICS, mqttOptions } = require('../config/mqttConfig');
const { systemState, evaluateMoisture } = require('../models/gardenState');
const { sendLowMoistureAlert } = require('./mailService');

let mqttClient = null;
let ioInstance = null;

// Khởi tạo kết nối MQTT và gắn với Socket.IO
function initMqtt(io) {
  ioInstance = io;
  console.log(`[MQTT Service] Đang kết nối tới Broker: ${MQTT_BROKER_URL}...`);

  mqttClient = mqtt.connect(MQTT_BROKER_URL, mqttOptions);

  mqttClient.on('connect', () => {
    systemState.mqttConnected = true;
    console.log('[MQTT Service] Đã kết nối thành công tới MQTT Broker!');

    const subscribeTopics = [
      TOPICS.SOIL_MOISTURE_DATA,
      TOPICS.DHT11_DATA,
      TOPICS.PUMP_STATUS,
      TOPICS.LOCATE_STATUS,
    ];

    mqttClient.subscribe(subscribeTopics, (err) => {
      if (!err) {
        console.log(`[MQTT Service] Đã đăng ký nhận dữ liệu từ các topic:\n - ${subscribeTopics.join('\n - ')}`);
      } else {
        console.error('[MQTT Service] Lỗi khi subscribe:', err);
      }
    });

    if (ioInstance) {
      ioInstance.emit('mqtt_status', { connected: true });
    }
  });

  mqttClient.on('error', (err) => {
    console.error('[MQTT Service] Lỗi kết nối:', err.message);
    systemState.mqttConnected = false;
    if (ioInstance) {
      ioInstance.emit('mqtt_status', { connected: false });
    }
  });

  mqttClient.on('close', () => {
    systemState.mqttConnected = false;
    if (ioInstance) {
      ioInstance.emit('mqtt_status', { connected: false });
    }
  });

  // Lắng nghe gói tin gửi lên từ Board ESP32
  mqttClient.on('message', (topic, message) => {
    const msgStr = message.toString();
    console.log(`[MQTT IN] [${topic}]: ${msgStr}`);

    try {
      // 1. Luồng 1: Nhận dữ liệu Cảm biến độ ẩm đất
      if (topic === TOPICS.SOIL_MOISTURE_DATA) {
        let val;
        try {
          const parsed = JSON.parse(msgStr);
          val = parsed.moisture ?? parsed.value ?? Number(msgStr);
        } catch {
          val = Number(msgStr);
        }

        if (!isNaN(val)) {
          const roundedVal = Math.round(val);
          systemState.soilMoisture = {
            value: roundedVal,
            status: evaluateMoisture(roundedVal),
            lastUpdated: new Date().toISOString(),
          };
          if (ioInstance) {
            ioInstance.emit('moisture_update', systemState.soilMoisture);
          }

          // ID 6: Tự động gửi email cảnh báo khi độ ẩm đất xuống thấp (< 35%)
          sendLowMoistureAlert(roundedVal).then((mailResult) => {
            if (mailResult.sent && ioInstance) {
              ioInstance.emit('email_alert', {
                moisture: roundedVal,
                recipient: mailResult.recipient,
                sentAt: new Date().toISOString(),
              });
            }
          });
        }
      }

      // 2. Mục 2: Nhận dữ liệu Cảm biến DHT11
      else if (topic === TOPICS.DHT11_DATA) {
        const parsed = JSON.parse(msgStr);
        systemState.dht11 = {
          temperature: parseFloat(parsed.temperature ?? parsed.temp ?? 28),
          humidity: parseInt(parsed.humidity ?? parsed.humid ?? 65),
          lastUpdated: new Date().toISOString(),
        };
        if (ioInstance) {
          ioInstance.emit('dht_update', systemState.dht11);
        }
      }

      // 3. Luồng 2: Nhận phản hồi trạng thái Máy bơm
      else if (topic === TOPICS.PUMP_STATUS) {
        const state = msgStr.toUpperCase() === 'ON' || msgStr === '1' || msgStr === 'true';
        systemState.pumpRelay = state;
        if (ioInstance) {
          ioInstance.emit('pump_update', { pumpRelay: systemState.pumpRelay });
        }
      }

      // 4. Nhận phản hồi trạng thái Còi báo động / Định vị chậu
      else if (topic === TOPICS.LOCATE_STATUS) {
        const state = msgStr.toUpperCase() === 'ON' || msgStr === '1' || msgStr === 'true';
        systemState.locateRelay = state;
        if (ioInstance) {
          ioInstance.emit('locate_update', { locateRelay: systemState.locateRelay });
        }
      }
    } catch (err) {
      console.error('[MQTT Service] Lỗi xử lý gói tin:', err);
    }
  });
}

// Hàm gửi lệnh MQTT xuống ESP32
function publishMessage(topic, payload) {
  if (mqttClient && mqttClient.connected) {
    mqttClient.publish(topic, payload, { qos: 1 });
    console.log(`[MQTT OUT] [${topic}]: ${payload}`);
    return true;
  }
  return false;
}

// Hàm phát sự kiện Socket.IO tới tất cả trình duyệt Web
function emitSocketEvent(event, data) {
  if (ioInstance) {
    ioInstance.emit(event, data);
  }
}

module.exports = {
  initMqtt,
  publishMessage,
  emitSocketEvent,
};
