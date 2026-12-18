import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'finsight_session_token_v2';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return setLoading(false);
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => localStorage.removeItem(TOKEN_KEY)).finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async login(credentials) { const { data } = await api.post('/auth/login', credentials); localStorage.setItem(TOKEN_KEY, data.token); setUser(data.user); },
    async register(payload) { const { data } = await api.post('/auth/register', payload); localStorage.setItem(TOKEN_KEY, data.token); setUser(data.user); },
    logout() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('finsight_token'); setUser(null); },
  }), [loading, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
