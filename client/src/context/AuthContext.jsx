import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getToken, setToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [goal, setGoal] = useState(null);
  const [nutritionTarget, setNutritionTarget] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setGoal(null);
      setNutritionTarget(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setProfile(data.profile || null);
      setGoal(data.goal || null);
      setNutritionTarget(data.nutritionTarget || null);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    setToken(data.token);
    await loadSession();
    return data.user;
  };

  const register = async (fullName, email, password) => {
    const data = await api.post('/auth/register', { fullName, email, password });
    setToken(data.token);
    setUser(data.user);
    setProfile(null);
    setGoal(null);
    setNutritionTarget(null);
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setProfile(null);
    setGoal(null);
    setNutritionTarget(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        goal,
        nutritionTarget,
        loading,
        login,
        register,
        logout,
        refreshSession: loadSession,
        setUser,
        setProfile,
        setGoal,
        setNutritionTarget,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
