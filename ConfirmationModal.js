// src/components/ConfirmationModal.js
import React from 'react';

const ConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = "تأیید",
  cancelText = "لغو",
  type = "warning"
}) => {
  if (!isOpen) return null;

  const typeStyles = {
    warning: {
      icon: '⚠️',
      bgColor: '#fff3cd',
      borderColor: '#ffeaa7',
      confirmColor: '#f39c12'
    },
    danger: {
      icon: '🗑️',
      bgColor: '#f8d7da',
      borderColor: '#f5c6cb',
      confirmColor: '#e74c3c'
    },
    success: {
      icon: '✅',
      bgColor: '#d4edda',
      borderColor: '#c3e6cb',
      confirmColor: '#2ecc71'
    },
    info: {
      icon: 'ℹ️',
      bgColor: '#d1ecf1',
      borderColor: '#bee5eb',
      confirmColor: '#3498db'
    }
  };

  const style = typeStyles[type];

  return (
    <div style={styles.overlay}>
      <div style={styles.modalContainer}>
        <div style={{
          ...styles.modal,
          backgroundColor: style.bgColor,
          borderColor: style.borderColor
        }}>
          <div style={styles.header}>
            <div style={styles.icon}>{style.icon}</div>
            <h3 style={styles.title}>{title}</h3>
          </div>
          
          <div style={styles.body}>
            <p style={styles.message}>{message}</p>
          </div>
          
          <div style={styles.footer}>
            <button 
              onClick={onClose}
              style={styles.cancelButton}
            >
              {cancelText}
            </button>
            <button 
              onClick={onConfirm}
              style={{
                ...styles.confirmButton,
                backgroundColor: style.confirmColor
              }}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px'
  },
  modalContainer: {
    animation: 'fadeIn 0.3s ease-out'
  },
  modal: {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '400px',
    width: '100%',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
    border: '2px solid'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    marginBottom: '20px'
  },
  icon: {
    fontSize: '32px'
  },
  title: {
    margin: 0,
    fontSize: '20px',
    color: '#2c3e50'
  },
  body: {
    marginBottom: '25px'
  },
  message: {
    fontSize: '16px',
    lineHeight: '1.6',
    color: '#34495e',
    margin: 0
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '15px'
  },
  cancelButton: {
    padding: '10px 25px',
    backgroundColor: '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'all 0.3s',
    minWidth: '80px',
    ':hover': {
      backgroundColor: '#e9e9e9'
    }
  },
  confirmButton: {
    padding: '10px 25px',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 0.3s',
    minWidth: '80px',
    ':hover': {
      opacity: 0.9
    }
  }
};

export default ConfirmationModal;