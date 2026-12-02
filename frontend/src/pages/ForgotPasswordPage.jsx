import React, { useState } from 'react';
import { forgotPasswordApi } from '../services/authApi';
import '../styles/Auth.css';

function ForgotPasswordPage({ onGoLogin }) {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const data = await forgotPasswordApi({ email, newPassword });
      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title center">Quên mật khẩu</h1>

        {error && <div className="auth-alert error">{error}</div>}
        {success && <div className="auth-alert success">{success}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <input
            type="email"
            className="auth-input"
            placeholder="Nhập địa chỉ email đã đăng ký"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            className="auth-input"
            placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />

          <div className="auth-actions-between">
            <button type="button" className="auth-link-btn" onClick={onGoLogin}>
              &larr; Quay lại đăng nhập
            </button>
            <button type="submit" className="auth-btn-primary" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Đặt lại'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
