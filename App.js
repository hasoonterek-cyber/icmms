// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import AdminPage from './pages/AdminPage';
import SupervisorPage from './pages/SupervisorPage';
import UserPage from './pages/UserPage';
import ChatRoom from './components/chat/ChatRoom';
import FrequentlyUsedParts from './components/parts/FrequentlyUsedParts';
import OrganizationLevels from './components/organization/OrganizationLevels';

// صفحه اصلی برای کاربران معمولی
const Dashboard = () => {
  const { user } = useAuth();
  return (
    <div style={styles.dashboard}>
      <h1>داشبورد کاربری</h1>
      <p>سلام {user?.full_name}!</p>
      <p>نقش: {user?.role}</p>
      <p>ایمیل: {user?.email}</p>
      <button onClick={() => window.location.href = '/'} style={styles.logoutButton}>
        بازگشت به صفحه اصلی
      </button>
    </div>
  );
};

// صفحه اصلی ساده برای کاربران غیرلاگین
const HomePage = () => {
  return (
    <div style={styles.homePage}>
      <h1>خوش آمدید</h1>
      <p>لطفاً برای ادامه وارد شوید.</p>
      <button onClick={() => window.location.href = '/login'} style={styles.loginButton}>
        ورود
      </button>
    </div>
  );
};

// Protected Route ساده
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div style={styles.loading}>در حال بارگذاری...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      {/* Route ادمین */}
      <Route path="/admin" element={
        <ProtectedRoute>
          {user?.role === 'admin' ? <AdminPage /> : <Navigate to="/" replace />}
        </ProtectedRoute>
      } />
      
      {/* Route سرپرست */}
      <Route path="/supervisor" element={
        <ProtectedRoute>
          {user?.role === 'supervisor' ? <SupervisorPage /> : <Navigate to="/" replace />}
        </ProtectedRoute>
      } />
      
      {/* Route تکنسین/کاربر */}
      <Route path="/user" element={
        <ProtectedRoute>
          {user?.role === 'technician' ? <UserPage /> : <Navigate to="/" replace />}
        </ProtectedRoute>
      } />
      
      {/* Route داشبورد برای همه کاربران لاگین کرده */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
      
      {/* Route چت روم */}
      <Route path="/chat" element={
        <ProtectedRoute>
          <ChatRoom />
        </ProtectedRoute>
      } />
      
      {/* Route قطعات پراستفاده */}
      <Route path="/parts" element={
        <ProtectedRoute>
          <FrequentlyUsedParts />
        </ProtectedRoute>
      } />
      
      {/* Route سطوح سازمانی */}
      <Route path="/organization" element={
        <ProtectedRoute>
          <OrganizationLevels />
        </ProtectedRoute>
      } />
      
      {/* Route پیش‌فرض - هدایت بر اساس نقش */}
      <Route path="/" element={
        user ? 
          <Navigate to={
            user.role === 'admin' ? "/admin" : 
            user.role === 'supervisor' ? "/supervisor" : 
            user.role === 'technician' ? "/user" : 
            "/dashboard"
          } replace /> : 
          <HomePage />
      } />
      
      {/* 404 صفحه */}
      <Route path="*" element={<div style={styles.notFound}>صفحه یافت نشد</div>} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

const styles = {
  homePage: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontFamily: 'Vazir, Arial',
    direction: 'rtl',
    textAlign: 'center'
  },
  loginButton: {
    padding: '10px 20px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    marginTop: '20px'
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontSize: '18px',
    fontFamily: 'Vazir, Arial'
  },
  dashboard: {
    padding: '40px',
    textAlign: 'center',
    fontFamily: 'Vazir, Arial',
    direction: 'rtl'
  },
  logoutButton: {
    padding: '10px 20px',
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    marginTop: '20px'
  },
  notFound: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontSize: '24px',
    fontFamily: 'Vazir, Arial'
  }
};

export default App;