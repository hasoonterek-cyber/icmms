// src/components/Login.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(username, password);

    if (!result.success) {
      setError(result.error || 'خطا در ورود');
      setLoading(false);
      return;
    }

    // هدایت بر اساس نقش کاربر
    const role = result.user?.role || 'technician';
    switch (role) {
      case 'admin':
        window.location.href = '/admin';
        break;
      case 'supervisor':
        window.location.href = '/supervisor';
        break;
      case 'technician':
        window.location.href = '/user';
        break;
      default:
        window.location.href = '/dashboard';
    }
  };

  return (
    <div style={styles.container}>
      <form style={styles.form} onSubmit={handleSubmit}>
        <h2 style={styles.title}>ورود به سامانه iCMMS</h2>
        
        {error && (
          <div style={styles.errorContainer}>
            <span style={styles.error}>{error}</span>
          </div>
        )}

        <div style={styles.inputGroup}>
          <label style={styles.label}>نام کاربری</label>
          <input
            style={styles.input}
            type="text"
            placeholder="نام کاربری"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>رمز عبور</label>
          <input
            style={styles.input}
            type="password"
            placeholder="رمز عبور"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <button 
          style={styles.button}
          type="submit" 
          disabled={loading || !username || !password}
        >
          {loading ? 'در حال ورود...' : 'ورود'}
        </button>

        <div style={styles.credentials}>
          <p style={styles.credTitle}>ورود تست:</p>
          <p>مدیر: <strong>admin</strong> / <strong>admin123</strong></p>
          <p>سرپرست: <strong>supervisor1</strong> / <strong>super123</strong></p>
          <p>تکنسین: <strong>technician1</strong> / <strong>tech123</strong></p>
        </div>
      </form>
    </div>
  );
};

const styles = {
  container: {
    height: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
    fontFamily: 'Vazir, Arial',
    direction: 'rtl'
  },
  form: {
    width: '100%',
    maxWidth: '400px',
    padding: '40px',
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  title: {
    textAlign: 'center',
    color: '#333',
    margin: '0 0 20px 0'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    fontSize: '14px',
    color: '#333',
    fontWeight: '500'
  },
  input: {
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border-color 0.3s',
    boxSizing: 'border-box'
  },
  button: {
    padding: '12px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'opacity 0.3s',
    marginTop: '10px'
  },
  errorContainer: {
    padding: '12px',
    background: '#fee',
    border: '1px solid #fcc',
    borderRadius: '6px'
  },
  error: {
    color: '#d32f2f',
    fontSize: '14px',
    margin: 0
  },
  credentials: {
    marginTop: '20px',
    padding: '15px',
    background: '#f5f7fa',
    borderRadius: '8px',
    fontSize: '14px',
    textAlign: 'center'
  },
  credTitle: {
    fontWeight: 'bold',
    marginBottom: '10px',
    color: '#555'
  }
};

export default Login;