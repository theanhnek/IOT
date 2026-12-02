const { TOPICS } = require('../config/mqttConfig');
const { systemState, evaluateMoisture } = require('../models/gardenState');
const { publishMessage, emitSocketEvent } = require('./mqttService');
const { sendLowMoistureAlert } = require('./mailService');

let locateAutoOffTimer = null;

// 1. Lấy toàn bộ trạng thái hiện tại
function getSystemStatus() {
  return systemState;
}

// 2. Luồng 1: Yêu cầu đo độ ẩm đất từ cảm biến
function requestMoistureCheck(userEmail = null) {
  publishMessage(TOPICS.SOIL_MOISTURE_REQ, 'READ');

  // Chế độ mô phỏng fallback (để test ngay cả khi chưa cắm ESP32 thật)
  setTimeout(async () => {
    const testValues = [24, 48, 76, 18, 55, 82, 32, 68];
    const simulatedVal = testValues[Math.floor(Math.random() * testValues.length)];
    systemState.soilMoisture = {
      value: simulatedVal,
      status: evaluateMoisture(simulatedVal),
      lastUpdated: new Date().toISOString(),
    };
    emitSocketEvent('moisture_update', systemState.soilMoisture);

    // Tự động gửi email cảnh báo khi độ ẩm đất thấp (< 35%)
    const mailResult = await sendLowMoistureAlert(simulatedVal, userEmail);
    if (mailResult.sent) {
      emitSocketEvent('email_alert', {
        moisture: simulatedVal,
        recipient: mailResult.recipient,
        sentAt: new Date().toISOString(),
      });
    }
  }, 400);

  return {
    message: 'Đã gửi yêu cầu đọc cảm biến độ ẩm đất',
    currentMoisture: systemState.soilMoisture,
  };
}

// 3. Luồng 2: Điều khiển bật/tắt máy bơm nước qua Relay
function controlPumpRelay(requestedState) {
  const newState = typeof requestedState === 'boolean' ? requestedState : !systemState.pumpRelay;
  systemState.pumpRelay = newState;

  const command = newState ? 'ON' : 'OFF';
  publishMessage(TOPICS.PUMP_CONTROL, command);
  emitSocketEvent('pump_update', { pumpRelay: systemState.pumpRelay });

  return {
    message: `Đã ${newState ? 'BẬT' : 'TẮT'} máy bơm tưới cây`,
    pumpRelay: systemState.pumpRelay,
  };
}

// 4. Mục 2: Yêu cầu đọc dữ liệu nhiệt độ & độ ẩm không khí DHT11
function requestDht11Read() {
  publishMessage(TOPICS.DHT11_REQ, 'READ');

  setTimeout(() => {
    const simTemp = parseFloat((24 + Math.random() * 9).toFixed(1));
    const simHumid = Math.floor(50 + Math.random() * 35);
    systemState.dht11 = {
      temperature: simTemp,
      humidity: simHumid,
      lastUpdated: new Date().toISOString(),
    };
    emitSocketEvent('dht_update', systemState.dht11);
  }, 400);

  return {
    message: 'Đã gửi yêu cầu đọc cảm biến DHT11',
    currentDht: systemState.dht11,
  };
}

// 5. Chức năng Còi báo động / Định vị chậu cây qua Relay
function controlLocateRelay(requestedState) {
  const newState = typeof requestedState === 'boolean' ? requestedState : !systemState.locateRelay;
  systemState.locateRelay = newState;

  const command = newState ? 'ON' : 'OFF';
  publishMessage(TOPICS.LOCATE_CONTROL, command);
  emitSocketEvent('locate_update', { locateRelay: systemState.locateRelay });

  // Tự động tắt sau 8 giây nếu đang bật để bảo vệ thiết bị
  if (newState) {
    clearTimeout(locateAutoOffTimer);
    locateAutoOffTimer = setTimeout(() => {
      if (systemState.locateRelay) {
        systemState.locateRelay = false;
        publishMessage(TOPICS.LOCATE_CONTROL, 'OFF');
        emitSocketEvent('locate_update', { locateRelay: false });
        console.log('[Garden Service] Tự động ngắt Còi/Relay định vị sau 8 giây.');
      }
    }, 8000);
  } else {
    clearTimeout(locateAutoOffTimer);
  }

  return {
    message: `Đã ${newState ? 'BẬT' : 'TẮT'} Còi báo động / Định vị chậu`,
    locateRelay: systemState.locateRelay,
  };
}

module.exports = {
  getSystemStatus,
  requestMoistureCheck,
  controlPumpRelay,
  requestDht11Read,
  controlLocateRelay,
};
