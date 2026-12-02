const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./src/routes/authRoutes');
const gardenRoutes = require('./src/routes/gardenRoutes');
const { initDatabase } = require('./src/config/dbConfig');
const { initMqtt } = require('./src/services/mqttService');
const { systemState } = require('./src/models/gardenState');

const app = express();
const server = http.createServer(app);

// Cấu hình Socket.IO cho phép giao tiếp thời gian thực với React Frontend
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Đăng ký Routes API
app.use('/api/auth', authRoutes);
app.use('/api', gardenRoutes);

// Khởi tạo PostgreSQL Database & dịch vụ MQTT
initDatabase();
initMqtt(io);

// Quản lý kết nối Socket.IO từ React Frontend
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client đã kết nối: ${socket.id}`);

  // Gửi ngay trạng thái hiện tại cho client vừa mở trang web
  socket.emit('init_state', systemState);

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client ngắt kết nối: ${socket.id}`);
  });
});

// Khởi chạy Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('=======================================================');
  console.log(`🚀 Mini Smart Plant Pot Backend chạy tại: http://localhost:${PORT}`);
  console.log('📂 Kiến trúc: Routes -> Middlewares -> Controllers -> Services -> Models');
  console.log('=======================================================');
});
