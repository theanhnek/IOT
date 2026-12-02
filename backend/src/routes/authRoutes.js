const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

// Đăng ký tài khoản (lưu PostgreSQL)
router.post('/register', authController.register);

// Đăng nhập tài khoản (trả về JWT)
router.post('/login', authController.login);

// Quên mật khẩu / Đặt lại mật khẩu
router.post('/forgot-password', authController.forgotPassword);

// Lấy thông tin tài khoản hiện tại (cần JWT)
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
