import React, { useState } from 'react';
import { registerApi } from '../services/authApi';
import '../styles/Auth.css';

function RegisterPage({ onRegisterSuccess, onGoLogin }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    try {
      const data = await registerApi(form);
      onRegisterSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title center">Đăng ký tài khoản</h1>

        {error && <div className="auth-alert error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="auth-input"
            placeholder="Họ và tên"
            value={form.fullName}
            onChange={handleChange('fullName')}
            required
          />
          <input
            type="email"
            className="auth-input"
            placeholder="Địa chỉ email"
            value={form.email}
            onChange={handleChange('email')}
            required
          />
          <input
            type="tel"
            className="auth-input"
            placeholder="Số điện thoại"
            value={form.phone}
            onChange={handleChange('phone')}
            required
          />
          <input
            type="text"
            className="auth-input"
            placeholder="Tên đăng nhập"
            value={form.username}
            onChange={handleChange('username')}
            required
          />
          <input
            type="password"
            className="auth-input"
            placeholder="Mật khẩu"
            value={form.password}
            onChange={handleChange('password')}
            required
          />
          <input
            type="password"
            className="auth-input"
            placeholder="Xác nhận mật khẩu"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            required
          />

          <div className="auth-actions-right">
            <button type="submit" className="auth-btn-primary" disabled={loading}>
              {loading ? 'Đang đăng ký...' : 'Đăng ký'}
            </button>
          </div>
        </form>

        <div className="auth-footer-note">
          Bạn đã có tài khoản?{' '}
          <button type="button" className="auth-link-btn danger" onClick={onGoLogin}>
            Đăng nhập ngay
          </button>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
