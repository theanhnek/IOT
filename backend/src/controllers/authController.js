const authService = require('../services/authService');

const register = async (req, res) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      ...result,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Lỗi khi đăng ký tài khoản',
    });
  }
};

const login = async (req, res) => {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công!',
      ...result,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Lỗi khi đăng nhập',
    });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const result = await authService.resetPassword(req.body);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Lỗi khi đặt lại mật khẩu',
    });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await authService.getProfile(req.user.id);
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Lỗi khi lấy thông tin tài khoản',
    });
  }
};

module.exports = {
  register,
  login,
  forgotPassword,
  getMe,
};
