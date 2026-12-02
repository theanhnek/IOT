import React, { useState } from 'react';
import {
  getSavedToken,
  getSavedUser,
  saveAuthSession,
  clearAuthSession,
} from './services/authApi';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import './App.css';
import './styles/Auth.css';

function App() {
  const [token, setToken] = useState(() => getSavedToken());
  const [user, setUser] = useState(() => getSavedUser());
  const [authView, setAuthView] = useState('login'); // 'login' | 'register' | 'forgot'

  const handleAuthSuccess = (newToken, newUser) => {
    saveAuthSession(newToken, newUser);
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    clearAuthSession();
    setToken(null);
    setUser(null);
    setAuthView('login');
  };

  if (token) {
    return <DashboardPage user={user} onLogout={handleLogout} />;
  }

  if (authView === 'register') {
    return (
      <RegisterPage
        onRegisterSuccess={handleAuthSuccess}
        onGoLogin={() => setAuthView('login')}
      />
    );
  }

  if (authView === 'forgot') {
    return <ForgotPasswordPage onGoLogin={() => setAuthView('login')} />;
  }

  return (
    <LoginPage
      onLoginSuccess={handleAuthSuccess}
      onGoRegister={() => setAuthView('register')}
      onGoForgot={() => setAuthView('forgot')}
    />
  );
}

export default App;
