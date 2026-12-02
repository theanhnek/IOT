# 🌿 Mini Smart Plant Pot — Hệ Thống Chậu Cây Thông Minh IoT ESP32

Dự án Full-Stack đáp ứng đầy đủ **8 / 8 chức năng** theo Báo cáo thuyết minh (Nhóm 15):
- **Frontend:** React 18 (Vite) + Socket.IO Client — gồm Đăng nhập, Đăng ký, Quên mật khẩu và Bảng điều khiển 4 chức năng.
- **Backend:** Node.js (Express) phân tầng chuẩn **Routes → Middlewares → Controllers → Services → Models → Config**, kết nối **PostgreSQL**, **MQTT Broker**, **Socket.IO**, và **Nodemailer**.
- **Firmware:** ESP32 (Arduino C++) tích hợp Soil Moisture, Relay + Pump, **LDR + Grow LED tự động tại chỗ**, DHT11, và Buzzer tìm chậu.

---

## 📁 Cấu Trúc Thư Mục

```text
d:\IOT\
├── backend/
│   ├── sql/
│   │   └── init.sql                     # Script tạo bảng users trên PostgreSQL
│   ├── src/
│   │   ├── config/
│   │   │   ├── dbConfig.js              # Kết nối PostgreSQL Pool & tự tạo bảng users
│   │   │   ├── mailConfig.js            # Cấu hình SMTP Nodemailer & ngưỡng cảnh báo
│   │   │   └── mqttConfig.js            # Cấu hình MQTT Broker & Topics (device/*)
│   │   ├── middlewares/
│   │   │   └── authMiddleware.js        # Xác thực JWT bảo vệ API điều khiển
│   │   ├── models/
│   │   │   ├── gardenState.js           # Trạng thái cảm biến & đánh giá Đỏ-Vàng-Xanh
│   │   │   └── userModel.js             # Truy vấn PostgreSQL cho bảng users
│   │   ├── services/
│   │   │   ├── authService.js           # Nghiệp vụ Đăng ký, Đăng nhập (bcrypt + JWT), Quên mật khẩu
│   │   │   ├── mailService.js           # Tự động gửi email cảnh báo khi độ ẩm đất thấp
│   │   │   ├── mqttService.js           # Lắng nghe MQTT từ ESP32, kích hoạt mail & Socket.IO
│   │   │   └── gardenService.js         # Nghiệp vụ Độ ẩm đất, Máy bơm, DHT11, Buzzer
│   │   ├── controllers/
│   │   │   ├── authController.js        # Controller Auth (/api/auth/*)
│   │   │   └── gardenController.js      # Controller Thiết bị (/api/*)
│   │   └── routes/
│   │       ├── authRoutes.js            # Routes Đăng ký / Đăng nhập / Quên mật khẩu
│   │       └── gardenRoutes.js          # Routes Điều khiển & Giám sát (có JWT middleware)
│   ├── .env                             # Cấu hình DB, JWT, MQTT, Nodemailer
│   ├── .env.example                     # Mẫu biến môi trường
│   └── server.js                        # Entry point Express + Socket.IO
│
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── LoginPage.jsx            # Trang Đăng nhập (Wireframe Hình 3)
│       │   ├── RegisterPage.jsx         # Trang Đăng ký tài khoản (Wireframe Hình 4)
│       │   ├── ForgotPasswordPage.jsx   # Trang Quên mật khẩu
│       │   └── DashboardPage.jsx        # Trang chủ Dashboard (Wireframe Hình 5)
│       ├── components/
│       │   ├── MoistureCard.jsx         # ID 1: Cảm biến độ ẩm đất
│       │   ├── PumpCard.jsx             # ID 2: Máy bơm nước + Relay
│       │   ├── DhtCard.jsx              # ID 4: Cảm biến DHT11
│       │   └── LocateCard.jsx           # ID 5: Còi báo động / Định vị chậu
│       ├── services/
│       │   ├── authApi.js               # Gọi API Auth & lưu JWT session
│       │   └── gardenApi.js             # Gọi API thiết bị kèm Authorization Bearer Token
│       ├── styles/
│       │   └── Auth.css                 # Giao diện trang Đăng nhập / Đăng ký
│       ├── App.jsx
│       └── App.css
│
└── esp32_firmware/
    └── esp32_smart_garden.ino           # Firmware ESP32 (gồm ID 1, 2, 3 LDR+LED, 4, 5)
```

---

## ⚙️ Cấu Hình Trước Khi Chạy

1. **PostgreSQL (ID 7):**
   - Tạo database tên `smart_plant_pot` trên PostgreSQL (pgAdmin hoặc `CREATE DATABASE smart_plant_pot;`).
   - Cập nhật `PGUSER`, `PGPASSWORD`, `PGDATABASE` trong `backend/.env`.
   - Khi chạy Backend, bảng `users` sẽ tự động được tạo (hoặc chạy thủ công `backend/sql/init.sql`).

2. **Nodemailer Email Cảnh Báo (ID 6):**
   - Cập nhật `MAIL_USER` (Gmail) và `MAIL_PASS` (Gmail App Password 16 ký tự) trong `backend/.env`.
   - Khi độ ẩm đất xuống dưới `35%`, Backend tự động gửi email cảnh báo tới email của tài khoản đăng nhập (hoặc `ALERT_EMAIL` trong `.env`).

3. **Khởi chạy:**
   - **Backend:** `cd d:\IOT\backend` → `npm start` (chạy tại `http://localhost:5000`)
   - **Frontend:** `cd d:\IOT\frontend` → `npm run dev` (chạy tại `http://localhost:3000`)
