# 📘 GIẢI THÍCH CHI TIẾT CÁC LUỒNG HOẠT ĐỘNG — MINI SMART PLANT POT

Tài liệu này mô tả chi tiết từng luồng dữ liệu, luồng điều khiển và các file code tương ứng cho đầy đủ **8 chức năng** của hệ thống **Mini Smart Plant Pot** (ESP32 + MQTT + Node.js/Express + PostgreSQL + Nodemailer + React).

---

## 1. Tổng Quan Kiến Trúc Hệ Thống

```mermaid
flowchart LR
  subgraph HW["Khối Phần Cứng (Tại Chậu Cây)"]
    SOIL["CB Độ ẩm đất (GPIO 34)"]
    LDR["CB Ánh sáng LDR (GPIO 35)"]
    DHT["CB DHT11 (GPIO 4)"]
    ESP["Board ESP32"]
    PUMP["Relay + Máy bơm (GPIO 26)"]
    LED["LED Quang hợp (GPIO 27)"]
    BUZZER["Còi Buzzer (GPIO 25)"]

    SOIL --> ESP
    DHT --> ESP
    LDR -->|"Xử lý tại chỗ"| ESP
    ESP -->|"Tự động bật/tắt"| LED
    ESP --> PUMP
    ESP --> BUZZER
  end

  MQTT["MQTT Broker (HiveMQ / Mosquitto)"]

  subgraph BE["Backend (Node.js + Express)"]
    ROUTES["Routes & Auth Middleware (JWT)"]
    CTRL["Controllers"]
    SVC["Services (Garden / Auth / MQTT / Mail)"]
    DB[("PostgreSQL (users)")]
    MAIL["Nodemailer (SMTP Gmail)"]

    ROUTES --> CTRL --> SVC
    SVC <--> DB
    SVC --> MAIL
  end

  FE["Frontend (React + Vite)"]

  ESP <-->|"MQTT Pub / Sub"| MQTT
  MQTT <-->|"MQTT Client"| SVC
  FE <-->|"REST API (HTTP + JWT)"| ROUTES
  SVC -->|"Socket.IO Realtime"| FE
```

---

## 2. Chi Tiết Từng Luồng Chức Năng

### 🌱 Luồng 1 (ID 1): Cảm Biến Độ Ẩm Đất (`Input 1 → ESP32 → MQTT → Backend → Frontend`)

#### A. Luồng tự động gửi định kỳ (mỗi 5 giây)
1. **ESP32 (`esp32_firmware/esp32_smart_garden.ino`):**
   - Trong `loop()`, cứ mỗi 5 giây hàm `readAndSendSoilMoisture()` đọc giá trị Analog từ chân `SOIL_MOISTURE_PIN` (GPIO 34, thang `0–4095`).
   - Quy đổi sang phần trăm `0–100%` bằng `map(rawValue, 4095, 1200, 0, 100)`.
   - Publish giá trị `%` lên MQTT Broker ở topic **`device/soil`**.
2. **Backend (`backend/src/services/mqttService.js`):**
   - Lắng nghe sự kiện `mqttClient.on('message')` tại topic `device/soil`.
   - Đánh giá mức độ ẩm qua hàm `evaluateMoisture()` trong `backend/src/models/gardenState.js`:
     - `< 35%` → `bad` (🔴 Đỏ — Xấu, quá khô)
     - `35% – 60%` → `medium` (🟡 Vàng — Trung bình)
     - `> 60%` → `good` (🟢 Xanh — Rất tốt)
   - Lưu vào `systemState.soilMoisture` và phát sự kiện Socket.IO **`moisture_update`** lên Web.
   - Đồng thời kích hoạt **Luồng 6 (Nodemailer)** nếu độ ẩm `< 35%`.
3. **Frontend (`frontend/src/pages/DashboardPage.jsx` → `frontend/src/components/MoistureCard.jsx`):**
   - Nhận sự kiện Socket.IO `moisture_update`, cập nhật state `moisture`.
   - Vòng tròn SVG Gauge tự động đổi độ dài và màu sắc theo 3 cấp độ Đỏ / Vàng / Xanh.

#### B. Luồng người dùng bấm nút "Kiểm Tra Độ Ẩm Ngay"
1. Người dùng nhấn nút trên `MoistureCard.jsx` → gọi `checkMoistureApi()` (`frontend/src/services/gardenApi.js`).
2. Gửi `POST /api/check-moisture` kèm header `Authorization: Bearer <token>`.
3. `authMiddleware.js` kiểm tra JWT hợp lệ → `gardenController.checkMoisture` → `gardenService.requestMoistureCheck()`.
4. Backend publish lệnh `"READ"` lên topic **`device/soil/request`**.
5. ESP32 nhận lệnh tại `mqttCallback()` → gọi ngay `readAndSendSoilMoisture()` để trả dữ liệu mới lên `device/soil`.

---

### 💧 Luồng 2 (ID 2): Máy Bơm Mini + Module Relay (`Frontend → Backend → MQTT → ESP32 → Output 1`)

```mermaid
sequenceDiagram
  participant User as Người dùng (React)
  participant BE as Express Backend
  participant MQTT as MQTT Broker
  participant ESP as Board ESP32 + Relay

  User->>BE: POST /api/pump { state: true } + JWT
  BE->>BE: authMiddleware xác thực JWT
  BE->>MQTT: Publish topic "device/pump" = "ON"
  BE-->>User: Socket.IO "pump_update" { pumpRelay: true }
  MQTT->>ESP: Gửi lệnh "ON"
  ESP->>ESP: digitalWrite(RELAY_PUMP_PIN, HIGH) -> Bơm chạy
  ESP->>MQTT: Publish topic "device/pump/status" = "ON"
```

1. **Frontend:** Người dùng nhấn nút **Bật / Tắt Máy Bơm Tưới Cây** trong `PumpCard.jsx` → gọi `togglePumpApi(nextState)` gửi `POST /api/pump` kèm `{ state: true/false }`.
2. **Backend:**
   - `gardenRoutes.js` kiểm tra JWT qua `authMiddleware.js`.
   - `gardenController.togglePump` gọi `gardenService.controlPumpRelay(state)`.
   - Cập nhật `systemState.pumpRelay`, publish `"ON"` hoặc `"OFF"` lên topic **`device/pump`**, và phát Socket.IO **`pump_update`** để đồng bộ mọi trình duyệt đang mở.
3. **ESP32:**
   - `mqttCallback()` nhận topic `device/pump`.
   - Nếu `"ON"` → `digitalWrite(RELAY_PUMP_PIN, HIGH)` đóng Relay bật máy bơm.
   - Nếu `"OFF"` → `digitalWrite(RELAY_PUMP_PIN, LOW)` ngắt Relay tắt máy bơm.
   - Publish phản hồi lên topic **`device/pump/status`**.

---

### ☀️ Luồng 3 (ID 3): Cảm Biến Ánh Sáng LDR → Đèn LED Quang Hợp (`Xử lý tại chỗ trên ESP32`)

- **File xử lý:** `esp32_firmware/esp32_smart_garden.ino` (hàm `handleAutoGrowLight()`).
- **Đặc điểm:** Chạy **100% tại chỗ trên ESP32**, không đi qua MQTT hay Web Server (vẫn hoạt động bình thường kể cả khi mất WiFi).
- **Quy trình:**
  1. Trong mỗi chu kỳ `loop()` (và cả trong `reconnect()`), ESP32 đọc giá trị từ chân `LDR_PIN` (GPIO 35).
  2. So sánh với ngưỡng tối `LDR_DARK_THRESHOLD` (mặc định `2500`):
     - Nếu `lightValue >= 2500` (trời tối / ánh sáng yếu) → `digitalWrite(LED_GROW_PIN, HIGH)` tự động **BẬT** đèn LED quang hợp (GPIO 27).
     - Nếu đủ ánh sáng → `digitalWrite(LED_GROW_PIN, LOW)` tự động **TẮT** đèn LED.

---

### 🌡️ Luồng 4 (ID 4): Cảm Biến DHT11 (`Input 3 → ESP32 → MQTT → Backend → Frontend`)

1. **ESP32:** Định kỳ mỗi 5 giây (hoặc khi nhận lệnh `"READ"` từ `device/dht/request`), hàm `readAndSendDHT11()` đọc nhiệt độ (`°C`) và độ ẩm không khí (`%RH`) từ chân `DHTPIN` (GPIO 4).
2. ESP32 đóng gói JSON `{"temperature": 27.8, "humidity": 68}` và publish lên topic **`device/dht`**.
3. **Backend (`mqttService.js`):** Nhận JSON từ `device/dht`, cập nhật `systemState.dht11` và phát Socket.IO **`dht_update`**.
4. **Frontend (`DashboardPage.jsx` → `DhtCard.jsx`):** Nhận `dht_update`, hiển thị số liệu nhiệt độ, độ ẩm không khí và tự động gán nhãn trạng thái (`Mát Mẻ / Dễ Chịu / Nắng Nóng`, `Hanh Khô / Lý Tưởng / Độ Ẩm Cao`).

---

### 🔔 Luồng 5 (ID 5): Còi Báo Động / Định Vị Chậu (`Frontend → Backend → MQTT → ESP32 → Buzzer`)

1. **Frontend:** Người dùng nhấn nút **Bấm Relay Định Vị Chậu** trong `LocateCard.jsx` → gọi `toggleLocateApi(nextState)` gửi `POST /api/locate`.
2. **Backend (`gardenService.controlLocateRelay`):**
   - Publish `"ON"` / `"OFF"` lên topic **`device/buzzer`** và phát Socket.IO **`locate_update`**.
   - **Cơ chế tự động ngắt an toàn:** Nếu đang bật, Backend tự đặt `setTimeout` **8 giây**; hết 8 giây nếu người dùng chưa tắt sẽ tự động gửi `"OFF"` xuống `device/buzzer` để tránh kêu còi liên tục.
3. **ESP32:** Nhận lệnh tại `device/buzzer` → điều khiển `digitalWrite(BUZZER_PIN, HIGH/LOW)` (GPIO 25) phát/tắt âm thanh và phản hồi về `device/buzzer/status`.

---

### 📧 Luồng 6 (ID 6): Thông Báo Email Tự Động Bằng Nodemailer

- **Các file liên quan:** `backend/src/config/mailConfig.js`, `backend/src/services/mailService.js`, `backend/src/services/mqttService.js`.
- **Quy trình:**
  1. Khi Backend nhận được giá trị độ ẩm đất mới (từ MQTT `device/soil` hoặc khi bấm kiểm tra).
  2. Gọi `sendLowMoistureAlert(moistureValue, userEmail)`.
  3. Kiểm tra 3 điều kiện:
     - **Ngưỡng cảnh báo:** `moistureValue < MOISTURE_ALERT_THRESHOLD` (mặc định `< 35%`).
     - **Chống spam (Cooldown):** Thời gian từ lần gửi trước phải lớn hơn `EMAIL_ALERT_COOLDOWN_MINUTES` (mặc định `5 phút`).
     - **Email người nhận:** Ưu tiên email tài khoản đang đăng nhập → hoặc email người dùng mới nhất trong PostgreSQL → hoặc `ALERT_EMAIL` trong `.env`.
  4. Dùng `nodemailer` gửi email HTML cảnh báo độ ẩm đất thấp qua SMTP (Gmail App Password).
  5. Sau khi gửi thành công, Backend phát sự kiện Socket.IO **`email_alert`** để hiện thông báo ngay trên giao diện React.

---

### 🔐 Luồng 7 (ID 7): Bảo Mật Hệ Thống (PostgreSQL + JWT + Đăng Nhập / Đăng Ký)

```mermaid
sequenceDiagram
  participant FE as React (Login / Register)
  participant BE as Express Auth Routes
  participant SVC as authService (bcrypt + JWT)
  participant DB as PostgreSQL (users)

  FE->>BE: POST /api/auth/register (fullName, email, phone, username, password)
  BE->>SVC: Kiểm tra trùng username/email & mã hóa bcrypt
  SVC->>DB: INSERT INTO users (...)
  DB-->>SVC: Trả về user mới
  SVC-->>FE: Trả về { token (JWT), user }
  FE->>FE: Lưu token vào localStorage & mở Dashboard
```

1. **Khởi tạo Database (`backend/src/config/dbConfig.js`):** Khi khởi chạy `server.js`, hàm `initDatabase()` tự động kiểm tra kết nối PostgreSQL và tạo bảng `users` (khớp `backend/sql/init.sql`) nếu chưa có.
2. **Đăng ký (`POST /api/auth/register`):**
   - `RegisterPage.jsx` gửi `fullName`, `email`, `phone`, `username`, `password`, `confirmPassword`.
   - `authService.register()` kiểm tra hợp lệ, kiểm tra trùng `username` / `email` trong PostgreSQL (`userModel.js`), băm mật khẩu bằng `bcryptjs` (`salt = 10`), lưu vào bảng `users` và trả về JWT Token.
3. **Đăng nhập (`POST /api/auth/login`):**
   - `LoginPage.jsx` gửi `username`, `password`.
   - `authService.login()` tìm user trong PostgreSQL, đối chiếu mật khẩu bằng `bcrypt.compare()`, ký JWT Token (`JWT_SECRET`, hạn `7d`) và trả về cho React.
4. **Quên mật khẩu (`POST /api/auth/forgot-password`):**
   - `ForgotPasswordPage.jsx` gửi `email` và `newPassword` → mã hóa `bcrypt` và cập nhật lại `password_hash` trong PostgreSQL.
5. **Bảo vệ API điều khiển (`backend/src/middlewares/authMiddleware.js`):**
   - Mọi request tới `/api/status`, `/api/check-moisture`, `/api/pump`, `/api/read-dht`, `/api/locate` đều phải đi qua `authMiddleware`.
   - Frontend (`gardenApi.js`) tự động gắn header `Authorization: Bearer <token>`. Nếu không có token hoặc token sai/hết hạn, Backend trả về HTTP `401 Unauthorized`.

---

## 3. Bảng Tra Cứu Nhanh (API, Socket.IO & MQTT Topics)

### A. REST API Endpoints (`http://localhost:5000`)

| Method | Endpoint | Bảo vệ JWT | Chức năng |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Không | Đăng ký tài khoản mới vào PostgreSQL |
| `POST` | `/api/auth/login` | Không | Đăng nhập và nhận JWT Token |
| `POST` | `/api/auth/forgot-password` | Không | Đặt lại mật khẩu theo Email |
| `GET` | `/api/auth/me` | Có | Lấy thông tin người dùng đang đăng nhập |
| `GET` | `/api/status` | Có | Lấy toàn bộ trạng thái cảm biến & Relay |
| `POST` | `/api/check-moisture` | Có | Yêu cầu ESP32 đọc độ ẩm đất ngay |
| `POST` | `/api/pump` | Có | Bật/Tắt máy bơm nước (`{ state: true/false }`) |
| `POST` | `/api/read-dht` | Có | Yêu cầu ESP32 đọc DHT11 ngay |
| `POST` | `/api/locate` | Có | Bật/Tắt còi báo động định vị chậu (`{ state: true/false }`) |

### B. MQTT Topics (Đồng bộ Hình 6 Báo cáo)

| Topic | Chiều truyền | Nội dung Payload |
| :--- | :--- | :--- |
| `device/soil` | ESP32 → Backend | Số `%` độ ẩm đất (vd: `72`) |
| `device/soil/request` | Backend → ESP32 | `"READ"` |
| `device/dht` | ESP32 → Backend | JSON `{"temperature": 27.8, "humidity": 68}` |
| `device/dht/request` | Backend → ESP32 | `"READ"` |
| `device/pump` | Backend → ESP32 | `"ON"` hoặc `"OFF"` |
| `device/pump/status` | ESP32 → Backend | `"ON"` hoặc `"OFF"` |
| `device/buzzer` | Backend → ESP32 | `"ON"` hoặc `"OFF"` |
| `device/buzzer/status` | ESP32 → Backend | `"ON"` hoặc `"OFF"` |

### C. Sự Kiện Realtime (Socket.IO: Backend → React)

| Tên sự kiện | Dữ liệu truyền | Mục đích |
| :--- | :--- | :--- |
| `init_state` | Toàn bộ `systemState` | Đồng bộ trạng thái ngay khi mở Dashboard |
| `moisture_update` | `{ value, status, lastUpdated }` | Cập nhật vòng đo độ ẩm đất theo thời gian thực |
| `dht_update` | `{ temperature, humidity, lastUpdated }` | Cập nhật nhiệt độ & độ ẩm không khí DHT11 |
| `pump_update` | `{ pumpRelay }` | Đồng bộ trạng thái Bật/Tắt máy bơm |
| `locate_update` | `{ locateRelay }` | Đồng bộ trạng thái Bật/Tắt còi tìm chậu |
| `mqtt_status` | `{ connected }` | Hiển thị trạng thái kết nối MQTT Broker trên Header |
| `email_alert` | `{ moisture, recipient, sentAt }` | Hiện thông báo khi hệ thống vừa gửi email cảnh báo |
