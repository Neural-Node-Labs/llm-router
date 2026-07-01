import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('router_admin_token'));
  const [username, setUsername] = useState(() => localStorage.getItem('router_admin_username'));

  const login = useCallback(async (u, p) => {
    const data = await api.login(u, p);
    localStorage.setItem('router_admin_token', data.token);
    localStorage.setItem('router_admin_username', data.username);
    setToken(data.token);
    setUsername(data.username);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('router_admin_token');
    localStorage.removeItem('router_admin_username');
    setToken(null);
    setUsername(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, username, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
