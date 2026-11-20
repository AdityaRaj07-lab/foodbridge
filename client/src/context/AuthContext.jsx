import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setAccessToken, getAccessToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organisation, setOrganisation] = useState(null);
  const [loading, setLoading] = useState(true);

  const initAuth = useCallback(async () => {
    try {
      // Attempt to refresh session using the httpOnly cookie
      const res = await api.post('/auth/refresh');
      const { user: refreshedUser, organisation: refreshedOrg, accessToken } = res.data.data;
      setAccessToken(accessToken);
      setUser(refreshedUser);
      setOrganisation(refreshedOrg);
    } catch (err) {
      // Session does not exist or expired
      setAccessToken(null);
      setUser(null);
      setOrganisation(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();

    const handleExpired = () => {
      setUser(null);
      setOrganisation(null);
    };

    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [initAuth]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { user: loggedInUser, organisation: loggedInOrg, accessToken } = res.data.data;
    setAccessToken(accessToken);
    setUser(loggedInUser);
    setOrganisation(loggedInOrg);
    return { user: loggedInUser, organisation: loggedInOrg };
  };

  const register = async (registrationData) => {
    const res = await api.post('/auth/register', registrationData);
    const { user: registeredUser, organisation: registeredOrg, accessToken } = res.data.data;
    setAccessToken(accessToken);
    setUser(registeredUser);
    setOrganisation(registeredOrg);
    return { user: registeredUser, organisation: registeredOrg };
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
      setOrganisation(null);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      setOrganisation(res.data.data.organisation);
    } catch (err) {
      // fail silently
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organisation,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
