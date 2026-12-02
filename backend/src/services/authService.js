const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const { isDbConnected } = require('../config/dbConfig');

const JWT_SECRET = process.env.JWT_SECRET || 'mini_smart_plant_pot_secret_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function ensureDbReady() {
  if (!isDbConnected()) {
    const err = new Error('Không thể kết nối PostgreSQL. Vui lòng bật PostgreSQL và kiểm tra file .env.');
    err.statusCode = 503;
    throw err;
  }
}

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

async function register({ fullName, email, phone, username, password, confirmPassword }) {
  ensureDbReady();

  if (!fullName || !email || !phone || !username || !password) {
    const err = new Error('Vui lòng điền đầy đủ Họ tên, Email, Số điện thoại, Tên đăng nhập và Mật khẩu.');
    err.statusCode = 400;
    throw err;
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    const err = new Error('Mật khẩu xác nhận không khớp.');
    err.statusCode = 400;
    throw err;
  }

  if (password.length < 6) {
    const err = new Error('Mật khẩu phải có ít nhất 6 ký tự.');
    err.statusCode = 400;
    throw err;
  }

  const existingUser = await userModel.findByUsername(username.trim());
  if (existingUser) {
    const err = new Error('Tên đăng nhập đã tồn tại.');
    err.statusCode = 409;
    throw err;
  }

  const existingEmail = await userModel.findByEmail(email.trim().toLowerCase());
  if (existingEmail) {
    const err = new Error('Địa chỉ email đã được sử dụng.');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = await userModel.createUser({
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    username: username.trim(),
    passwordHash,
  });

  const token = generateToken(newUser);
  return {
    token,
    user: {
      id: newUser.id,
      fullName: newUser.full_name,
      email: newUser.email,
      phone: newUser.phone,
      username: newUser.username,
    },
  };
}

async function login({ username, password }) {
  ensureDbReady();

  if (!username || !password) {
    const err = new Error('Vui lòng nhập tên đăng nhập và mật khẩu.');
    err.statusCode = 400;
    throw err;
  }

  const user = await userModel.findByUsername(username.trim());
  if (!user) {
    const err = new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
    err.statusCode = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    const err = new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
    err.statusCode = 401;
    throw err;
  }

  const token = generateToken(user);
  return {
    token,
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      username: user.username,
    },
  };
}

async function resetPassword({ email, newPassword }) {
  ensureDbReady();

  if (!email || !newPassword || newPassword.length < 6) {
    const err = new Error('Vui lòng nhập email và mật khẩu mới (tối thiểu 6 ký tự).');
    err.statusCode = 400;
    throw err;
  }

  const user = await userModel.findByEmail(email.trim().toLowerCase());
  if (!user) {
    const err = new Error('Không tìm thấy tài khoản với địa chỉ email này.');
    err.statusCode = 404;
    throw err;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await userModel.updatePasswordByEmail(email.trim().toLowerCase(), passwordHash);
  return { message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' };
}

async function getProfile(userId) {
  ensureDbReady();
  const user = await userModel.findById(userId);
  if (!user) {
    const err = new Error('Không tìm thấy thông tin người dùng.');
    err.statusCode = 404;
    throw err;
  }
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    username: user.username,
  };
}

module.exports = {
  register,
  login,
  resetPassword,
  getProfile,
};
