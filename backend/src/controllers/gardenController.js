const gardenService = require('../services/gardenService');

// GET /api/status
const getStatus = (req, res) => {
  try {
    const data = gardenService.getSystemStatus();
    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy trạng thái hệ thống',
      error: error.message,
    });
  }
};

// POST /api/check-moisture (Luồng 1: Kiểm tra độ ẩm đất + tự động gửi email nếu ẩm thấp)
const checkMoisture = (req, res) => {
  try {
    const result = gardenService.requestMoistureCheck(req.user?.email || null);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi yêu cầu đo độ ẩm đất',
      error: error.message,
    });
  }
};

// POST /api/pump (Luồng 2: Điều khiển máy bơm nước qua Relay)
const togglePump = (req, res) => {
  try {
    const { state } = req.body;
    const result = gardenService.controlPumpRelay(state);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi điều khiển máy bơm nước',
      error: error.message,
    });
  }
};

// POST /api/read-dht (Mục 2: Đọc dữ liệu DHT11)
const readDht = (req, res) => {
  try {
    const result = gardenService.requestDht11Read();
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi đọc dữ liệu cảm biến DHT11',
      error: error.message,
    });
  }
};

// POST /api/locate (Chức năng Còi báo động / Định vị chậu qua Relay)
const toggleLocate = (req, res) => {
  try {
    const { state } = req.body;
    const result = gardenService.controlLocateRelay(state);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi điều khiển Còi báo động / Định vị chậu',
      error: error.message,
    });
  }
};

module.exports = {
  getStatus,
  checkMoisture,
  togglePump,
  readDht,
  toggleLocate,
};
