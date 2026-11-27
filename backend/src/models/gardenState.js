// Lưu trữ trạng thái hiện tại của toàn hệ thống IoT
const systemState = {
  soilMoisture: {
    value: 72,
    status: 'good', // 'bad' (<35%), 'medium' (35-60%), 'good' (>60%)
    lastUpdated: new Date().toISOString(),
  },
  pumpRelay: false, // false: OFF, true: ON
  dht11: {
    temperature: 27.8,
    humidity: 68,
    lastUpdated: new Date().toISOString(),
  },
  locateRelay: false, // false: OFF, true: ON
  mqttConnected: false,
};

// Hàm phân loại trạng thái độ ẩm đất (Đỏ - Vàng - Xanh)
function evaluateMoisture(val) {
  if (val < 35) return 'bad';
  if (val <= 60) return 'medium';
  return 'good';
}

module.exports = {
  systemState,
  evaluateMoisture,
};
