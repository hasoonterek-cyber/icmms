// src/pages/UserPage.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  getUserDashboard, 
  createReport, 
  getUserReports, 
  getUserEquipments,
  getEquipmentHistory
} from '../services/api';
import ConfirmationModal from '../components/ConfirmationModal';

function UserPage() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [newReport, setNewReport] = useState({
    title: '',
    equipment_id: '',
    description: '',
    work_performed: '',
    parts_used: '',
    hours_spent: '',
    report_type: 'maintenance',
    priority: 'medium'
  });
  const [userReports, setUserReports] = useState([]);
  const [userEquipments, setUserEquipments] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [equipmentHistory, setEquipmentHistory] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [showEquipmentHistoryModal, setShowEquipmentHistoryModal] = useState(false);
  const [message, setMessage] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'warning'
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
      loadDashboard();
      loadUserReports();
      loadUserEquipments();
    }
  }, [user]);

  useEffect(() => {
    if (userEquipments.length > 0) {
      // فیلتر تجهیزات بر اساس گرایش کاربر
      const filtered = userEquipments.filter(equipment => 
        equipment.specialty === user.specialty_name || 
        equipment.specialty === 'عمومی'
      );
      setFilteredEquipments(filtered);
    }
  }, [userEquipments, user]);

  const refreshData = () => {
    loadDashboard();
    loadUserReports();
    loadUserEquipments();
  };

  const loadDashboard = async () => {
    try {
      const data = await getUserDashboard();
      setDashboard(data);
    } catch (error) {
      console.error('خطا در بارگذاری داشبورد:', error);
      setMessage('❌ خطا در بارگذاری داشبورد');
    }
  };

  const loadUserReports = async () => {
    try {
      const reports = await getUserReports();
      setUserReports(reports);
    } catch (error) {
      console.error('خطا در بارگذاری گزارش‌ها:', error);
      setMessage('❌ خطا در بارگذاری گزارش‌ها');
    }
  };

  const loadUserEquipments = async () => {
    try {
      const equipments = await getUserEquipments();
      setUserEquipments(equipments);
    } catch (error) {
      console.error('خطا در بارگذاری تجهیزات:', error);
      setMessage('❌ خطا در بارگذاری تجهیزات');
    }
  };

  const loadEquipmentHistory = async (equipmentId) => {
    try {
      const history = await getEquipmentHistory(equipmentId);
      setEquipmentHistory(history);
      setShowEquipmentHistoryModal(true);
    } catch (error) {
      console.error('خطا در بارگذاری تاریخچه تجهیز:', error);
      setMessage('❌ خطا در بارگذاری تاریخچه تجهیز');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    
    if (!newReport.equipment_id) {
      setMessage('❌ لطفا تجهیز را انتخاب کنید');
      return;
    }

    // بررسی اینکه تجهیز در گرایش کاربر است
    const selectedEquipment = userEquipments.find(eq => eq.id === newReport.equipment_id);
    if (selectedEquipment && 
        selectedEquipment.specialty !== user.specialty_name && 
        selectedEquipment.specialty !== 'عمومی') {
      setMessage(`❌ شما فقط می‌توانید برای تجهیزات گرایش ${user.specialty_name} یا عمومی گزارش ثبت کنید`);
      return;
    }

    setConfirmationModal({
      isOpen: true,
      title: 'ثبت گزارش جدید',
      message: 'آیا از ثبت این گزارش اطمینان دارید؟',
      type: 'success',
      onConfirm: async () => {
        try {
          const partsArray = newReport.parts_used.split(',').map(p => p.trim()).filter(p => p);
          
          const reportData = {
            title: newReport.title,
            equipment_id: newReport.equipment_id,
            description: newReport.description,
            work_performed: newReport.work_performed,
            parts_used: partsArray,
            hours_spent: parseFloat(newReport.hours_spent) || 0,
            report_type: newReport.report_type,
            priority: newReport.priority,
            user_id: user.id
          };

          const result = await createReport(reportData);
          setMessage(result.message);
          setShowReportForm(false);
          setNewReport({
            title: '',
            equipment_id: '',
            description: '',
            work_performed: '',
            parts_used: '',
            hours_spent: '',
            report_type: 'maintenance',
            priority: 'medium'
          });
          
          // بازخوانی داده‌ها
          refreshData();
          
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          setMessage(`❌ خطا: ${error.response?.data?.detail || 'خطای ناشناخته'}`);
        }
      }
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#ff9800';
      case 'approved': return '#2196f3';
      case 'completed': return '#4caf50';
      case 'rejected': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'در انتظار تأیید';
      case 'approved': return 'تأیید شده';
      case 'completed': return 'تکمیل شده';
      case 'rejected': return 'رد شده';
      default: return status;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#e74c3c';
      case 'medium': return '#f39c12';
      case 'low': return '#3498db';
      default: return '#95a5a6';
    }
  };

  const getPriorityText = (priority) => {
    switch (priority) {
      case 'high': return 'بالا';
      case 'medium': return 'متوسط';
      case 'low': return 'پایین';
      default: return priority;
    }
  };

  const getReportTypeText = (type) => {
    switch (type) {
      case 'maintenance': return 'نگهداری';
      case 'repair': return 'تعمیر';
      case 'calibration': return 'کالیبراسیون';
      case 'inspection': return 'بازرسی';
      default: return type;
    }
  };

  const filterReports = (status) => {
    setActiveFilter(status);
  };

  const getFilteredReports = () => {
    if (activeFilter === 'all') return userReports;
    return userReports.filter(report => report.status === activeFilter);
  };

  if (!dashboard || !user) {
    return <div style={styles.loading}>در حال بارگذاری...</div>;
  }

  const filteredReports = getFilteredReports();

  return (
    <div style={styles.container}>
      {/* هدر */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.userInfo}>
            <div style={styles.userAvatar}>👤</div>
            <div>
              <h1 style={styles.title}>👨‍🔧 پنل کارمند</h1>
              <p style={styles.subtitle}>
                {user.full_name} - گرایش: <strong>{user.specialty_name}</strong> - واحد: {user.unit_name || 'نامشخص'}
              </p>
            </div>
          </div>
          <div style={styles.headerActions}>
            <button 
              onClick={refreshData}
              style={styles.refreshButton}
              title="به‌روزرسانی"
            >
              🔄
            </button>
            <button onClick={logout} style={styles.logoutButton}>
              خروج
            </button>
          </div>
        </div>
      </header>

      {/* پیام */}
      {message && (
        <div style={styles.message}>
          {message}
        </div>
      )}

      {/* داشبورد */}
      <div style={styles.dashboard}>
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statIcon}>📋</div>
            <div style={styles.statNumber}>{dashboard.statistics?.total_reports || 0}</div>
            <div style={styles.statLabel}>گزارش‌های من</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>⏳</div>
            <div style={styles.statNumber}>{dashboard.statistics?.pending_reports || 0}</div>
            <div style={styles.statLabel}>در انتظار تأیید</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>✅</div>
            <div style={styles.statNumber}>{dashboard.statistics?.completed_reports || 0}</div>
            <div style={styles.statLabel}>تکمیل شده</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>🏭</div>
            <div style={styles.statNumber}>{filteredEquipments.length}</div>
            <div style={styles.statLabel}>تجهیزات قابل گزارش</div>
          </div>
        </div>

        {/* اطلاعات کاربر */}
        <div style={styles.userProfile}>
          <h3>📋 اطلاعات پروفایل</h3>
          <div style={styles.profileInfo}>
            <div style={styles.profileItem}>
              <strong>نام کامل:</strong> {user.full_name}
            </div>
            <div style={styles.profileItem}>
              <strong>گرایش:</strong> {user.specialty_name}
            </div>
            <div style={styles.profileItem}>
              <strong>ایمیل:</strong> {user.email}
            </div>
            <div style={styles.profileItem}>
              <strong>تاریخ عضویت:</strong> {user.created_at ? 
                new Date(user.created_at).toLocaleDateString('fa-IR') : 
                'نامشخص'}
            </div>
          </div>
        </div>
      </div>

      {/* تجهیزات قابل گزارش */}
      <div style={styles.section}>
        <h2>🏭 تجهیزات قابل گزارش برای گرایش {user.specialty_name}</h2>
        <div style={styles.equipmentGrid}>
          {filteredEquipments.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>🔧</div>
              <p>هیچ تجهیزی برای گرایش شما تعریف نشده است</p>
            </div>
          ) : (
            filteredEquipments.map(equipment => (
              <div key={equipment.id} style={styles.equipmentCard}>
                <div style={styles.equipmentHeader}>
                  <h3 style={styles.equipmentName}>{equipment.name}</h3>
                  <span style={styles.equipmentCode}>{equipment.code}</span>
                </div>
                
                <div style={styles.equipmentDetails}>
                  <p><strong>مدل:</strong> {equipment.model || '—'}</p>
                  <p><strong>سازنده:</strong> {equipment.manufacturer || '—'}</p>
                  <p><strong>محل:</strong> {equipment.location}</p>
                  <p><strong>وضعیت:</strong> 
                    <span style={{
                      ...styles.statusBadge,
                      backgroundColor: equipment.status === 'operational' ? '#4caf50' : 
                                     equipment.status === 'needs_maintenance' ? '#ff9800' : '#f44336'
                    }}>
                      {equipment.status === 'operational' ? 'در حال کار' : 
                       equipment.status === 'needs_maintenance' ? 'نیاز تعمیر' : 'خراب'}
                    </span>
                  </p>
                </div>
                
                <div style={styles.equipmentActions}>
                  <button 
                    onClick={() => {
                      setNewReport({...newReport, equipment_id: equipment.id});
                      setShowReportForm(true);
                    }}
                    style={styles.reportButton}
                  >
                    📝 گزارش جدید
                  </button>
                  <button 
                    onClick={() => loadEquipmentHistory(equipment.id)}
                    style={styles.historyButton}
                  >
                    📜 تاریخچه
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* بخش گزارش جدید */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2>📝 ثبت گزارش جدید</h2>
          <button 
            onClick={() => setShowReportForm(!showReportForm)}
            style={styles.toggleButton}
          >
            {showReportForm ? '✕ بستن فرم' : '➕ گزارش جدید'}
          </button>
        </div>
        
        {showReportForm && (
          <form onSubmit={handleSubmitReport} style={styles.form}>
            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>عنوان گزارش *</label>
                <input
                  type="text"
                  required
                  value={newReport.title}
                  onChange={(e) => setNewReport({...newReport, title: e.target.value})}
                  style={styles.input}
                  placeholder="مثال: تعویض بیرینگ پمپ"
                />
              </div>
              
              <div style={styles.formGroup}>
                <label style={styles.label}>تجهیز *</label>
                <select
                  required
                  value={newReport.equipment_id}
                  onChange={(e) => setNewReport({...newReport, equipment_id: e.target.value})}
                  style={styles.select}
                >
                  <option value="">انتخاب تجهیز</option>
                  {filteredEquipments.map(eq => (
                    <option key={eq.id} value={eq.id}>
                      {eq.code} - {eq.name} ({eq.location})
                    </option>
                  ))}
                </select>
                {newReport.equipment_id && (
                  <p style={styles.equipmentNote}>
                    تجهیز انتخابی: {filteredEquipments.find(eq => eq.id === newReport.equipment_id)?.name}
                  </p>
                )}
              </div>
            </div>
            
            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>نوع گزارش *</label>
                <select
                  required
                  value={newReport.report_type}
                  onChange={(e) => setNewReport({...newReport, report_type: e.target.value})}
                  style={styles.select}
                >
                  <option value="maintenance">نگهداری</option>
                  <option value="repair">تعمیر</option>
                  <option value="calibration">کالیبراسیون</option>
                  <option value="inspection">بازرسی</option>
                </select>
              </div>
              
              <div style={styles.formGroup}>
                <label style={styles.label}>اولویت *</label>
                <select
                  required
                  value={newReport.priority}
                  onChange={(e) => setNewReport({...newReport, priority: e.target.value})}
                  style={styles.select}
                >
                  <option value="low">پایین</option>
                  <option value="medium">متوسط</option>
                  <option value="high">بالا</option>
                </select>
              </div>
              
              <div style={styles.formGroup}>
                <label style={styles.label}>زمان صرف شده (ساعت) *</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="24"
                  required
                  value={newReport.hours_spent}
                  onChange={(e) => setNewReport({...newReport, hours_spent: e.target.value})}
                  style={styles.input}
                  placeholder="مثال: 2.5"
                />
              </div>
            </div>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>شرح مشکل *</label>
              <textarea
                required
                value={newReport.description}
                onChange={(e) => setNewReport({...newReport, description: e.target.value})}
                style={styles.textarea}
                placeholder="شرح کامل مشکل و علائم مشاهده شده"
                rows="4"
              />
            </div>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>کار انجام شده *</label>
              <textarea
                required
                value={newReport.work_performed}
                onChange={(e) => setNewReport({...newReport, work_performed: e.target.value})}
                style={styles.textarea}
                placeholder="مراحل کار انجام شده به ترتیب"
                rows="4"
              />
            </div>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>قطعات مصرفی (با کاما جدا کنید)</label>
              <input
                type="text"
                value={newReport.parts_used}
                onChange={(e) => setNewReport({...newReport, parts_used: e.target.value})}
                style={styles.input}
                placeholder="BRG-6208, SEAL-M48, BOLT-M10"
              />
              <p style={styles.note}>برای جداسازی قطعات از کاما (,) استفاده کنید</p>
            </div>
            
            <div style={styles.formNote}>
              <strong>توجه:</strong> گزارش شما برای تأیید به سرپرست واحد ارسال خواهد شد.
            </div>
            
            <div style={styles.formActions}>
              <button
                type="button"
                onClick={() => setShowReportForm(false)}
                style={styles.cancelButton}
              >
                انصراف
              </button>
              <button
                type="submit"
                style={styles.submitButton}
                disabled={!newReport.equipment_id}
              >
                📤 ارسال گزارش برای تأیید
              </button>
            </div>
          </form>
        )}
      </div>

      {/* گزارش‌های من */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2>📋 گزارش‌های من</h2>
          <div style={styles.filterButtons}>
            <button 
              onClick={() => filterReports('all')}
              style={{...styles.filterButton, ...(activeFilter === 'all' && styles.activeFilter)}}
            >
              همه ({userReports.length})
            </button>
            <button 
              onClick={() => filterReports('pending')}
              style={{...styles.filterButton, ...(activeFilter === 'pending' && styles.activeFilter)}}
            >
              در انتظار ({userReports.filter(r => r.status === 'pending').length})
            </button>
            <button 
              onClick={() => filterReports('approved')}
              style={{...styles.filterButton, ...(activeFilter === 'approved' && styles.activeFilter)}}
            >
              تأیید شده ({userReports.filter(r => r.status === 'approved').length})
            </button>
            <button 
              onClick={() => filterReports('completed')}
              style={{...styles.filterButton, ...(activeFilter === 'completed' && styles.activeFilter)}}
            >
              تکمیل شده ({userReports.filter(r => r.status === 'completed').length})
            </button>
          </div>
        </div>
        
        <div style={styles.reportsList}>
          {filteredReports.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📄</div>
              <p>هیچ گزارشی یافت نشد</p>
            </div>
          ) : (
            filteredReports.map(report => (
              <div key={report.id} style={styles.reportItem}>
                <div style={styles.reportHeader}>
                  <div>
                    <h3 style={styles.reportTitle}>{report.title}</h3>
                    <div style={styles.reportMeta}>
                      <span>🏭 {report.equipment_name || report.equipment_code}</span>
                      <span>📅 {report.date}</span>
                      <span>⏱️ {report.hours_spent} ساعت</span>
                      <span style={{
                        ...styles.priorityBadge,
                        backgroundColor: getPriorityColor(report.priority)
                      }}>
                        {getPriorityText(report.priority)}
                      </span>
                    </div>
                  </div>
                  <span style={{
                    ...styles.statusBadge,
                    backgroundColor: getStatusColor(report.status)
                  }}>
                    {getStatusText(report.status)}
                  </span>
                </div>
                
                <div style={styles.reportBody}>
                  <p><strong>نوع:</strong> {getReportTypeText(report.report_type)}</p>
                  <p><strong>شرح:</strong> {report.description}</p>
                  <p><strong>کار انجام شده:</strong> {report.work_performed}</p>
                  
                  {report.parts_used && report.parts_used.length > 0 && (
                    <div style={styles.partsList}>
                      <strong>قطعات مصرفی:</strong>
                      <div style={styles.partsTags}>
                        {report.parts_used.map((part, index) => (
                          <span key={index} style={styles.partTag}>{part}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                {report.approved_by_name && (
                  <div style={styles.reportFooter}>
                    <span>✅ تأیید شده توسط: {report.approved_by_name}</span>
                    {report.approved_at && (
                      <span>📅 در تاریخ: {new Date(report.approved_at).toLocaleDateString('fa-IR')}</span>
                    )}
                  </div>
                )}
                
                {report.completed_at && (
                  <div style={styles.reportFooter}>
                    <span>🎉 تکمیل شده در: {new Date(report.completed_at).toLocaleDateString('fa-IR')}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* مودال تاریخچه تجهیز */}
      {showEquipmentHistoryModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>📜 تاریخچه گزارش‌های تجهیز</h3>
              <button 
                onClick={() => setShowEquipmentHistoryModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div style={styles.modalBody}>
              {equipmentHistory.length === 0 ? (
                <div style={styles.emptyState}>
                  <p>هیچ گزارشی برای این تجهیز ثبت نشده است</p>
                </div>
              ) : (
                <div style={styles.historyList}>
                  {equipmentHistory.map((item, index) => (
                    <div key={index} style={styles.historyItem}>
                      <div style={styles.historyHeader}>
                        <strong>{item.title}</strong>
                        <span style={{
                          ...styles.statusBadgeSmall,
                          backgroundColor: getStatusColor(item.status)
                        }}>
                          {getStatusText(item.status)}
                        </span>
                      </div>
                      
                      <div style={styles.historyDetails}>
                        <p><strong>کاربر:</strong> {item.user_name}</p>
                        <p><strong>تاریخ:</strong> {item.date || (item.created_at ? new Date(item.created_at).toLocaleDateString('fa-IR') : 'نامشخص')}</p>
                        <p><strong>زمان صرف شده:</strong> {item.hours_spent} ساعت</p>
                        <p><strong>شرح:</strong> {item.description}</p>
                        
                        {item.work_performed && (
                          <p><strong>کار انجام شده:</strong> {item.work_performed}</p>
                        )}
                        
                        {item.parts_used && item.parts_used.length > 0 && (
                          <div style={styles.partsListSmall}>
                            <strong>قطعات:</strong>
                            <div style={styles.partsTagsSmall}>
                              {item.parts_used.map((part, idx) => (
                                <span key={idx} style={styles.partTagSmall}>{part}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div style={styles.modalFooter}>
              <button 
                onClick={() => setShowEquipmentHistoryModal(false)}
                style={styles.cancelButton}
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

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'Vazir, Arial',
    direction: 'rtl'
  },
  header: {
    background: 'linear-gradient(135deg, #3498db, #2980b9)',
    color: 'white',
    borderRadius: '12px',
    marginBottom: '20px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
  },
  headerContent: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px'
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  },
  userAvatar: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    background: 'rgba(255,255,255,0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px'
  },
  title: {
    margin: '0',
    fontSize: '24px'
  },
  subtitle: {
    margin: '5px 0 0 0',
    opacity: '0.9'
  },
  headerActions: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center'
  },
  refreshButton: {
    padding: '8px 12px',
    background: 'rgba(255,255,255,0.2)',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'white',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  logoutButton: {
    padding: '8px 16px',
    background: 'rgba(255,255,255,0.2)',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'white',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  message: {
    padding: '15px',
    background: '#4caf50',
    color: 'white',
    borderRadius: '8px',
    marginBottom: '20px',
    animation: 'slideIn 0.3s'
  },
  dashboard: {
    marginBottom: '30px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  statCard: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    textAlign: 'center',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
    border: '1px solid #eee'
  },
  statIcon: {
    fontSize: '36px',
    marginBottom: '15px'
  },
  statNumber: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: '5px'
  },
  statLabel: {
    color: '#7f8c8d',
    fontSize: '14px'
  },
  userProfile: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
    border: '1px solid #eee'
  },
  profileInfo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '15px',
    marginTop: '15px'
  },
  profileItem: {
    padding: '10px',
    background: '#f8f9fa',
    borderRadius: '8px',
    fontSize: '14px'
  },
  section: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    marginBottom: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)'
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '15px'
  },
  filterButtons: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap'
  },
  filterButton: {
    padding: '8px 16px',
    background: '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    transition: 'all 0.3s'
  },
  activeFilter: {
    background: '#3498db',
    color: 'white',
    borderColor: '#3498db'
  },
  equipmentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '20px'
  },
  equipmentCard: {
    border: '1px solid #eee',
    borderRadius: '10px',
    padding: '20px',
    background: '#f9f9f9',
    transition: 'transform 0.3s',
    ':hover': {
      transform: 'translateY(-5px)',
      boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
    }
  },
  equipmentHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '15px'
  },
  equipmentName: {
    margin: '0',
    fontSize: '16px',
    color: '#2c3e50'
  },
  equipmentCode: {
    padding: '4px 10px',
    background: '#3498db',
    color: 'white',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold'
  },
  equipmentDetails: {
    marginBottom: '15px'
  },
  equipmentActions: {
    display: 'flex',
    gap: '10px'
  },
  reportButton: {
    padding: '8px 16px',
    background: '#2ecc71',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold',
    flex: 1
  },
  historyButton: {
    padding: '8px 16px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    flex: 1
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px',
    color: '#7f8c8d',
    gridColumn: '1 / -1'
  },
  emptyIcon: {
    fontSize: '48px',
    marginBottom: '15px'
  },
  toggleButton: {
    padding: '8px 16px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  form: {
    animation: 'fadeIn 0.3s'
  },
  formRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '20px'
  },
  formGroup: {
    marginBottom: '20px'
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 'bold',
    color: '#2c3e50',
    fontSize: '14px'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
    transition: 'border 0.3s'
  },
  select: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    background: 'white',
    boxSizing: 'border-box'
  },
  textarea: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    resize: 'vertical'
  },
  equipmentNote: {
    marginTop: '5px',
    fontSize: '13px',
    color: '#3498db',
    fontStyle: 'italic'
  },
  note: {
    marginTop: '5px',
    fontSize: '12px',
    color: '#666'
  },
  formNote: {
    padding: '15px',
    background: '#e8f4fc',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '14px',
    color: '#3498db'
  },
  formActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    marginTop: '20px'
  },
  cancelButton: {
    padding: '12px 24px',
    background: '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#666'
  },
  submitButton: {
    padding: '12px 24px',
    background: '#2ecc71',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  reportsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  reportItem: {
    padding: '20px',
    border: '1px solid #eee',
    borderRadius: '8px',
    background: '#f9f9f9'
  },
  reportHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '15px'
  },
  reportTitle: {
    margin: '0',
    fontSize: '18px',
    color: '#2c3e50'
  },
  statusBadge: {
    padding: '6px 15px',
    borderRadius: '20px',
    fontSize: '12px',
    color: 'white',
    fontWeight: 'bold',
    minWidth: '120px',
    textAlign: 'center'
  },
  reportDetails: {
    marginBottom: '15px'
  },
  reportFooter: {
    paddingTop: '15px',
    borderTop: '1px solid #eee',
    fontSize: '13px',
    color: '#666'
  },
  loading: {
    textAlign: 'center',
    padding: '50px',
    fontSize: '18px',
    color: '#666'
  }
};

export default UserPage;