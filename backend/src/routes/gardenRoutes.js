const express = require('express');
const router = express.Router();
const gardenController = require('../controllers/gardenController');
const authMiddleware = require('../middlewares/authMiddleware');

// Bảo vệ tất cả API điều khiển & giám sát thiết bị bằng JWT (ID 7)
router.use(authMiddleware);

// 1. Lấy toàn bộ trạng thái hệ thống
router.get('/status', gardenController.getStatus);

// 2. Luồng 1: Yêu cầu kiểm tra độ ẩm đất
router.post('/check-moisture', gardenController.checkMoisture);

// 3. Luồng 2: Điều khiển bật/tắt máy bơm nước qua Relay
router.post('/pump', gardenController.togglePump);

// 4. Mục 2: Yêu cầu đọc nhiệt độ & độ ẩm không khí DHT11
router.post('/read-dht', gardenController.readDht);

// 5. Chức năng bấm Còi báo động / Relay định vị chậu cây
router.post('/locate', gardenController.toggleLocate);

module.exports = router;
