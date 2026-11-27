# 🌿 Hệ Thống Giám Sát & Điều Khiển Nông Nghiệp Thông Minh IoT ESP32

Dự án Full-stack được tổ chức theo kiến trúc phân tầng chuẩn (**Routes → Controllers → Services → Models**):
- **Frontend:** React 18 (Vite) tách biệt `components/` và `services/`.
- **Backend:** Node.js (Express Framework) phân tầng `routes/`, `controllers/`, `services/`, `models/`, `config/`.
- **Firmware:** ESP32 (Arduino C++) kết nối WiFi, MQTT Broker, đọc cảm biến và điều khiển Relay.

---

## 📁 Cấu Trúc Thư Mục Chuẩn MVC / Layered

```text
d:\IOT\
├── backend/                              # Mã nguồn Node.js Express Backend
│   ├── src/
│   │   ├── config/
│   │   │   └── mqttConfig.js             # Cấu hình kết nối MQTT Broker & Topics
│   │   ├── models/
│   │   │   └── gardenState.js            # Quản lý State hệ thống & đánh giá mức độ ẩm
│   │   ├── services/
│   │   │   ├── mqttService.js            # Xử lý kết nối MQTT, Subscribe/Publish & Socket.IO
│   │   │   └── gardenService.js          # Nghiệp vụ 4 luồng (Độ ẩm, Máy bơm, DHT11, Định vị)
│   │   ├── controllers/
│   │   │   └── gardenController.js       # Điều phối HTTP Request/Response
│   │   └── routes/
│   │       └── gardenRoutes.js           # Định nghĩa các Endpoint REST API (/api/...)
│   ├── .env                              # Biến môi trường (PORT, MQTT_BROKER_URL)
│   ├── package.json
│   └── server.js                         # Entry point khởi chạy Express & Socket.IO
│
├── frontend/                             # Mã nguồn React Frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── MoistureCard.jsx          # Component Cột 1: Cảm biến độ ẩm đất
│   │   │   ├── PumpCard.jsx              # Component Cột 2: Máy bơm nước (Relay 1)
│   │   │   ├── DhtCard.jsx               # Component Cột 3: Nhiệt độ & Độ ẩm khí (DHT11)
│   │   │   └── LocateCard.jsx            # Component Cột 4: Định vị chậu cây (Relay 2)
│   │   ├── services/
│   │   │   └── gardenApi.js              # Các hàm gọi REST API xuống Express Backend
│   │   ├── App.jsx                       # Component chính kết nối Socket.IO & ghép 4 cột
│   │   ├── App.css                       # Style giao diện, hiệu ứng sóng nước, radar
│   │   ├── index.css                     # Reset CSS & Background
│   │   └── main.jsx                      # Điểm khởi chạy React 18
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── esp32_firmware/                       # Mã nguồn nạp vào Board ESP32
│   └── esp32_smart_garden.ino            # Code Arduino C++ đọc cảm biến & đóng ngắt Relay
├── index.html                            # Bản HTML tĩnh độc lập
└── README.md                             # Tài liệu hướng dẫn
```

---

## 🚀 Hướng Dẫn Khởi Chạy Nhanh

### Bước 1: Khởi động Backend (Express Server)
Mở Terminal thứ 1:
```bash
cd d:\IOT\backend
npm start
```
> Server chạy tại: **http://localhost:5000**

### Bước 2: Khởi động Frontend (React App)
Mở Terminal thứ 2:
```bash
cd d:\IOT\frontend
npm run dev
```
> Giao diện React mở tại: **http://localhost:3000**
