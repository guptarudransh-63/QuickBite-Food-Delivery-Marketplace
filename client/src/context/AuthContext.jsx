import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const data = await api.get('/auth/me');
      if (data.success && data.user) {
        setUser(data.user);
        await loadAddresses();
      }
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const loadAddresses = async () => {
    try {
      const data = await api.get('/addresses');
      if (data.success && data.addresses) {
        setAddresses(data.addresses);
        const def = data.addresses.find(a => a.isDefault) || data.addresses[0];
        if (def) setSelectedAddress(def);
      }
    } catch (err) {
      console.warn('Could not load addresses:', err.message);
    }
  };

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    if (data.success && data.user) {
      setUser(data.user);
      await loadAddresses();
    }
    return data;
  };

  const register = async (userData) => {
    const data = await api.post('/auth/register', userData);
    if (data.success && data.user) {
      setUser(data.user);
      await loadAddresses();
    }
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setAddresses([]);
      setSelectedAddress(null);
    }
  };

  const quickDemoLogin = async (roleKey) => {
    const credentials = {
      customer: { email: 'customer@quickbite.com', password: 'Password123!' },
      burger_owner: { email: 'owner.burger@quickbite.com', password: 'Password123!' },
      pizza_owner: { email: 'owner.pizza@quickbite.com', password: 'Password123!' },
      sushi_owner: { email: 'owner.sushi@quickbite.com', password: 'Password123!' },
      driver: { email: 'driver.alex@quickbite.com', password: 'Password123!' },
      admin: { email: 'admin@quickbite.com', password: 'Password123!' }
    };

    const creds = credentials[roleKey] || credentials.customer;
    return login(creds.email, creds.password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        addresses,
        selectedAddress,
        setSelectedAddress,
        loadAddresses,
        login,
        register,
        logout,
        quickDemoLogin,
        refreshUser: checkAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
