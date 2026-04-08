import React, { useState, useEffect, createContext } from 'react';
import { FastApi } from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const currentUser = await FastApi.getMe();
        setUser(currentUser ?? null);
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        setUser(null);
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await FastApi.login(email.trim(), password.trim());
      const { user: userData } = response;
      setUser(userData);
      return userData;
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  };

  const register = async (teamName, email, password) => {
    try {
      const response = await FastApi.register(teamName, email.trim(), password.trim());
      const { user: userData } = response;
      setUser(userData);
      return userData;
    } catch (error) {
      console.error("Registration failed:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await FastApi.logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

