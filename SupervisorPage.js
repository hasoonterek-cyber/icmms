// src/pages/SupervisorPage.js - نسخه کامل با اصلاحات
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ConfirmationModal from '../components/ConfirmationModal';
import styles from './SupervisorPage.module.css';

function SupervisorPage() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [pendingReports, setPendingReports] = useState([]);
  const [unitEquipments, setUnitEquipments] = useState([]);
  const [recentReports, setRecentReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportHistory, setReportHistory] = useState([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showSpecialtyChangeModal, setShowSpecialtyChangeModal] = useState(false);
  const [showEquipmentDetailsModal, setShowEquipmentDetailsModal] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [message, setMessage] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '123456',
    role: 'technician',
    specialty_id: '',
    unit_id: '',
    phone: '',
    is_active: true
  });
  const [specialtyChangeData, setSpecialtyChangeData] = useState({
    user_id: '',
    new_specialty_id: '',
    reason: ''
  });
  const [unitUsers, setUnitUsers] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'warning'
  });
  const [specialtyChangeRequests, setSpecialtyChangeRequests] = useState([]);
  const [showUnitUsersModal, setShowUnitUsersModal] = useState(false);
  const [sameSpecialtyUsers, setSameSpecialtyUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReportDetailsModal, setShowReportDetailsModal] = useState(false);
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [newUnit, setNewUnit] = useState({
    name: '',
    code: '',
    specialty_id: '',
    department_id: '3',
    description: ''
  });

  // Auto-refresh data every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refreshData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadDashboard(),
        loadUnitEquipments(),
        loadRecentReports(),
        loadSpecialties(),
        loadSpecialtyChangeRequests()
      ]);
    } catch (error) {
      console.error('خطا در بارگذاری داده‌ها:', error);
      setMessage('❌ خطا در بارگذاری داده‌ها');
    } finally {
      setLoading(false);
    }
  };

  const loadDashboard = async () => {
    try {
      const data = await api.getSupervisorDashboard(user?.id);
      if (data && typeof data === 'object') {
        setDashboard(data);
        setPendingReports(Array.isArray(data.pending_reports) ? data.pending_reports : []);
        setUnitUsers(Array.isArray(data.unit_users) ? data.unit_users : []);
      } else {
        console.error('داده‌های داشبورد معتبر نیستند:', data);
        setDashboard({ statistics: {}, pending_reports: [], unit_users: [] });
        setPendingReports([]);
        setUnitUsers([]);
      }
    } catch (error) {
      console.error('خطا در بارگذاری داشبورد:', error);
      setMessage('❌ خطا در بارگذاری داشبورد');
    }
  };

  const loadUnitEquipments = async () => {
    try {
      if (user?.unit_id) {
        const equipments = await api.getUnitEquipments(user.unit_id);
        setUnitEquipments(Array.isArray(equipments) ? equipments : []);
      }
    } catch (error) {
      console.error('خطا در بارگذاری تجهیزات:', error);
      setMessage('❌ خطا در بارگذاری تجهیزات');
    }
  };

  const loadRecentReports = async () => {
    try {
      const reports = await api.getRecentReports(10);
      if (Array.isArray(reports)) {
        const unitReports = reports.filter(report => 
          report.unit_id === user?.unit_id
        );
        setRecentReports(unitReports.slice(0, 4));
      } else {
        setRecentReports([]);
      }
    } catch (error) {
      console.error('خطا در بارگذاری گزارش‌های اخیر:', error);
      setRecentReports([]);
    }
  };

  const loadSpecialties = async () => {
    try {
      const data = await api.getAllSpecialties();
      setSpecialties(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('خطا در بارگذاری گرایش‌ها:', error);
      setSpecialties([]);
    }
  };

  const loadSpecialtyChangeRequests = async () => {
    try {
      const requests = await api.getSpecialtyChangeRequests('pending');
      setSpecialtyChangeRequests(Array.isArray(requests) ? requests : []);
    } catch (error) {
      console.error('خطا در بارگذاری درخواست‌ها:', error);
      setSpecialtyChangeRequests([]);
    }
  };

  const loadReportHistory = async (reportId) => {
    try {
      const history = await api.getReportHistory(reportId);
      setReportHistory(Array.isArray(history) ? history : []);
      setShowHistoryModal(true);
    } catch (error) {
      console.error('خطا در بارگذاری تاریخچه:', error);
      setMessage('❌ خطا در بارگذاری تاریخچه');
    }
  };

  // ============ توابع جدید اضافه شده ============

  const handleViewReportDetails = async (reportId) => {
    try {
      const report = await api.getReport(reportId);
      if (report && typeof report === 'object') {
        setSelectedReport(report);
        setShowReportDetailsModal(true);
      } else {
        setMessage('❌ گزارش یافت نشد');
      }
    } catch (error) {
      console.error('خطا:', error);
      setMessage('❌ خطا در دریافت جزئیات گزارش');
    }
  };

  const handleViewEquipmentDetails = async (equipmentId) => {
    try {
      const data = await api.getEquipmentDetailsV2(equipmentId);
      if (data && typeof data === 'object') {
        setSelectedEquipment(data);
        setShowEquipmentDetailsModal(true);
      } else {
        setMessage('❌ اطلاعات تجهیز یافت نشد');
      }
    } catch (error) {
      console.error('خطا:', error);
      setMessage('❌ خطا در دریافت جزئیات تجهیز');
    }
  };

  const handleCreateUnit = async () => {
    try {
      if (!newUnit.name.trim() || !newUnit.code.trim()) {
        setMessage('❌ نام و کد واحد الزامی است');
        return;
      }

      const result = await api.createUnit(newUnit);
      if (result.message) {
        setMessage('✅ واحد با موفقیت ایجاد شد');
        setShowUnitModal(false);
        setNewUnit({
          name: '',
          code: '',
          specialty_id: '',
          department_id: '3',
          description: ''
        });
        refreshData();
      }
    } catch (error) {
      setMessage(`❌ خطا در ایجاد واحد: ${error.message}`);
    }
  };

  const refreshData = () => {
    setLoading(true);
    Promise.all([
      loadDashboard(),
      loadUnitEquipments(),
      loadRecentReports(),
      loadSpecialties(),
      loadSpecialtyChangeRequests()
    ]).finally(() => setLoading(false));
  };

  const handleViewUnitUsers = async () => {
    try {
      // دریافت کاربران واحد
      if (dashboard?.unit_users && Array.isArray(dashboard.unit_users)) {
        // فیلتر کاربران هم گرایش
        const sameSpecialtyUsers = dashboard.unit_users.filter(u => 
          u.specialty_id === user.specialty_id
        );
        setSameSpecialtyUsers(sameSpecialtyUsers);
        setShowUnitUsersModal(true);
      } else {
        setMessage('❌ اطلاعات کاربران واحد در دسترس نیست');
      }
    } catch (error) {
      console.error('خطا:', error);
      setMessage('❌ خطا در دریافت کاربران واحد');
    }
  };

  const handleApprove = async (reportId) => {
    setConfirmationModal({
      isOpen: true,
      title: 'تأیید گزارش',
      message: 'آیا از تأیید این گزارش اطمینان دارید؟',
      type: 'success',
      onConfirm: async () => {
        try {
          const result = await api.approveReport(reportId);
          setMessage(result.message || '✅ گزارش تأیید شد');
          refreshData();
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
        }
      }
    });
  };

  const handleReject = async (reportId) => {
    if (!rejectReason.trim()) {
      setMessage('❌ لطفا دلیل رد گزارش را وارد کنید');
      return;
    }

    try {
      const result = await api.rejectReport(reportId, rejectReason);
      setMessage(result.message || '❌ گزارش رد شد');
      setShowRejectModal(false);
      setRejectReason('');
      refreshData();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleComplete = async (reportId) => {
    setConfirmationModal({
      isOpen: true,
      title: 'تکمیل گزارش',
      message: 'آیا از تکمیل این گزارش اطمینان دارید؟',
      type: 'success',
      onConfirm: async () => {
        try {
          const result = await api.completeReport(reportId);
          setMessage(result.message || '🎉 گزارش تکمیل شد');
          refreshData();
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
        }
      }
    });
  };

  const handleEquipmentStatusChange = async (equipmentId, newStatus) => {
    setConfirmationModal({
      isOpen: true,
      title: 'تغییر وضعیت تجهیز',
      message: `آیا از تغییر وضعیت این تجهیز به "${getStatusText(newStatus)}" اطمینان دارید؟`,
      type: 'warning',
      onConfirm: async () => {
        try {
          await api.updateEquipment(equipmentId, {
            status: newStatus,
            status_notes: `تغییر وضعیت توسط سرپرست ${user.full_name}`
          });
          setMessage('✅ وضعیت تجهیز به‌روزرسانی شد');
          loadUnitEquipments();
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          setMessage(`❌ خطا در به‌روزرسانی وضعیت: ${error.message}`);
        }
      }
    });
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      // اعتبارسنجی
      if (!newUser.username || !newUser.full_name || !newUser.email || !newUser.specialty_id) {
        setMessage('❌ لطفا تمام فیلدهای الزامی را پر کنید');
        return;
      }

      // اضافه کردن unit_id سرپرست به کاربر جدید
      const userData = {
        ...newUser,
        unit_id: user.unit_id,
        department_id: '3' // دپارتمان نگهداری
      };

      const result = await api.createUser(userData);
      
      if (result.success) {
        setMessage(result.message || '✅ کاربر با موفقیت ایجاد شد');
        setShowUserModal(false);
        setNewUser({
          username: '',
          full_name: '',
          email: '',
          password: '123456',
          role: 'technician',
          specialty_id: '',
          unit_id: '',
          phone: '',
          is_active: true
        });
        refreshData();
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage(result.detail || '❌ خطا در ایجاد کاربر');
      }
    } catch (error) {
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleSpecialtyChangeRequest = async (e) => {
    e.preventDefault();
    try {
      if (!specialtyChangeData.user_id || !specialtyChangeData.new_specialty_id) {
        setMessage('❌ لطفا کاربر و گرایش جدید را انتخاب کنید');
        return;
      }

      const result = await api.createSpecialtyChangeRequest(
        specialtyChangeData.user_id,
        specialtyChangeData.new_specialty_id,
        specialtyChangeData.reason,
        user.id
      );
      
      if (result.message) {
        setMessage(result.message);
        setShowSpecialtyChangeModal(false);
        setSpecialtyChangeData({
          user_id: '',
          new_specialty_id: '',
          reason: ''
        });
        setTimeout(() => setMessage(''), 3000);
        loadSpecialtyChangeRequests();
      } else {
        setMessage('❌ خطا در ثبت درخواست');
      }
    } catch (error) {
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ff9800',
      approved: '#2196f3',
      completed: '#4caf50',
      rejected: '#f44336',
      operational: '#4caf50',
      needs_maintenance: '#ff9800',
      under_maintenance: '#2196f3',
      critical: '#f44336'
    };
    return colors[status] || '#9e9e9e';
  };

  const getStatusText = (status) => {
    const texts = {
      pending: 'در انتظار',
      approved: 'تأیید شده',
      completed: 'تکمیل شده',
      rejected: 'رد شده',
      operational: 'در حال کار',
      needs_maintenance: 'نیاز تعمیر',
      under_maintenance: 'در حال تعمیر',
      critical: 'بحرانی'
    };
    return texts[status] || status;
  };

  // ============ تابع ایمن برای نمایش داده‌ها ============
  const renderSafe = (data, fallback = '-') => {
    if (data === null || data === undefined) return fallback;
    if (typeof data === 'object' && !Array.isArray(data)) {
      return JSON.stringify(data);
    }
    return String(data);
  };

  if (loading) {
    return <div className={styles.loading}>در حال بارگذاری...</div>;
  }

  if (!dashboard || !user) {
    return <div className={styles.loading}>در حال بارگذاری اطلاعات کاربر...</div>;
  }

  // کاربران واحد برای تغییر گرایش (فقط تکنسین‌ها)
  const techniciansForChange = unitUsers.filter(u => u.role === 'technician');

  return (
    <div className={styles.container}>
      {/* هدر */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div>
            <h1 className={styles.title}>🛠️ پنل سرپرست</h1>
            <p className={styles.subtitle}>
              {renderSafe(user.full_name)} - گرایش: {renderSafe(user.specialty_name)} - واحد: {renderSafe(dashboard.user?.unit_name || user.unit_name)}
            </p>
          </div>
          <div className={styles.headerActions}>
            <button 
              onClick={refreshData}
              className={styles.refreshButton}
              title="به‌روزرسانی"
            >
              🔄
            </button>
            <button onClick={logout} className={styles.logoutButton}>
              خروج
            </button>
          </div>
        </div>
      </header>

      {/* پیام */}
      {message && (
        <div className={styles.message} style={{
          backgroundColor: message.includes('✅') || message.includes('🎉') ? '#4caf50' : 
                          message.includes('❌') ? '#f44336' : '#3498db'
        }}>
          {message}
        </div>
      )}

      {/* آمار کلی */}
      <div className={styles.dashboard}>
        <h2>📊 آمار واحد</h2>
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>📋</div>
            <div className={styles.statNumber}>{renderSafe(dashboard.statistics?.total_reports, 0)}</div>
            <div className={styles.statLabel}>کل گزارش‌ها</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIcon}>⏳</div>
            <div className={styles.statNumber}>{renderSafe(dashboard.statistics?.pending_approval, 0)}</div>
            <div className={styles.statLabel}>در انتظار تأیید</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIcon}>🔧</div>
            <div className={styles.statNumber}>{renderSafe(dashboard.statistics?.in_progress, 0)}</div>
            <div className={styles.statLabel}>در حال انجام</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIcon}>✅</div>
            <div className={styles.statNumber}>{renderSafe(dashboard.statistics?.completed, 0)}</div>
            <div className={styles.statLabel}>تکمیل شده</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIcon}>🏭</div>
            <div className={styles.statNumber}>{renderSafe(dashboard.statistics?.unit_equipments, unitEquipments.length)}</div>
            <div className={styles.statLabel}>تجهیزات واحد</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statIcon}>👥</div>
            <div className={styles.statNumber}>{renderSafe(dashboard.statistics?.unit_users, unitUsers.length)}</div>
            <div className={styles.statLabel}>کاربران واحد</div>
          </div>
        </div>

        {/* گزارش‌های اخیر */}
        <div className={styles.recentReportsSection}>
          <h3>📝 گزارش‌های اخیر واحد</h3>
          <div className={styles.recentReportsGrid}>
            {recentReports.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📄</div>
                <p>هیچ گزارشی یافت نشد</p>
              </div>
            ) : (
              recentReports.map(report => (
                <div key={report.id || Math.random()} className={styles.recentReportCard}>
                  <div className={styles.recentReportHeader}>
                    <h4 className={styles.recentReportTitle}>{renderSafe(report.title)}</h4>
                    <span className={styles.statusBadge} style={{
                      backgroundColor: getStatusColor(report.status)
                    }}>
                      {getStatusText(report.status)}
                    </span>
                  </div>
                  <p className={styles.recentReportDesc}>
                    {renderSafe(report.description)?.substring(0, 100) || 'بدون شرح'}...
                  </p>
                  <div className={styles.recentReportFooter}>
                    <span>👤 {renderSafe(report.user_name)}</span>
                    <span>📅 {renderSafe(report.date)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* منو سریع اقدامات */}
      <div className={styles.quickActions}>
        <h2>🚀 اقدامات سریع</h2>
        <div className={styles.actionsGrid}>
          <button 
            onClick={() => setShowUserModal(true)}
            className={styles.actionButton}
          >
            <div className={styles.actionIcon}>👤</div>
            <div className={styles.actionText}>ایجاد کاربر جدید</div>
          </button>
          
          <button 
            onClick={() => setShowSpecialtyChangeModal(true)}
            className={styles.actionButton}
            disabled={techniciansForChange.length === 0}
          >
            <div className={styles.actionIcon}>🔄</div>
            <div className={styles.actionText}>درخواست تغییر گرایش</div>
          </button>
          
          <button 
            onClick={() => setShowUnitModal(true)}
            className={styles.actionButton}
          >
            <div className={styles.actionIcon}>🏢</div>
            <div className={styles.actionText}>ایجاد واحد جدید</div>
          </button>
          
          <button 
            onClick={() => {
              const approvedReports = pendingReports.filter(r => r.status === 'approved');
              if (approvedReports.length > 0) {
                handleComplete(approvedReports[0].id);
              } else {
                setMessage('❌ هیچ گزارش تأیید شده‌ای برای تکمیل وجود ندارد');
              }
            }}
            className={styles.actionButton}
            disabled={!pendingReports.some(r => r.status === 'approved')}
          >
            <div className={styles.actionIcon}>✅</div>
            <div className={styles.actionText}>تکمیل گزارش</div>
          </button>
        </div>
      </div>

      {/* درخواست‌های تغییر گرایش */}
      <div className={styles.section}>
        <h2>📋 درخواست‌های تغییر گرایش ({specialtyChangeRequests.length})</h2>
        <div className={styles.requestsList}>
          {specialtyChangeRequests.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📋</div>
              <p>هیچ درخواست تغییر گرایشی وجود ندارد</p>
            </div>
          ) : (
            specialtyChangeRequests.map(request => (
              <div key={request.id || Math.random()} className={styles.requestItem}>
                <div className={styles.requestHeader}>
                  <strong>{renderSafe(request.user_name)}</strong>
                  <span className={styles.requestStatus}>
                    {request.status === 'pending' ? '⏳ در انتظار' : 
                     request.status === 'approved' ? '✅ تأیید شده' : '❌ رد شده'}
                  </span>
                </div>
                <p>از گرایش: {renderSafe(request.current_specialty_name)} → به: {renderSafe(request.new_specialty_name)}</p>
                <p>دلیل: {renderSafe(request.reason)}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* گزارش‌های در انتظار تأیید */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2>⏳ گزارش‌های در انتظار تأیید ({pendingReports.length})</h2>
          <button 
            onClick={refreshData}
            className={styles.refreshButton}
            title="به‌روزرسانی"
          >
            🔄
          </button>
        </div>
        {pendingReports.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>✅</div>
            <p>هیچ گزارشی در انتظار تأیید نیست</p>
          </div>
        ) : (
          <div className={styles.reportsGrid}>
            {pendingReports.map(report => (
              <div key={report.id || Math.random()} className={styles.reportCard}>
                <div className={styles.reportCardHeader}>
                  <h3 className={styles.reportCardTitle}>{renderSafe(report.title)}</h3>
                  <span className={styles.reportBadge}>
                    {renderSafe(report.specialty)}
                  </span>
                </div>
                
                <div className={styles.reportCardBody}>
                  <p><strong>شرح:</strong> {renderSafe(report.description, 'بدون شرح')}</p>
                  <p><strong>کار انجام شده:</strong> {renderSafe(report.work_performed, 'ثبت نشده')}</p>
                  <p><strong>زمان صرف شده:</strong> {renderSafe(report.hours_spent, 0)} ساعت</p>
                  <p><strong>ارسال کننده:</strong> {renderSafe(report.user_name)}</p>
                  <p><strong>تجهیز:</strong> {renderSafe(report.equipment_name || report.equipment_code)}</p>
                  <p><strong>تاریخ:</strong> {renderSafe(report.date)}</p>
                </div>
                
                <div className={styles.reportCardFooter}>
                  <button 
                    onClick={() => loadReportHistory(report.id)}
                    className={styles.historyButton}
                  >
                    📜 تاریخچه
                  </button>
                  
                  <button 
                    onClick={() => handleViewReportDetails(report.id)}
                    className={styles.detailsButton}
                  >
                    📋 جزئیات
                  </button>
                  
                  <div className={styles.actionButtons}>
                    <button 
                      onClick={() => handleApprove(report.id)}
                      className={styles.approveButton}
                    >
                      ✅ تأیید
                    </button>
                    
                    <button 
                      onClick={() => {
                        setSelectedReport(report.id);
                        setShowRejectModal(true);
                      }}
                      className={styles.rejectButton}
                    >
                      ❌ رد
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* تجهیزات واحد */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2>🏭 مدیریت تجهیزات واحد ({unitEquipments.length})</h2>
          <button 
            onClick={refreshData}
            className={styles.refreshButton}
            title="به‌روزرسانی"
          >
            🔄
          </button>
        </div>
        <div className={styles.equipmentGrid}>
          {unitEquipments.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🏭</div>
              <p>هیچ تجهیزی در این واحد وجود ندارد</p>
            </div>
          ) : (
            unitEquipments.map(equipment => (
              <div key={equipment.id || Math.random()} className={styles.equipmentCard}>
                <div className={styles.equipmentHeader}>
                  <h3 className={styles.equipmentName}>{renderSafe(equipment.name)}</h3>
                  <span className={styles.statusBadge} style={{
                    backgroundColor: getStatusColor(equipment.status)
                  }}>
                    {getStatusText(equipment.status)}
                  </span>
                </div>
                
                <div className={styles.equipmentDetails}>
                  <p><strong>کد:</strong> {renderSafe(equipment.code)}</p>
                  <p><strong>مدل:</strong> {renderSafe(equipment.model, '—')}</p>
                  <p><strong>سازنده:</strong> {renderSafe(equipment.manufacturer, '—')}</p>
                  <p><strong>محل:</strong> {renderSafe(equipment.location, '—')}</p>
                  <p><strong>سلامت:</strong> {renderSafe(equipment.health_score, 100)}%</p>
                </div>
                
                <div className={styles.equipmentActions}>
                  <select
                    value={equipment.status}
                    onChange={(e) => handleEquipmentStatusChange(equipment.id, e.target.value)}
                    className={styles.statusSelect}
                  >
                    <option value="operational">در حال کار</option>
                    <option value="needs_maintenance">نیاز تعمیر</option>
                    <option value="under_maintenance">در حال تعمیر</option>
                    <option value="critical">خراب</option>
                  </select>
                  
                  <button 
                    onClick={() => handleViewEquipmentDetails(equipment.id)}
                    className={styles.detailsButton}
                  >
                    📊 جزئیات
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* مودال‌های مختلف */}
      
      {/* مودال رد گزارش */}
      {showRejectModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>❌ رد گزارش</h3>
              <button 
                onClick={() => setShowRejectModal(false)}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div className={styles.modalBody}>
              <p>لطفا دلیل رد گزارش را وارد کنید:</p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className={styles.rejectTextarea}
                placeholder="دلیل رد گزارش..."
                rows="4"
              />
            </div>
            
            <div className={styles.modalFooter}>
              <button 
                onClick={() => setShowRejectModal(false)}
                className={styles.cancelButton}
              >
                انصراف
              </button>
              <button 
                onClick={() => handleReject(selectedReport)}
                className={styles.confirmButton}
                disabled={!rejectReason.trim()}
              >
                تأیید رد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال تاریخچه گزارش */}
      {showHistoryModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>📜 تاریخچه تغییرات گزارش</h3>
              <button 
                onClick={() => setShowHistoryModal(false)}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div className={styles.historyList}>
              {reportHistory.length === 0 ? (
                <div className={styles.emptyState}>
                  <p>هیچ تاریخچه‌ای برای این گزارش ثبت نشده است</p>
                </div>
              ) : (
                reportHistory.map((item, index) => (
                  <div key={index} className={styles.historyItem}>
                    <div className={styles.historyHeader}>
                      <span className={styles.historyStatus} style={{
                        backgroundColor: getStatusColor(item.status)
                      }}>
                        {getStatusText(item.status)}
                      </span>
                      <span className={styles.historyDate}>
                        {item.created_at ? new Date(item.created_at).toLocaleString('fa-IR') : 'نامشخص'}
                      </span>
                    </div>
                    <p className={styles.historyDetails}>
                      <strong>تغییر توسط:</strong> {renderSafe(item.changed_by_name)}
                    </p>
                    {item.notes && (
                      <p className={styles.historyNotes}>
                        <strong>یادداشت:</strong> {renderSafe(item.notes)}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
            
            <div className={styles.modalFooter}>
              <button 
                onClick={() => setShowHistoryModal(false)}
                className={styles.cancelButton}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال جزئیات گزارش */}
      {showReportDetailsModal && selectedReport && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>📋 جزئیات گزارش</h3>
              <button 
                onClick={() => setShowReportDetailsModal(false)}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.reportDetails}>
                <div className={styles.detailRow}>
                  <strong>عنوان:</strong> {renderSafe(selectedReport.title)}
                </div>
                <div className={styles.detailRow}>
                  <strong>شرح:</strong> {renderSafe(selectedReport.description)}
                </div>
                <div className={styles.detailRow}>
                  <strong>کار انجام شده:</strong> {renderSafe(selectedReport.work_performed)}
                </div>
                <div className={styles.detailRow}>
                  <strong>تجهیز:</strong> {renderSafe(selectedReport.equipment_name)}
                </div>
                <div className={styles.detailRow}>
                  <strong>کاربر:</strong> {renderSafe(selectedReport.user_name)}
                </div>
                <div className={styles.detailRow}>
                  <strong>وضعیت:</strong>
                  <span className={styles.statusBadge} style={{
                    backgroundColor: getStatusColor(selectedReport.status)
                  }}>
                    {getStatusText(selectedReport.status)}
                  </span>
                </div>
                <div className={styles.detailRow}>
                  <strong>اولویت:</strong> {renderSafe(selectedReport.priority)}
                </div>
                <div className={styles.detailRow}>
                  <strong>زمان صرف شده:</strong> {renderSafe(selectedReport.hours_spent)} ساعت
                </div>
                <div className={styles.detailRow}>
                  <strong>قطعات مصرفی:</strong> {Array.isArray(selectedReport.parts_used) ? selectedReport.parts_used.join(', ') : renderSafe(selectedReport.parts_used)}
                </div>
              </div>
            </div>
            
            <div className={styles.modalFooter}>
              <button 
                onClick={() => setShowReportDetailsModal(false)}
                className={styles.cancelButton}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال ایجاد واحد */}
      {showUnitModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>🏢 ایجاد واحد جدید</h3>
              <button 
                onClick={() => setShowUnitModal(false)}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>نام واحد *</label>
                  <input
                    type="text"
                    required
                    value={newUnit.name}
                    onChange={(e) => setNewUnit({...newUnit, name: e.target.value})}
                    className={styles.input}
                    placeholder="نام واحد"
                  />
                </div>
                
                <div className={styles.formGroup}>
                  <label className={styles.label}>کد واحد *</label>
                  <input
                    type="text"
                    required
                    value={newUnit.code}
                    onChange={(e) => setNewUnit({...newUnit, code: e.target.value})}
                    className={styles.input}
                    placeholder="کد واحد (انگلیسی)"
                  />
                </div>
                
                <div className={styles.formGroup}>
                  <label className={styles.label}>گرایش</label>
                  <select
                    value={newUnit.specialty_id}
                    onChange={(e) => setNewUnit({...newUnit, specialty_id: e.target.value})}
                    className={styles.select}
                  >
                    <option value="">انتخاب گرایش</option>
                    {specialties.map(spec => (
                      <option key={spec.id} value={spec.id}>
                        {renderSafe(spec.name)}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className={styles.formGroup}>
                  <label className={styles.label}>توضیحات</label>
                  <textarea
                    value={newUnit.description}
                    onChange={(e) => setNewUnit({...newUnit, description: e.target.value})}
                    className={styles.textarea}
                    placeholder="توضیحات واحد..."
                    rows="3"
                  />
                </div>
              </div>
            </div>
            
            <div className={styles.modalFooter}>
              <button 
                type="button"
                onClick={() => setShowUnitModal(false)}
                className={styles.cancelButton}
              >
                انصراف
              </button>
              <button 
                onClick={handleCreateUnit}
                className={styles.submitButton}
                disabled={!newUnit.name.trim() || !newUnit.code.trim()}
              >
                ایجاد واحد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال جزئیات تجهیز */}
      {showEquipmentDetailsModal && selectedEquipment && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>🏭 جزئیات تجهیز</h3>
              <button 
                onClick={() => setShowEquipmentDetailsModal(false)}
                className={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.equipmentDetailsFull}>
                <div className={styles.equipmentInfoRow}>
                  <strong>نام:</strong> {renderSafe(selectedEquipment.equipment?.name || selectedEquipment.name)}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>کد:</strong> {renderSafe(selectedEquipment.equipment?.code || selectedEquipment.code)}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>مدل:</strong> {renderSafe(selectedEquipment.equipment?.model || selectedEquipment.model, '—')}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>سازنده:</strong> {renderSafe(selectedEquipment.equipment?.manufacturer || selectedEquipment.manufacturer, '—')}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>محل:</strong> {renderSafe(selectedEquipment.equipment?.location || selectedEquipment.location, '—')}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>وضعیت:</strong>
                  <span className={styles.statusBadge} style={{
                    backgroundColor: getStatusColor(selectedEquipment.equipment?.status || selectedEquipment.status)
                  }}>
                    {getStatusText(selectedEquipment.equipment?.status || selectedEquipment.status)}
                  </span>
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>واحد:</strong> {renderSafe(selectedEquipment.equipment?.unit_name || selectedEquipment.unit_name)}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>سلامت:</strong> {renderSafe(selectedEquipment.equipment?.health_score || selectedEquipment.health_score, 100)}%
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>تاریخ ایجاد:</strong> {selectedEquipment.equipment?.created_at || selectedEquipment.created_at ? 
                    new Date(selectedEquipment.equipment?.created_at || selectedEquipment.created_at).toLocaleDateString('fa-IR') : 'نامشخص'}
                </div>
                <div className={styles.equipmentInfoRow}>
                  <strong>آخرین به‌روزرسانی:</strong> {selectedEquipment.equipment?.updated_at || selectedEquipment.updated_at ? 
                    new Date(selectedEquipment.equipment?.updated_at || selectedEquipment.updated_at).toLocaleDateString('fa-IR') : 'نامشخص'}
                </div>
              </div>
              
              {/* آمار و اطلاعات اضافی */}
              {selectedEquipment.statistics && (
                <div className={styles.equipmentStats}>
                  <h4>📈 آمار تجهیز</h4>
                  <div className={styles.statRow}>
                    <span>تعداد گزارش‌ها:</span>
                    <span>{renderSafe(selectedEquipment.statistics.total_reports, 0)}</span>
                  </div>
                  <div className={styles.statRow}>
                    <span>میانگین زمان تعمیر:</span>
                    <span>{renderSafe(selectedEquipment.statistics.avg_hours, 0)} ساعت</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className={styles.modalFooter}>
              <button 
                onClick={() => setShowEquipmentDetailsModal(false)}
                className={styles.cancelButton}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        onClose={() => setConfirmationModal({ ...confirmationModal, isOpen: false })}
        onConfirm={confirmationModal.onConfirm}
        title={confirmationModal.title}
        message={confirmationModal.message}
        type={confirmationModal.type}
      />
    </div>
  );
}

export default SupervisorPage;