// src/context/AuthContext.js - اصلاح شده
import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // بررسی وجود کاربر در localStorage
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      console.log('Attempting login for user:', username);
      
      const response = await fetch('http://localhost:8000/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Login error response:', errorText);
        
        let errorMessage = 'خطا در ورود';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.detail || errorMessage;
        } catch (e) {
          errorMessage = errorText || errorMessage;
        }
        
        return { 
          success: false, 
          error: errorMessage 
        };
      }

      const data = await response.json();
      console.log('Login successful, data:', data);
      
      if (!data.user) {
        return { 
          success: false, 
          error: 'داده‌های کاربر دریافت نشد' 
        };
      }

      // ذخیره کاربر
      setUser(data.user);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      return { 
        success: true,
        user: data.user
      };
      
    } catch (error) {
      console.error('Login network error:', error);
      return { 
        success: false, 
        error: 'خطا در ارتباط با سرور. لطفاً مطمئن شوید سرور در حال اجرا است.' 
      };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const value = {
    user,
    login,
    logout,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};