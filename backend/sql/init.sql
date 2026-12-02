-- Tạo bảng users lưu trữ thông tin tài khoản cho hệ thống Mini Smart Plant Pot
-- Có thể chạy file này trực tiếp trong pgAdmin hoặc psql
-- (Ngoài ra Backend cũng tự động tạo bảng này nếu chưa tồn tại khi khởi chạy)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(20) NOT NULL,
  username VARCHAR(60) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
