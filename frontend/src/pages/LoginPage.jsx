import React, { useState } from 'react';
import { loginApi } from '../services/authApi';
import '../styles/Auth.css';

function LoginPage({ onLoginSuccess, onGoRegister, onGoForgot }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginApi({ username, password });
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title">ĐĂNG NHẬP</h1>

        {error && <div className="auth-alert error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="auth-input"
            placeholder="Tên đăng nhập"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="password"
            className="auth-input"
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="auth-forgot-row">
            <button type="button" className="auth-link-btn" onClick={onGoForgot}>
              Quên mật khẩu?
            </button>
          </div>

          <div className="auth-actions-between">
            <button type="button" className="auth-btn-primary" onClick={onGoRegister}>
              Đăng ký
            </button>
            <button type="submit" className="auth-btn-primary" disabled={loading}>
              {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
