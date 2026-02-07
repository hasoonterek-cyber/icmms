// src/pages/AdminPage.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ConfirmationModal from '../components/ConfirmationModal';
import ChatRoom from '../components/chat/ChatRoom';
import FrequentlyUsedParts from '../components/parts/FrequentlyUsedParts';
import OrganizationLevels from '../components/organization/OrganizationLevels';
import HierarchyManager from '../components/organization/HierarchyManager';

function AdminPage() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [units, setUnits] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showSpecialtyModal, setShowSpecialtyModal] = useState(false);
  const [showUserDetailsModal, setShowUserDetailsModal] = useState(false);
  const [showEquipmentDetailsModal, setShowEquipmentDetailsModal] = useState(false);
  const [showSpecialtyUsersModal, setShowSpecialtyUsersModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [selectedSpecialty, setSelectedSpecialty] = useState(null);
  const [specialtyUsers, setSpecialtyUsers] = useState([]);
  const [message, setMessage] = useState('');
  const [selectedEquipmentForMonitoring, setSelectedEquipmentForMonitoring] = useState(null);
  const [monitoringData, setMonitoringData] = useState(null);
  const [newUser, setNewUser] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '',
    role: 'technician',
    specialty_id: '',
    unit_id: '',
    phone: '',
    is_active: true,
    hierarchy_level: '',
    department_id: '',
    position: '',
    reports_to: ''
  });
  const [newEquipment, setNewEquipment] = useState({
    code: '',
    name: '',
    model: '',
    serial_number: '',
    manufacturer: '',
    unit_id: '',
    location: '',
    specifications: {},
    status: 'operational',
    health_score: 100
  });
  const [newSpecialty, setNewSpecialty] = useState({
    name: '',
    code: '',
    description: ''
  });
  const [filters, setFilters] = useState({
    specialty_id: '',
    role: '',
    is_active: ''
  });
  const [loading, setLoading] = useState({
    dashboard: false,
    users: false,
    equipments: false,
    specialties: false,
    analytics: false,
    monitoring: false
  });
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'warning'
  });
  const [showHierarchyModal, setShowHierarchyModal] = useState(false);
  const [selectedUserForHierarchy, setSelectedUserForHierarchy] = useState(null);
  const [hierarchyLevels, setHierarchyLevels] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([
    { id: 1, name: 'مدیر', department_id: 1 },
    { id: 2, name: 'سرپرست', department_id: 1 },
    { id: 3, name: 'کارشناس ارشد', department_id: 2 },
    { id: 4, name: 'کارشناس', department_id: 2 },
    { id: 5, name: 'تکنسین ارشد', department_id: 3 },
    { id: 6, name: 'تکنسین', department_id: 3 },
    { id: 7, name: 'اپراتور', department_id: 4 },
    { id: 8, name: 'کارمند', department_id: 5 }
  ]);

  // Auto-refresh data every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refreshAllData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user) {
      loadDashboard();
      loadRecentReports();
      loadSpecialties();
      loadUnits();
      loadHierarchyData();
      loadDepartments();
    }
  }, [user]);

  useEffect(() => {
    switch (activeTab) {
      case 'users':
        loadUsers();
        break;
      case 'equipments':
        loadEquipments();
        break;
      case 'specialties':
        loadSpecialties();
        break;
      case 'analytics':
        loadAnalytics();
        break;
    }
  }, [activeTab]);

  // اعمال فیلترها هنگام تغییر
  useEffect(() => {
    if (activeTab === 'users') {
      applyFilters();
    }
  }, [filters, users]);

  const refreshAllData = () => {
    console.log('🔄 رفرش کلی داده‌ها');
    if (activeTab === 'dashboard') {
      loadDashboard();
      loadRecentReports();
    } else if (activeTab === 'users') {
      loadUsers();
    } else if (activeTab === 'equipments') {
      loadEquipments();
    } else if (activeTab === 'specialties') {
      loadSpecialties();
    } else if (activeTab === 'analytics') {
      loadAnalytics();
    } else if (activeTab === 'monitoring') {
      if (selectedEquipmentForMonitoring) {
        loadMonitoringData(selectedEquipmentForMonitoring);
      }
    }
  };

  const loadDashboard = async () => {
    try {
      setLoading(prev => ({ ...prev, dashboard: true }));
      console.log('🔍 در حال بارگذاری داشبورد...');
      
      const data = await api.getAdminDashboard();
      console.log('📊 داده‌های داشبورد دریافت شد:', data);
      setDashboard(data);
    } catch (error) {
      console.error('خطا در بارگذاری داشبورد:', error);
      setMessage('❌ خطا در بارگذاری داشبورد');
    } finally {
      setLoading(prev => ({ ...prev, dashboard: false }));
    }
  };

  const loadRecentReports = async () => {
    try {
      const data = await api.getRecentReports();
      setRecentReports(data);
    } catch (error) {
      console.error('خطا در بارگذاری گزارش‌های اخیر:', error);
    }
  };

  const loadUsers = async () => {
    try {
      setLoading(prev => ({ ...prev, users: true }));
      const data = await api.getAllUsers();
      const sortedUsers = data.sort((a, b) => a.full_name?.localeCompare(b.full_name, 'fa') || 0);
      setUsers(sortedUsers);
      setFilteredUsers(sortedUsers);
      console.log(`👥 ${sortedUsers.length} کاربر بارگذاری شد`);
    } catch (error) {
      console.error('خطا در بارگذاری کاربران:', error);
      setMessage('❌ خطا در بارگذاری کاربران');
    } finally {
      setLoading(prev => ({ ...prev, users: false }));
    }
  };

  const loadHierarchyData = async () => {
    try {
      const data = await api.getOrganizationHierarchy();
      setHierarchyLevels(data);
      console.log('🏢 داده‌های سلسله مراتبی بارگذاری شد');
    } catch (error) {
      console.error('خطا در بارگذاری داده‌های سلسله مراتبی:', error);
      // داده‌های پیش‌فرض
      setHierarchyLevels([
        { id: 1, level_name: 'مدیریت ارشد', level_code: 'executive', department: 'مدیریت' },
        { id: 2, level_name: 'مدیریت میانی', level_code: 'middle', department: 'مدیریت' },
        { id: 3, level_name: 'سرپرست', level_code: 'supervisor', department: 'عملیات' },
        { id: 4, level_name: 'کارشناس', level_code: 'expert', department: 'فنی' },
        { id: 5, level_name: 'تکنسین', level_code: 'technician', department: 'تعمیرات' }
      ]);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await api.getDepartments();
      setDepartments(data);
    } catch (error) {
      console.error('خطا در بارگذاری دپارتمان‌ها:', error);
      // داده‌های پیش‌فرض
      setDepartments([
        { id: 1, name: 'مدیریت', code: 'management' },
        { id: 2, name: 'فنی و مهندسی', code: 'engineering' },
        { id: 3, name: 'تعمیرات', code: 'maintenance' },
        { id: 4, name: 'عملیات', code: 'operations' },
        { id: 5, name: 'پشتیبانی', code: 'support' }
      ]);
    }
  };

  const applyFilters = async () => {
    try {
      // اگر هیچ فیلتری فعال نیست، همه کاربران را نشان بده
      if (!filters.specialty_id && !filters.role && (filters.is_active === '' || filters.is_active === undefined)) {
        setFilteredUsers(users);
        return;
      }

      const filtered = await api.filterUsers(filters);
      setFilteredUsers(filtered);
    } catch (error) {
      console.error('خطا در فیلتر کردن کاربران:', error);
      setFilteredUsers(users); // در صورت خطا، همه کاربران را نشان بده
    }
  };

  const loadEquipments = async () => {
    try {
      setLoading(prev => ({ ...prev, equipments: true }));
      const data = await api.getAllEquipments();
      setEquipments(data);
    } catch (error) {
      console.error('خطا در بارگذاری تجهیزات:', error);
      setMessage('❌ خطا در بارگذاری تجهیزات');
    } finally {
      setLoading(prev => ({ ...prev, equipments: false }));
    }
  };

  const loadSpecialties = async () => {
    try {
      setLoading(prev => ({ ...prev, specialties: true }));
      const data = await api.getAllSpecialties();
      setSpecialties(data);
    } catch (error) {
      console.error('خطا در بارگذاری گرایش‌ها:', error);
      setMessage('❌ خطا در بارگذاری گرایش‌ها');
    } finally {
      setLoading(prev => ({ ...prev, specialties: false }));
    }
  };

  const loadSpecialtyUsers = async (specialtyId) => {
    try {
      const data = await api.getSpecialtyUsers(specialtyId);
      setSpecialtyUsers(data);
      const specialty = specialties.find(s => s.id === specialtyId);
      setSelectedSpecialty(specialty);
      setShowSpecialtyUsersModal(true);
    } catch (error) {
      console.error('خطا در بارگذاری کاربران گرایش:', error);
      setMessage('❌ خطا در بارگذاری کاربران گرایش');
    }
  };

  const loadUnits = async () => {
    try {
      const data = await api.getAllUnits();
      setUnits(data);
    } catch (error) {
      console.error('خطا در بارگذاری واحدها:', error);
      setMessage('❌ خطا در بارگذاری واحدها');
    }
  };

  const loadAnalytics = async () => {
    try {
      setLoading(prev => ({ ...prev, analytics: true }));
      const data = await api.getReportsAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('خطا در بارگذاری آنالیز:', error);
      setMessage('❌ خطا در بارگذاری آنالیز');
    } finally {
      setLoading(prev => ({ ...prev, analytics: false }));
    }
  };

  const loadMonitoringData = async (equipmentId) => {
    try {
      setLoading(prev => ({ ...prev, monitoring: true }));
      const data = await api.getMonitoringDashboard(equipmentId);
      setMonitoringData(data);
      
      // همچنین هشدارهای فعال را بارگذاری کن
      const alerts = await api.getMonitoringAlerts(equipmentId, null, false, 10);
      console.log('هشدارهای فعال:', alerts);
      
    } catch (error) {
      console.error('خطا در بارگذاری داده‌های پایش:', error);
      setMessage('❌ خطا در بارگذاری داده‌های پایش');
    } finally {
      setLoading(prev => ({ ...prev, monitoring: false }));
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      // اعتبارسنجی
      if (!newUser.username || !newUser.full_name || !newUser.email || !newUser.password) {
        setMessage('❌ لطفا تمام فیلدهای الزامی را پر کنید');
        return;
      }

      // داده‌ها را مطابق API تنظیم می‌کنیم
      const userDataForAPI = {
        username: newUser.username,
        full_name: newUser.full_name,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
        specialty_id: newUser.specialty_id || null,
        unit_id: newUser.unit_id || null,
        phone: newUser.phone || '',
        is_active: true
      };

      console.log("📤 ارسال داده کاربر به API:", userDataForAPI);
      
      // ارسال درخواست
      const response = await fetch('http://localhost:8000/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${api.getUserFromStorage()?.token}`
        },
        body: JSON.stringify(userDataForAPI)
      });
      
      const result = await response.json();
      console.log("📥 پاسخ API:", result);
      
      if (response.ok) {
        setMessage('✅ کاربر با موفقیت ایجاد شد');
        setShowUserModal(false);
        
        // ریست فرم
        setNewUser({
          username: '',
          full_name: '',
          email: '',
          password: '',
          role: 'technician',
          specialty_id: '',
          unit_id: '',
          phone: '',
          is_active: true,
          hierarchy_level: '',
          department_id: '',
          position: '',
          reports_to: ''
        });
        
        // **رفرش مهم - با تاخیر**
        console.log('🔄 شروع رفرش داده‌ها...');
        setTimeout(async () => {
          await loadUsers();
          console.log('✅ کاربران رفرش شدند');
          
          await loadDashboard();
          console.log('✅ داشبورد رفرش شد');
          
          await loadRecentReports();
          console.log('✅ گزارش‌ها رفرش شدند');
        }, 1000);
        
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage(`❌ خطا: ${result.detail || result.message || 'خطای ناشناخته'}`);
      }
    } catch (error) {
      console.error('خطا در ایجاد کاربر:', error);
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleUpdateUser = async (userData) => {
    try {
      const result = await api.updateUser(selectedUser.id, userData);
      setMessage(result.message || '✅ کاربر با موفقیت به‌روزرسانی شد');
      setShowUserDetailsModal(false);
      await loadUsers();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('خطا در به‌روزرسانی کاربر:', error);
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleDeleteUser = async (userId) => {
    setConfirmationModal({
      isOpen: true,
      title: 'حذف کاربر',
      message: 'آیا از حذف این کاربر اطمینان دارید؟ این عمل برگشت‌ناپذیر است.',
      type: 'danger',
      onConfirm: async () => {
        try {
          const result = await api.deleteUser(userId);
          setMessage(result.message || '✅ کاربر با موفقیت حذف شد');
          await loadUsers();
          await loadDashboard();
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          console.error('خطا در حذف کاربر:', error);
          setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
        }
      }
    });
  };

  const handleCreateEquipment = async (e) => {
    e.preventDefault();
    try {
      // اعتبارسنجی
      if (!newEquipment.code || !newEquipment.name || !newEquipment.unit_id) {
        setMessage('❌ لطفا کد، نام و واحد تجهیز را وارد کنید');
        return;
      }

      console.log("📤 ارسال داده تجهیز به API:", newEquipment);
      const result = await api.createEquipment(newEquipment);
      console.log("📥 پاسخ API:", result);
      
      if (result) {
        setMessage('✅ تجهیز با موفقیت ایجاد شد');
        setShowEquipmentModal(false);
        setNewEquipment({
          code: '',
          name: '',
          model: '',
          serial_number: '',
          manufacturer: '',
          unit_id: '',
          location: '',
          specifications: {},
          status: 'operational',
          health_score: 100
        });
        
        // بارگذاری مجدد داده‌ها
        await loadEquipments();
        await loadDashboard();
        
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ خطا در ایجاد تجهیز');
      }
    } catch (error) {
      console.error('خطا در ایجاد تجهیز:', error);
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleUpdateEquipment = async (equipmentData) => {
    try {
      const result = await api.updateEquipment(selectedEquipment.id, equipmentData);
      setMessage(result.message || '✅ تجهیز با موفقیت به‌روزرسانی شد');
      setShowEquipmentDetailsModal(false);
      await loadEquipments();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('خطا در به‌روزرسانی تجهیز:', error);
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleDeleteEquipment = async (equipmentId) => {
    setConfirmationModal({
      isOpen: true,
      title: 'حذف تجهیز',
      message: 'آیا از حذف این تجهیز اطمینان دارید؟ این عمل برگشت‌ناپذیر است.',
      type: 'danger',
      onConfirm: async () => {
        try {
          const result = await api.deleteEquipment(equipmentId);
          setMessage(result.message || '✅ تجهیز با موفقیت حذف شد');
          await loadEquipments();
          await loadDashboard();
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          console.error('خطا در حذف تجهیز:', error);
          setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
        }
      }
    });
  };

  const handleCreateSpecialty = async (e) => {
    e.preventDefault();
    try {
      if (!newSpecialty.name || !newSpecialty.code) {
        setMessage('❌ لطفا نام و کد گرایش را وارد کنید');
        return;
      }

      console.log("📤 ارسال داده گرایش به API:", newSpecialty);
      const result = await api.createSpecialty(newSpecialty);
      console.log("📥 پاسخ API:", result);
      
      if (result) {
        setMessage('✅ گرایش با موفقیت ایجاد شد');
        setShowSpecialtyModal(false);
        setNewSpecialty({
          name: '',
          code: '',
          description: ''
        });
        
        // بارگذاری مجدد گرایش‌ها
        await loadSpecialties();
        
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ خطا در ایجاد گرایش');
      }
    } catch (error) {
      console.error('خطا در ایجاد گرایش:', error);
      setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
    }
  };

  const handleDeleteSpecialty = async (specialtyId) => {
    setConfirmationModal({
      isOpen: true,
      title: 'حذف گرایش',
      message: 'آیا از حذف این گرایش اطمینان دارید؟ این عمل برگشت‌ناپذیر است.',
      type: 'danger',
      onConfirm: async () => {
        try {
          const result = await api.deleteSpecialty(specialtyId);
          setMessage(result.message || '✅ گرایش با موفقیت حذف شد');
          await loadSpecialties();
          setConfirmationModal({ ...confirmationModal, isOpen: false });
          setTimeout(() => setMessage(''), 3000);
        } catch (error) {
          console.error('خطا در حذف گرایش:', error);
          setMessage(`❌ خطا: ${error.message || 'خطای ناشناخته'}`);
        }
      }
    });
  };

  const handleViewUserDetails = async (userId) => {
    try {
      const data = await api.getUserDetails(userId);
      setSelectedUser(data);
      setShowUserDetailsModal(true);
    } catch (error) {
      console.error('خطا در بارگذاری جزئیات کاربر:', error);
      setMessage('❌ خطا در بارگذاری جزئیات کاربر');
    }
  };

  const handleViewEquipmentDetails = async (equipmentId) => {
    try {
      const data = await api.getEquipmentDetails(equipmentId);
      setSelectedEquipment(data);
      setShowEquipmentDetailsModal(true);
    } catch (error) {
      console.error('خطا در بارگذاری جزئیات تجهیز:', error);
      setMessage('❌ خطا در بارگذاری جزئیات تجهیز');
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return '#e74c3c';
      case 'supervisor': return '#f39c12';
      case 'technician': return '#3498db';
      default: return '#95a5a6';
    }
  };

  const getRoleText = (role) => {
    switch (role) {
      case 'admin': return 'مدیر کل';
      case 'supervisor': return 'سرپرست';
      case 'technician': return 'تکنسین';
      default: return role;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'operational': return '#4caf50';
      case 'needs_maintenance': return '#ff9800';
      case 'under_maintenance': return '#2196f3';
      case 'critical': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'operational': return 'در حال کار';
      case 'needs_maintenance': return 'نیاز تعمیر';
      case 'under_maintenance': return 'در حال تعمیر';
      case 'critical': return 'خراب';
      default: return status;
    }
  };

  const renderDashboard = () => {
    if (loading.dashboard) {
      return <div style={styles.loading}>در حال بارگذاری داشبورد...</div>;
    }

    if (!dashboard) {
      return <div style={styles.loading}>در حال بارگذاری...</div>;
    }

    return (
      <div style={styles.dashboardContent}>
        <div style={styles.dashboardHeader}>
          <h2>📊 آمار کلی سیستم</h2>
          <button 
            onClick={() => {
              console.log('🔄 رفرش دستی داشبورد');
              loadDashboard();
              loadRecentReports();
            }}
            style={styles.refreshButton}
            title="به‌روزرسانی"
          >
            🔄
          </button>
        </div>
        
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statIcon}>👥</div>
            <div style={styles.statNumber}>{dashboard.statistics?.total_users || 0}</div>
            <div style={styles.statLabel}>کاربران</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>🏭</div>
            <div style={styles.statNumber}>{dashboard.statistics?.total_equipments || 0}</div>
            <div style={styles.statLabel}>تجهیزات</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>📋</div>
            <div style={styles.statNumber}>{dashboard.statistics?.total_reports || 0}</div>
            <div style={styles.statLabel}>گزارش‌ها</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>✅</div>
            <div style={styles.statNumber}>
              {dashboard.statistics?.reports_by_status?.completed || 
               dashboard.reports_by_status?.completed || 0}
            </div>
            <div style={styles.statLabel}>تکمیل شده</div>
          </div>
          
          <div style={styles.statCard}>
            <div style={styles.statIcon}>🔧</div>
            <div style={styles.statNumber}>
              {(dashboard.statistics?.pending_reports || 0) + 
               (dashboard.statistics?.reports_by_status?.approved || 0)}
            </div>
            <div style={styles.statLabel}>فعال</div>
          </div>
        </div>

        {/* گزارش‌های اخیر */}
        <div style={styles.section}>
          <h3>📝 گزارش‌های اخیر</h3>
          <div style={styles.recentReports}>
            {recentReports.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>📄</div>
                <p>هیچ گزارشی یافت نشد</p>
              </div>
            ) : (
              recentReports.slice(0, 5).map(report => (
                <div key={report.id} style={styles.recentReportItem}>
                  <div style={styles.recentReportHeader}>
                    <span style={styles.recentReportTitle}>{report.title}</span>
                    <span style={{
                      ...styles.recentReportStatus,
                      backgroundColor: getStatusColor(report.status)
                    }}>
                      {getStatusText(report.status)}
                    </span>
                  </div>
                  <div style={styles.recentReportDetails}>
                    <span>توسط: {report.user_name || 'نامشخص'}</span>
                    <span>تاریخ: {report.date || 'نامشخص'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* وضعیت تجهیزات */}
        <div style={styles.section}>
          <h3>📊 وضعیت تجهیزات</h3>
          <div style={styles.statusGrid}>
            {dashboard.statistics?.equipments_by_status ? (
              Object.entries(dashboard.statistics.equipments_by_status).map(([status, count]) => (
                <div key={status} style={styles.statusCard}>
                  <div style={{
                    ...styles.statusIndicator,
                    backgroundColor: getStatusColor(status)
                  }}></div>
                  <div style={styles.statusCount}>{count}</div>
                  <div style={styles.statusName}>{getStatusText(status)}</div>
                </div>
              ))
            ) : (
              <div style={styles.emptyState}>
                <p>اطلاعات وضعیت تجهیزات در دسترس نیست</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMonitoring = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>📊 سیستم پایش هوشمند</h2>
        <select
          value={selectedEquipmentForMonitoring || ''}
          onChange={(e) => {
            setSelectedEquipmentForMonitoring(e.target.value);
            if (e.target.value) {
              loadMonitoringData(e.target.value);
            }
          }}
          style={styles.select}
        >
          <option value="">انتخاب تجهیز برای پایش</option>
          {equipments.map(eq => (
            <option key={eq.id} value={eq.id}>
              {eq.name} ({eq.code})
            </option>
          ))}
        </select>
      </div>
      
      {selectedEquipmentForMonitoring ? (
        monitoringData ? (
          <div style={styles.monitoringDashboard}>
            <div style={styles.section}>
              <h3>📈 اطلاعات پایش تجهیز</h3>
              <div style={styles.statsGrid}>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>📊</div>
                  <div style={styles.statNumber}>{monitoringData.current_value || '--'}</div>
                  <div style={styles.statLabel}>مقدار فعلی</div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>⚡</div>
                  <div style={styles.statNumber}>{monitoringData.unit || '--'}</div>
                  <div style={styles.statLabel}>واحد</div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>📈</div>
                  <div style={styles.statNumber}>{monitoringData.trend || '--'}</div>
                  <div style={styles.statLabel}>روند</div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>⚠️</div>
                  <div style={styles.statNumber}>{monitoringData.alerts_count || 0}</div>
                  <div style={styles.statLabel}>هشدار فعال</div>
                </div>
              </div>
            </div>
            
            {monitoringData.recent_data && monitoringData.recent_data.length > 0 && (
              <div style={styles.section}>
                <h3>📋 داده‌های اخیر</h3>
                <div style={styles.tableContainer}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.tableHeader}>زمان</th>
                        <th style={styles.tableHeader}>مقدار</th>
                        <th style={styles.tableHeader}>واحد</th>
                        <th style={styles.tableHeader}>وضعیت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monitoringData.recent_data.map((data, index) => (
                        <tr key={index}>
                          <td style={styles.tableCell}>{data.timestamp || '--'}</td>
                          <td style={styles.tableCell}>{data.value || '--'}</td>
                          <td style={styles.tableCell}>{data.unit || '--'}</td>
                          <td style={styles.tableCell}>
                            <span style={{
                              ...styles.statusBadge,
                              backgroundColor: data.status === 'normal' ? '#4caf50' : 
                                             data.status === 'warning' ? '#ff9800' : '#f44336'
                            }}>
                              {data.status === 'normal' ? 'عادی' : 
                               data.status === 'warning' ? 'هشدار' : 'خطر'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={styles.loading}>در حال بارگذاری داده‌های پایش...</div>
        )
      ) : (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📊</div>
          <p>لطفا یک تجهیز را برای مشاهده پایش انتخاب کنید</p>
        </div>
      )}
    </div>
  );

  const renderUsers = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>👥 مدیریت کاربران ({filteredUsers.length})</h2>
        <div style={styles.tabActions}>
          <button 
            onClick={() => setShowUserModal(true)}
            style={styles.addButton}
          >
            ➕ کاربر جدید
          </button>
          <button 
            onClick={() => {
              console.log('🔄 رفرش دستی کاربران');
              loadUsers();
            }}
            style={styles.refreshButton}
            title="به‌روزرسانی"
          >
            🔄
          </button>
        </div>
      </div>

      {/* فیلترها */}
      <div style={styles.filterSection}>
        <div style={styles.filterGrid}>
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>گرایش:</label>
            <select
              value={filters.specialty_id}
              onChange={(e) => setFilters({...filters, specialty_id: e.target.value})}
              style={styles.filterSelect}
            >
              <option value="">همه گرایش‌ها</option>
              {specialties.map(spec => (
                <option key={spec.id} value={spec.id}>{spec.name}</option>
              ))}
            </select>
          </div>
          
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>نقش:</label>
            <select
              value={filters.role}
              onChange={(e) => setFilters({...filters, role: e.target.value})}
              style={styles.filterSelect}
            >
              <option value="">همه نقش‌ها</option>
              <option value="admin">مدیر</option>
              <option value="supervisor">سرپرست</option>
              <option value="technician">تکنسین</option>
            </select>
          </div>
          
          <div style={styles.filterGroup}>
            <label style={styles.filterLabel}>وضعیت:</label>
            <select
              value={filters.is_active}
              onChange={(e) => setFilters({...filters, is_active: e.target.value})}
              style={styles.filterSelect}
            >
              <option value="">همه</option>
              <option value="true">فعال</option>
              <option value="false">غیرفعال</option>
            </select>
          </div>
          
          <button 
            onClick={applyFilters}
            style={styles.filterButton}
          >
            🔍 اعمال فیلتر
          </button>
          
          <button 
            onClick={() => {
              setFilters({ specialty_id: '', role: '', is_active: '' });
              setFilteredUsers(users);
            }}
            style={styles.clearFilterButton}
          >
            🗑️ پاک کردن فیلتر
          </button>
        </div>
      </div>
      
      {loading.users ? (
        <div style={styles.loading}>در حال بارگذاری کاربران...</div>
      ) : (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.tableHeader}>نام کامل</th>
                <th style={styles.tableHeader}>نام کاربری</th>
                <th style={styles.tableHeader}>ایمیل</th>
                <th style={styles.tableHeader}>نقش</th>
                <th style={styles.tableHeader}>گرایش</th>
                <th style={styles.tableHeader}>وضعیت</th>
                <th style={styles.tableHeader}>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={styles.noData}>
                    هیچ کاربری یافت نشد
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => (
                  <tr key={user.id}>
                    <td style={styles.tableCell}>{user.full_name || '—'}</td>
                    <td style={styles.tableCell}>{user.username || '—'}</td>
                    <td style={styles.tableCell}>{user.email || '—'}</td>
                    <td style={styles.tableCell}>
                      <span style={{
                        ...styles.roleBadge,
                        backgroundColor: getRoleColor(user.role)
                      }}>
                        {getRoleText(user.role)}
                      </span>
                    </td>
                    <td style={styles.tableCell}>
                      {user.specialty_name ? (
                        <span>{user.specialty_name}</span>
                      ) : (
                        <span style={{ color: '#f39c12', fontStyle: 'italic' }}>
                          بدون گرایش
                        </span>
                      )}
                    </td>
                    <td style={styles.tableCell}>
                      <span style={{
                        ...styles.statusBadge,
                        backgroundColor: user.is_active ? '#4caf50' : '#f44336'
                      }}>
                        {user.is_active ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                    <td style={styles.tableCell}>
                      <div style={styles.actionButtons}>
                        <button 
                          onClick={() => handleViewUserDetails(user.id)}
                          style={styles.viewButton}
                          title="مشاهده جزئیات"
                        >
                          👁️
                        </button>
                        
                        <button 
                          onClick={() => {
                            setSelectedUserForHierarchy(user);
                            setShowHierarchyModal(true);
                          }}
                          style={styles.hierarchyButton}
                          title="مدیریت ساختار سازمانی"
                        >
                          🏢
                        </button>
                        
                        {user.role !== 'admin' && (
                          <button 
                            onClick={() => handleDeleteUser(user.id)}
                            style={styles.deleteButton}
                            title="حذف کاربر"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderEquipments = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>🏭 مدیریت تجهیزات ({equipments.length})</h2>
        <div style={styles.tabActions}>
          <button 
            onClick={() => setShowEquipmentModal(true)}
            style={styles.addButton}
          >
            ➕ تجهیز جدید
          </button>
          <button 
            onClick={refreshAllData}
            style={styles.refreshButton}
            title="به‌روزرسانی"
          >
            🔄
          </button>
        </div>
      </div>
      
      {loading.equipments ? (
        <div style={styles.loading}>در حال بارگذاری تجهیزات...</div>
      ) : (
        <div style={styles.equipmentGrid}>
          {equipments.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>🏭</div>
              <p>هیچ تجهیزی یافت نشد</p>
            </div>
          ) : (
            equipments.map(equipment => (
              <div key={equipment.id} style={styles.equipmentCard}>
                <div style={styles.equipmentHeader}>
                  <h3 style={styles.equipmentName}>{equipment.name}</h3>
                  <span style={{
                    ...styles.statusBadge,
                    backgroundColor: getStatusColor(equipment.status)
                  }}>
                    {getStatusText(equipment.status)}
                  </span>
                </div>
                
                <div style={styles.equipmentDetails}>
                  <p><strong>کد:</strong> {equipment.code}</p>
                  <p><strong>مدل:</strong> {equipment.model || '—'}</p>
                  <p><strong>سازنده:</strong> {equipment.manufacturer || '—'}</p>
                  <p><strong>محل:</strong> {equipment.location || '—'}</p>
                  <p><strong>سلامت:</strong> {equipment.health_score || 100}%</p>
                  <p><strong>واحد:</strong> {equipment.unit_name || '—'}</p>
                </div>
                
                <div style={styles.equipmentActions}>
                  <button 
                    onClick={() => handleViewEquipmentDetails(equipment.id)}
                    style={styles.viewButton}
                  >
                    👁️ جزئیات
                  </button>
                  <button 
                    onClick={() => handleDeleteEquipment(equipment.id)}
                    style={styles.deleteButton}
                  >
                    🗑️ حذف
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderSpecialties = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>🎯 مدیریت گرایش‌ها ({specialties.length})</h2>
        <div style={styles.tabActions}>
          <button 
            onClick={() => setShowSpecialtyModal(true)}
            style={styles.addButton}
          >
            ➕ گرایش جدید
          </button>
          <button 
            onClick={refreshAllData}
            style={styles.refreshButton}
            title="به‌روزرسانی"
          >
            🔄
          </button>
        </div>
      </div>
      
      {loading.specialties ? (
        <div style={styles.loading}>در حال بارگذاری گرایش‌ها...</div>
      ) : (
        <div style={styles.specialtiesGrid}>
          {specialties.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>🎯</div>
              <p>هیچ گرایشی یافت نشد</p>
            </div>
          ) : (
            specialties.map(specialty => (
              <div key={specialty.id} style={styles.specialtyCard}>
                <div style={styles.specialtyHeader}>
                  <div>
                    <h3 style={styles.specialtyName}>{specialty.name}</h3>
                    <span style={styles.specialtyCode}>{specialty.code}</span>
                  </div>
                  <span style={styles.userCountBadge}>
                    👥 {specialty.user_count || 0} کاربر
                  </span>
                </div>
                
                {specialty.description && (
                  <p style={styles.specialtyDescription}>{specialty.description}</p>
                )}
                
                <div style={styles.specialtyActions}>
                  <button 
                    onClick={() => loadSpecialtyUsers(specialty.id)}
                    style={styles.viewUsersButton}
                  >
                    👥 مشاهده کاربران
                  </button>
                  <button 
                    onClick={() => handleDeleteSpecialty(specialty.id)}
                    style={styles.deleteButton}
                  >
                    🗑️ حذف
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderAnalytics = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>📈 آنالیز گزارشات</h2>
        <button 
          onClick={refreshAllData}
          style={styles.refreshButton}
          title="به‌روزرسانی"
        >
          🔄
        </button>
      </div>
      
      {loading.analytics ? (
        <div style={styles.loading}>در حال بارگذاری آنالیز...</div>
      ) : analytics ? (
        <div style={styles.analyticsContent}>
          {/* آمار کلی */}
          <div style={styles.analyticsStats}>
            <div style={styles.analyticsStat}>
              <div style={styles.analyticsStatNumber}>{analytics.total || 0}</div>
              <div style={styles.analyticsStatLabel}>کل گزارشات</div>
            </div>
            
            <div style={styles.analyticsStat}>
              <div style={styles.analyticsStatNumber}>
                {analytics.by_status?.completed || 0}
              </div>
              <div style={styles.analyticsStatLabel}>تکمیل شده</div>
            </div>

            <div style={styles.analyticsStat}>
              <div style={styles.analyticsStatNumber}>
                {analytics.by_status?.pending || 0}
              </div>
              <div style={styles.analyticsStatLabel}>در انتظار</div>
            </div>
          </div>

          {/* نمودار گرایش‌ها */}
          {analytics.by_specialty && Object.keys(analytics.by_specialty).length > 0 && (
            <div style={styles.chartSection}>
              <h3>📊 توزیع بر اساس گرایش</h3>
              <div style={styles.chart}>
                {Object.entries(analytics.by_specialty).map(([spec, count]) => (
                  <div key={spec} style={styles.chartItem}>
                    <div style={styles.chartLabel}>
                      <span>{spec}</span>
                      <span>{count}</span>
                    </div>
                    <div style={styles.chartBarContainer}>
                      <div 
                        style={{
                          ...styles.chartBar,
                          width: `${(count / (analytics.total || 1)) * 100}%`,
                          backgroundColor: '#3498db'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* نمودار اولویت */}
          {analytics.by_priority && (
            <div style={styles.chartSection}>
              <h3>⚠️ توزیع بر اساس اولویت</h3>
              <div style={styles.priorityGrid}>
                <div style={styles.priorityItem}>
                  <div style={{...styles.priorityIndicator, backgroundColor: '#e74c3c'}}></div>
                  <div style={styles.priorityCount}>{analytics.by_priority.high || 0}</div>
                  <div style={styles.priorityLabel}>بالا</div>
                </div>
                <div style={styles.priorityItem}>
                  <div style={{...styles.priorityIndicator, backgroundColor: '#f39c12'}}></div>
                  <div style={styles.priorityCount}>{analytics.by_priority.medium || 0}</div>
                  <div style={styles.priorityLabel}>متوسط</div>
                </div>
                <div style={styles.priorityItem}>
                  <div style={{...styles.priorityIndicator, backgroundColor: '#3498db'}}></div>
                  <div style={styles.priorityCount}>{analytics.by_priority.low || 0}</div>
                  <div style={styles.priorityLabel}>پایین</div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📊</div>
          <p>داده‌های آنالیز در دسترس نیست</p>
        </div>
      )}
    </div>
  );

  // کامپوننت‌های جدید
  const renderChatRoom = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>💬 چت روم</h2>
        <button 
          onClick={refreshAllData}
          style={styles.refreshButton}
          title="به‌روزرسانی"
        >
          🔄
        </button>
      </div>
      <ChatRoom userRole="admin" />
    </div>
  );

  const renderFrequentParts = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>🔩 قطعات پرمصرف</h2>
        <button 
          onClick={refreshAllData}
          style={styles.refreshButton}
          title="به‌روزرسانی"
        >
          🔄
        </button>
      </div>
      <FrequentlyUsedParts />
    </div>
  );

  const renderOrganization = () => (
    <div style={styles.tabContent}>
      <div style={styles.tabHeader}>
        <h2>🏢 ساختار سازمانی</h2>
        <button 
          onClick={refreshAllData}
          style={styles.refreshButton}
          title="به‌روزرسانی"
        >
          🔄
        </button>
      </div>
      <OrganizationLevels />
    </div>
  );

  if (!user) {
    return <div style={styles.loading}>در حال بارگذاری...</div>;
  }

  return (
    <div style={styles.container}>
      {/* هدر */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div>
            <h1 style={styles.title}>👑 پنل مدیریت iCMMS</h1>
            <p style={styles.subtitle}>مدیریت کامل سیستم نگهداری و تعمیرات</p>
          </div>
          <div style={styles.userInfo}>
            <span>{user.full_name} ({getRoleText(user.role)})</span>
            <button onClick={logout} style={styles.logoutButton}>
              خروج
            </button>
          </div>
        </div>
      </header>

      {/* پیام */}
      {message && (
        <div style={{
          ...styles.message,
          backgroundColor: message.includes('✅') ? '#4caf50' : 
                          message.includes('❌') ? '#f44336' : '#3498db'
        }}>
          {message}
        </div>
      )}

      <div style={styles.mainLayout}>
        {/* تب‌های عمودی از بغل */}
        <aside style={styles.sidebar}>
          <nav style={styles.verticalTabs}>
            <button
              style={{...styles.verticalTab, ...(activeTab === 'dashboard' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('dashboard')}
            >
              <span style={styles.tabIcon}>📊</span>
              <span style={styles.tabText}>داشبورد</span>
              </button>
            <button
              style={{...styles.verticalTab, ...(activeTab === 'monitoring' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('monitoring')}
            >
              <span style={styles.tabIcon}>📊</span>
              <span style={styles.tabText}>پایش هوشمند</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'chat' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('chat')}
            >
              <span style={styles.tabIcon}>💬</span>
              <span style={styles.tabText}>چت روم</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'frequent-parts' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('frequent-parts')}
            >
              <span style={styles.tabIcon}>🔩</span>
              <span style={styles.tabText}>قطعات پرمصرف</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'organization' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('organization')}
            >
              <span style={styles.tabIcon}>🏢</span>
              <span style={styles.tabText}>ساختار سازمانی</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'users' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('users')}
            >
              <span style={styles.tabIcon}>👥</span>
              <span style={styles.tabText}>مدیریت کاربران</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'equipments' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('equipments')}
            >
              <span style={styles.tabIcon}>🏭</span>
              <span style={styles.tabText}>مدیریت تجهیزات</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'specialties' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('specialties')}
            >
              <span style={styles.tabIcon}>🎯</span>
              <span style={styles.tabText}>مدیریت گرایش‌ها</span>
            </button>
            
            <button
              style={{...styles.verticalTab, ...(activeTab === 'analytics' && styles.activeVerticalTab)}}
              onClick={() => setActiveTab('analytics')}
            >
              <span style={styles.tabIcon}>📈</span>
              <span style={styles.tabText}>آنالیز گزارشات</span>
            </button>
          </nav>
        </aside>

        {/* محتوای تب‌ها */}
        <main style={styles.content}>
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'monitoring' && renderMonitoring()}
          {activeTab === 'chat' && renderChatRoom()}
          {activeTab === 'frequent-parts' && renderFrequentParts()}
          {activeTab === 'organization' && renderOrganization()}
          {activeTab === 'users' && renderUsers()}
          {activeTab === 'equipments' && renderEquipments()}
          {activeTab === 'specialties' && renderSpecialties()}
          {activeTab === 'analytics' && renderAnalytics()}
        </main>
      </div>

      {/* Modal کاربر جدید */}
      {showUserModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>👤 ایجاد کاربر جدید</h3>
              <button 
                onClick={() => setShowUserModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateUser}>
              <div style={styles.modalBody}>
                <div style={styles.formGrid}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>نام کامل *</label>
                    <input
                      type="text"
                      required
                      value={newUser.full_name}
                      onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                      style={styles.input}
                      placeholder="نام و نام خانوادگی"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>نام کاربری *</label>
                    <input
                      type="text"
                      required
                      value={newUser.username}
                      onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                      style={styles.input}
                      placeholder="حداقل 3 کاراکتر"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>ایمیل *</label>
                    <input
                      type="email"
                      required
                      value={newUser.email}
                      onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                      style={styles.input}
                      placeholder="example@icmms.ir"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>رمز عبور *</label>
                    <input
                      type="password"
                      required
                      value={newUser.password}
                      onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                      style={styles.input}
                      placeholder="حداقل 6 کاراکتر"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>نقش *</label>
                    <select
                      required
                      value={newUser.role}
                      onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                      style={styles.select}
                    >
                      <option value="technician">تکنسین</option>
                      <option value="supervisor">سرپرست</option>
                      <option value="admin">مدیر</option>
                    </select>
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>گرایش</label>
                    <select
                      value={newUser.specialty_id}
                      onChange={(e) => setNewUser({...newUser, specialty_id: e.target.value})}
                      style={styles.select}
                    >
                      <option value="">انتخاب گرایش (اختیاری)</option>
                      {specialties.map(spec => (
                        <option key={spec.id} value={spec.id}>{spec.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>واحد</label>
                    <select
                      value={newUser.unit_id}
                      onChange={(e) => setNewUser({...newUser, unit_id: e.target.value})}
                      style={styles.select}
                    >
                      <option value="">انتخاب واحد (اختیاری)</option>
                      {units.map(unit => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>شماره تماس</label>
                    <input
                      type="tel"
                      value={newUser.phone}
                      onChange={(e) => setNewUser({...newUser, phone: e.target.value})}
                      style={styles.input}
                      placeholder="0912XXXXXXX"
                    />
                  </div>
                </div>

                {/* بخش ساختار سازمانی */}
                <div style={styles.formSection}>
                  <h4 style={styles.sectionTitle}>🏢 ساختار سازمانی</h4>
                  
                  <div style={styles.formGrid}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>سطح سازمانی</label>
                      <select
                        value={newUser.hierarchy_level || ''}
                        onChange={(e) => setNewUser({...newUser, hierarchy_level: e.target.value})}
                        style={styles.select}
                      >
                        <option value="">انتخاب سطح سازمانی</option>
                        {hierarchyLevels.map(level => (
                          <option key={level.level_code || level.id} value={level.level_code || level.id}>
                            {level.level_name || level.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div style={styles.formGroup}>
                      <label style={styles.label}>دپارتمان</label>
                      <select
                        value={newUser.department_id || ''}
                        onChange={(e) => setNewUser({...newUser, department_id: e.target.value})}
                        style={styles.select}
                      >
                        <option value="">انتخاب دپارتمان</option>
                        {departments.map(dept => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div style={styles.formGroup}>
                      <label style={styles.label}>سمت</label>
                      <select
                        value={newUser.position || ''}
                        onChange={(e) => setNewUser({...newUser, position: e.target.value})}
                        style={styles.select}
                      >
                        <option value="">انتخاب سمت</option>
                        {positions
                          .filter(pos => !newUser.department_id || pos.department_id == newUser.department_id)
                          .map(position => (
                            <option key={position.id} value={position.name}>
                              {position.name}
                            </option>
                          ))
                        }
                      </select>
                    </div>
                    
                    <div style={styles.formGroup}>
                      <label style={styles.label}>گزارش به (مدیر مستقیم)</label>
                      <select
                        value={newUser.reports_to || ''}
                        onChange={(e) => setNewUser({...newUser, reports_to: e.target.value})}
                        style={styles.select}
                      >
                        <option value="">بدون مدیر مستقیم</option>
                        {users
                          .filter(u => u.role === 'supervisor' || u.role === 'admin')
                          .map(manager => (
                            <option key={manager.id} value={manager.id}>
                              {manager.full_name} ({getRoleText(manager.role)})
                            </option>
                          ))
                        }
                      </select>
                    </div>
                  </div>
                </div>

                <div style={styles.formNote}>
                  <strong>توجه:</strong> کاربر جدید به صورت خودکار در سیستم ثبت خواهد شد. 
                  رمز عبور باید حداقل 6 کاراکتر باشد.
                  <br/>
                  <em>فیلدهای گرایش، واحد و ساختار سازمانی اختیاری هستند.</em>
                </div>
              </div>
              
              <div style={styles.modalFooter}>
                <button 
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  style={styles.cancelButton}
                >
                  انصراف
                </button>
                <button 
                  type="submit"
                  style={styles.submitButton}
                  disabled={!newUser.username || !newUser.full_name || !newUser.email || !newUser.password}
                >
                  ایجاد کاربر
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal جزئیات کاربر */}
      {showUserDetailsModal && selectedUser && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>👤 جزئیات کاربر</h3>
              <button 
                onClick={() => setShowUserDetailsModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div style={styles.modalBody}>
              <div style={styles.userDetails}>
                <div style={styles.userInfoRow}>
                  <strong>نام کامل:</strong> {selectedUser.user?.full_name}
                </div>
                <div style={styles.userInfoRow}>
                  <strong>نام کاربری:</strong> {selectedUser.user?.username}
                </div>
                <div style={styles.userInfoRow}>
                  <strong>ایمیل:</strong> {selectedUser.user?.email}
                </div>
                <div style={styles.userInfoRow}>
                  <strong>نقش:</strong> {getRoleText(selectedUser.user?.role)}
                </div>
                <div style={styles.userInfoRow}>
                  <strong>گرایش:</strong> {selectedUser.user?.specialty_name || 'بدون گرایش'}
                </div>
                <div style={styles.userInfoRow}>
                  <strong>واحد:</strong> {selectedUser.user?.unit_name || 'بدون واحد'}
                </div>
                <div style={styles.userInfoRow}>
                  <strong>وضعیت:</strong> 
                  <span style={{
                    ...styles.statusBadge,
                    backgroundColor: selectedUser.user?.is_active ? '#4caf50' : '#f44336',
                    marginRight: '10px'
                  }}>
                    {selectedUser.user?.is_active ? 'فعال' : 'غیرفعال'}
                  </span>
                </div>
                <div style={styles.userInfoRow}>
                  <strong>تاریخ ایجاد:</strong> {selectedUser.user?.created_at ? 
                    new Date(selectedUser.user.created_at).toLocaleDateString('fa-IR') : 'نامشخص'}
                </div>
              </div>
              
              {selectedUser.statistics && (
                <div style={styles.userStats}>
                  <h4>📊 آمار کاربر</h4>
                  <div style={styles.statsGridSmall}>
                    <div style={styles.statCardSmall}>
                      <div style={styles.statNumberSmall}>{selectedUser.statistics.total_reports || 0}</div>
                      <div style={styles.statLabelSmall}>کل گزارشات</div>
                    </div>
                    <div style={styles.statCardSmall}>
                      <div style={styles.statNumberSmall}>{selectedUser.statistics.reports_by_status?.completed || 0}</div>
                      <div style={styles.statLabelSmall}>تکمیل شده</div>
                    </div>
                    <div style={styles.statCardSmall}>
                      <div style={styles.statNumberSmall}>{selectedUser.statistics.avg_hours?.toFixed(1) || 0}</div>
                      <div style={styles.statLabelSmall}>میانگین ساعت</div>
                    </div>
                  </div>
                </div>
              )}
              
              {selectedUser.recent_reports && selectedUser.recent_reports.length > 0 && (
                <div style={styles.userRecentReports}>
                  <h4>📝 آخرین گزارش‌ها</h4>
                  {selectedUser.recent_reports.map(report => (
                    <div key={report.id} style={styles.recentReportItemSmall}>
                      <strong>{report.title}</strong>
                      <span>{report.date || new Date(report.created_at).toLocaleDateString('fa-IR')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div style={styles.modalFooter}>
              <button 
                onClick={() => setShowUserDetailsModal(false)}
                style={styles.cancelButton}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal جزئیات تجهیز */}
      {showEquipmentDetailsModal && selectedEquipment && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>🏭 جزئیات تجهیز</h3>
              <button 
                onClick={() => setShowEquipmentDetailsModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div style={styles.modalBody}>
              <div style={styles.equipmentDetailsFull}>
                <div style={styles.equipmentInfoRow}>
                  <strong>نام:</strong> {selectedEquipment.equipment?.name}
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>کد:</strong> {selectedEquipment.equipment?.code}
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>مدل:</strong> {selectedEquipment.equipment?.model || '—'}
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>سازنده:</strong> {selectedEquipment.equipment?.manufacturer || '—'}
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>محل:</strong> {selectedEquipment.equipment?.location || '—'}
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>وضعیت:</strong>
                  <span style={{
                    ...styles.statusBadge,
                    backgroundColor: getStatusColor(selectedEquipment.equipment?.status),
                    marginRight: '10px'
                  }}>
                    {getStatusText(selectedEquipment.equipment?.status)}
                  </span>
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>سلامت:</strong> {selectedEquipment.equipment?.health_score || 100}%
                </div>
                <div style={styles.equipmentInfoRow}>
                  <strong>واحد:</strong> {selectedEquipment.equipment?.unit_name || '—'}
                </div>
              </div>
              
              {selectedEquipment.statistics && (
                <div style={styles.equipmentStats}>
                  <h4>📊 آمار تجهیز</h4>
                  <div style={styles.statsGridSmall}>
                    <div style={styles.statCardSmall}>
                      <div style={styles.statNumberSmall}>{selectedEquipment.statistics.total_reports || 0}</div>
                      <div style={styles.statLabelSmall}>کل گزارشات</div>
                    </div>
                    <div style={styles.statCardSmall}>
                      <div style={styles.statNumberSmall}>
                        {selectedEquipment.statistics.avg_hours ? selectedEquipment.statistics.avg_hours.toFixed(1) : 0}
                      </div>
                      <div style={styles.statLabelSmall}>میانگین ساعت</div>
                    </div>
                    <div style={styles.statCardSmall}>
                      <div style={styles.statNumberSmall}>
                        {selectedEquipment.statistics.last_maintenance || '—'}
                      </div>
                      <div style={styles.statLabelSmall}>آخرین تعمیر</div>
                    </div>
                  </div>
                </div>
              )}
              
              {selectedEquipment.recent_reports && selectedEquipment.recent_reports.length > 0 && (
                <div style={styles.equipmentHistory}>
                  <h4>📜 تاریخچه گزارش‌ها</h4>
                  {selectedEquipment.recent_reports.map((report, index) => (
                    <div key={index} style={styles.historyItem}>
                      <div style={styles.historyHeader}>
                        <strong>{report.title}</strong>
                        <span>{report.date || '—'}</span>
                      </div>
                      <p style={styles.historyDescription}>{report.description}</p>
                      <div style={styles.historyFooter}>
                        <span>توسط: {report.user_name || '—'}</span>
                        <span>زمان: {report.hours_spent} ساعت</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div style={styles.modalFooter}>
              <button 
                onClick={() => setShowEquipmentDetailsModal(false)}
                style={styles.cancelButton}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal کاربران گرایش */}
      {showSpecialtyUsersModal && selectedSpecialty && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>👥 کاربران گرایش {selectedSpecialty.name}</h3>
              <button 
                onClick={() => setShowSpecialtyUsersModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div style={styles.modalBody}>
              <div style={styles.specialtyStats}>
                <div style={styles.statCardSmall}>
                  <div style={styles.statNumberSmall}>{specialtyUsers.length}</div>
                  <div style={styles.statLabelSmall}>کل کاربران</div>
                </div>
              </div>
              
              <div style={styles.usersList}>
                {specialtyUsers.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>هیچ کاربری در این گرایش وجود ندارد</p>
                  </div>
                ) : (
                  specialtyUsers.map(user => (
                    <div key={user.id} style={styles.userListItem}>
                      <div style={styles.userListItemHeader}>
                        <strong>{user.full_name}</strong>
                        <span style={{
                          ...styles.roleBadgeSmall,
                          backgroundColor: getRoleColor(user.role)
                        }}>
                          {getRoleText(user.role)}
                        </span>
                      </div>
                      <div style={styles.userListItemDetails}>
                        <span>📧 {user.email}</span>
                        <span>📅 عضو از: {user.created_at ? new Date(user.created_at).toLocaleDateString('fa-IR') : 'نامشخص'}</span>
                      </div>
                      <div style={styles.userListItemStats}>
                        <span>📋 {user.total_reports || 0} گزارش</span>
                        <span>✅ {user.completed_reports || 0} تکمیل شده</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div style={styles.modalFooter}>
              <button 
                onClick={() => setShowSpecialtyUsersModal(false)}
                style={styles.cancelButton}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal تجهیز جدید */}
      {showEquipmentModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>🏭 ایجاد تجهیز جدید</h3>
              <button 
                onClick={() => setShowEquipmentModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateEquipment}>
              <div style={styles.modalBody}>
                <div style={styles.formGrid}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>کد تجهیز *</label>
                    <input
                      type="text"
                      required
                      value={newEquipment.code}
                      onChange={(e) => setNewEquipment({...newEquipment, code: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: PMP-001"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>نام تجهیز *</label>
                    <input
                      type="text"
                      required
                      value={newEquipment.name}
                      onChange={(e) => setNewEquipment({...newEquipment, name: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: پمپ سانتریفیوژ"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>مدل</label>
                    <input
                      type="text"
                      value={newEquipment.model}
                      onChange={(e) => setNewEquipment({...newEquipment, model: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: CPK-200"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>سازنده</label>
                    <input
                      type="text"
                      value={newEquipment.manufacturer}
                      onChange={(e) => setNewEquipment({...newEquipment, manufacturer: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: KSB"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>واحد *</label>
                    <select
                      required
                      value={newEquipment.unit_id}
                      onChange={(e) => setNewEquipment({...newEquipment, unit_id: e.target.value})}
                      style={styles.select}
                    >
                      <option value="">انتخاب واحد</option>
                      {units.map(unit => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>محل نصب</label>
                    <input
                      type="text"
                      value={newEquipment.location}
                      onChange={(e) => setNewEquipment({...newEquipment, location: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: توربین خانه - طبقه ۱"
                    />
                  </div>
                </div>

                <div style={styles.formNote}>
                  <strong>توجه:</strong> تجهیز جدید به صورت خودکار با وضعیت "در حال کار" ایجاد می‌شود.
                </div>
              </div>
              
              <div style={styles.modalFooter}>
                <button 
                  type="button"
                  onClick={() => setShowEquipmentModal(false)}
                  style={styles.cancelButton}
                >
                  انصراف
                </button>
                <button 
                  type="submit"
                  style={styles.submitButton}
                  disabled={!newEquipment.code || !newEquipment.name || !newEquipment.unit_id}
                >
                  ایجاد تجهیز
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal گرایش جدید */}
      {showSpecialtyModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>🎯 ایجاد گرایش جدید</h3>
              <button 
                onClick={() => setShowSpecialtyModal(false)}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleCreateSpecialty}>
              <div style={styles.modalBody}>
                <div style={styles.formGrid}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>نام گرایش *</label>
                    <input
                      type="text"
                      required
                      value={newSpecialty.name}
                      onChange={(e) => setNewSpecialty({...newSpecialty, name: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: مکانیک"
                    />
                  </div>
                  
                  <div style={styles.formGroup}>
                    <label style={styles.label}>کد گرایش *</label>
                    <input
                      type="text"
                      required
                      value={newSpecialty.code}
                      onChange={(e) => setNewSpecialty({...newSpecialty, code: e.target.value})}
                      style={styles.input}
                      placeholder="مثال: MECH"
                    />
                  </div>
                </div>
                
                <div style={styles.formGroup}>
                  <label style={styles.label}>توضیحات</label>
                  <textarea
                    value={newSpecialty.description}
                    onChange={(e) => setNewSpecialty({...newSpecialty, description: e.target.value})}
                    style={styles.textarea}
                    placeholder="توضیح مختصر درباره گرایش..."
                    rows="3"
                  />
                </div>

                <div style={styles.formNote}>
                  <strong>توجه:</strong> کد گرایش باید یکتا باشد و با کد گرایش‌های دیگر متفاوت باشد.
                </div>
              </div>
              
              <div style={styles.modalFooter}>
                <button 
                  type="button"
                  onClick={() => setShowSpecialtyModal(false)}
                  style={styles.cancelButton}
                >
                  انصراف
                </button>
                <button 
                  type="submit"
                  style={styles.submitButton}
                  disabled={!newSpecialty.name || !newSpecialty.code}
                >
                  ایجاد گرایش
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal جدید برای مدیریت ساختار سازمانی */}
      {showHierarchyModal && selectedUserForHierarchy && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h3>🏢 مدیریت ساختار سازمانی - {selectedUserForHierarchy.full_name}</h3>
              <button 
                onClick={() => {
                  setShowHierarchyModal(false);
                  setSelectedUserForHierarchy(null);
                }}
                style={styles.closeButton}
              >
                ✕
              </button>
            </div>
            
            <div style={styles.modalBody}>
              <HierarchyManager 
                userId={selectedUserForHierarchy.id}
                onHierarchyChange={(result) => {
                  loadUsers();
                  setMessage(result.message);
                  setShowHierarchyModal(false);
                  setSelectedUserForHierarchy(null);
                  setTimeout(() => setMessage(''), 3000);
                }}
              />
            </div>
            
            <div style={styles.modalFooter}>
              <button 
                onClick={() => {
                  setShowHierarchyModal(false);
                  setSelectedUserForHierarchy(null);
                }}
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
    minHeight: '100vh',
    backgroundColor: '#f5f7fa',
    fontFamily: 'Vazir, Arial',
    direction: 'rtl'
  },
  header: {
    background: 'linear-gradient(135deg, #9b59b6, #8e44ad)',
    color: 'white',
    padding: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
  },
  headerContent: {
    maxWidth: '1400px',
    margin: '0 auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    margin: '0',
    fontSize: '24px'
  },
  subtitle: {
    margin: '5px 0 0 0',
    opacity: '0.9',
    fontSize: '14px'
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  },
  logoutButton: {
    padding: '8px 16px',
    background: 'rgba(255,255,255,0.2)',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'white',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background 0.3s',
    ':hover': {
      background: 'rgba(255,255,255,0.3)'
    }
  },
  message: {
    maxWidth: '1400px',
    margin: '20px auto',
    padding: '12px 20px',
    color: 'white',
    borderRadius: '8px',
    textAlign: 'center',
    animation: 'slideIn 0.3s'
  },
  mainLayout: {
    maxWidth: '1400px',
    margin: '20px auto',
    display: 'flex',
    gap: '20px',
    minHeight: 'calc(100vh - 160px)'
  },
  sidebar: {
    width: '250px',
    flexShrink: 0
  },
  verticalTabs: {
    display: 'flex',
    flexDirection: 'column',
    background: '#f5f5f5',
    borderRadius: '10px',
    overflow: 'hidden',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)'
  },
  verticalTab: {
    padding: '15px 20px',
    border: 'none',
    background: 'transparent',
    borderBottom: '1px solid #e0e0e0',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    transition: 'all 0.3s',
    textAlign: 'right',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '10px',
    color: '#555'
  },
  activeVerticalTab: {
    background: 'white',
    color: '#9b59b6',
    borderRight: '3px solid #9b59b6'
  },
  tabIcon: {
    fontSize: '18px'
  },
  tabText: {
    flex: 1
  },
  content: {
    flex: 1,
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
    padding: '25px',
    minHeight: '500px'
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '200px',
    fontSize: '16px',
    color: '#666'
  },
  dashboardContent: {
    animation: 'fadeIn 0.3s'
  },
  dashboardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  refreshButton: {
    padding: '8px 12px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background 0.3s',
    ':hover': {
      background: '#2980b9'
    }
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  statCard: {
    background: '#f8f9fa',
    padding: '25px',
    borderRadius: '10px',
    textAlign: 'center',
    border: '1px solid #eee',
    transition: 'transform 0.3s',
    ':hover': {
      transform: 'translateY(-5px)',
      boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
    }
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
  section: {
    marginBottom: '30px',
    paddingBottom: '20px',
    borderBottom: '1px solid #eee'
  },
  recentReports: {
    marginTop: '15px'
  },
  recentReportItem: {
    padding: '15px',
    border: '1px solid #eee',
    borderRadius: '8px',
    marginBottom: '10px',
    background: '#f9f9f9',
    transition: 'background 0.3s',
    ':hover': {
      background: '#f1f1f1'
    }
  },
  recentReportHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  recentReportTitle: {
    fontWeight: 'bold',
    fontSize: '14px',
    flex: 1
  },
  recentReportStatus: {
    padding: '4px 10px',
    borderRadius: '20px',
    fontSize: '12px',
    color: 'white',
    fontWeight: 'bold',
    minWidth: '100px',
    textAlign: 'center'
  },
  recentReportDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#666'
  },
  statusGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
    marginTop: '15px'
  },
  statusCard: {
    background: '#f9f9f9',
    padding: '15px',
    borderRadius: '8px',
    textAlign: 'center',
    border: '1px solid #eee'
  },
  statusIndicator: {
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    margin: '0 auto 10px'
  },
  statusCount: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  statusName: {
    fontSize: '12px',
    color: '#666',
    marginTop: '5px'
  },
  tabContent: {
    animation: 'fadeIn 0.3s'
  },
  tabHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  tabActions: {
    display: 'flex',
    gap: '10px'
  },
  addButton: {
    padding: '10px 20px',
    background: '#2ecc71',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    transition: 'background 0.3s',
    ':hover': {
      background: '#27ae60'
    }
  },
  filterSection: {
    background: '#f8f9fa',
    padding: '20px',
    borderRadius: '10px',
    marginBottom: '20px'
  },
  filterGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    alignItems: 'end'
  },
  filterGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  filterLabel: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  filterSelect: {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    background: 'white'
  },
  filterButton: {
    padding: '10px 15px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background 0.3s',
    ':hover': {
      background: '#2980b9'
    }
  },
  clearFilterButton: {
    padding: '10px 15px',
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background 0.3s',
    ':hover': {
      background: '#c0392b'
    }
  },
  tableContainer: {
    overflowX: 'auto',
    borderRadius: '8px',
    border: '1px solid #eee'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    backgroundColor: 'white'
  },
  tableHeader: {
    background: '#f8f9fa',
    padding: '12px',
    textAlign: 'right',
    borderBottom: '2px solid #eee',
    color: '#2c3e50',
    fontWeight: 'bold',
    whiteSpace: 'nowrap'
  },
  tableCell: {
    padding: '12px',
    borderBottom: '1px solid #eee',
    verticalAlign: 'middle',
    whiteSpace: 'nowrap'
  },
  noData: {
    textAlign: 'center',
    padding: '40px',
    color: '#7f8c8d',
    fontStyle: 'italic'
  },
  actionButtons: {
    display: 'flex',
    gap: '8px'
  },
  viewButton: {
    padding: '6px 12px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  hierarchyButton: {
    padding: '6px 12px',
    background: '#9b59b6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  deleteButton: {
    padding: '6px 12px',
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  roleBadge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    color: 'white',
    fontWeight: 'bold',
    display: 'inline-block'
  },
  statusBadge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    color: 'white',
    fontWeight: 'bold',
    display: 'inline-block',
    minWidth: '80px',
    textAlign: 'center'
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
    background: '#f9f9f9'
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
    flex: 1
  },
  equipmentDetails: {
    marginBottom: '15px'
  },
  equipmentActions: {
    display: 'flex',
    gap: '10px'
  },
  specialtiesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '20px'
  },
  specialtyCard: {
    border: '1px solid #eee',
    borderRadius: '10px',
    padding: '20px',
    background: '#f9f9f9'
  },
  specialtyHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '15px'
  },
  specialtyName: {
    margin: '0',
    fontSize: '18px'
  },
  specialtyCode: {
    padding: '4px 8px',
    background: '#3498db',
    color: 'white',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
    marginTop: '5px'
  },
  userCountBadge: {
    padding: '6px 12px',
    background: '#9b59b6',
    color: 'white',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold'
  },
  specialtyDescription: {
    color: '#666',
    fontSize: '14px',
    marginBottom: '15px'
  },
  specialtyActions: {
    display: 'flex',
    gap: '10px'
  },
  viewUsersButton: {
    padding: '8px 16px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  monitoringDashboard: {
    animation: 'fadeIn 0.3s'
  },
  analyticsContent: {
    animation: 'fadeIn 0.3s'
  },
  analyticsStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  analyticsStat: {
    background: '#f8f9fa',
    padding: '25px',
    borderRadius: '10px',
    textAlign: 'center',
    border: '1px solid #eee'
  },
  analyticsStatNumber: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#9b59b6',
    marginBottom: '5px'
  },
  analyticsStatLabel: {
    color: '#7f8c8d',
    fontSize: '14px'
  },
  chartSection: {
    marginBottom: '30px',
    padding: '20px',
    background: '#f9f9f9',
    borderRadius: '8px'
  },
  chart: {
    marginTop: '15px'
  },
  chartItem: {
    marginBottom: '10px'
  },
  chartLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '5px',
    fontSize: '14px'
  },
  chartBarContainer: {
    height: '10px',
    background: '#ecf0f1',
    borderRadius: '5px',
    overflow: 'hidden'
  },
  chartBar: {
    height: '100%',
    borderRadius: '5px',
    transition: 'width 0.3s'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px'
  },
  modal: {
    background: 'white',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '800px',
    maxHeight: '90vh',
    overflow: 'auto',
    boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #eee'
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#666'
  },
  modalBody: {
    padding: '20px'
  },
  formSection: {
    margin: '20px 0',
    padding: '15px',
    background: '#f8f9fa',
    borderRadius: '8px'
  },
  sectionTitle: {
    margin: '0 0 15px 0',
    color: '#2c3e50'
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '20px'
  },
  formGroup: {
    marginBottom: '15px'
  },
  label: {
    display: 'block',
    marginBottom: '5px',
    fontWeight: 'bold',
    color: '#2c3e50',
    fontSize: '14px'
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    boxSizing: 'border-box'
  },
  select: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    background: 'white',
    boxSizing: 'border-box'
  },
  textarea: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    resize: 'vertical'
  },
  modalFooter: {
    padding: '20px',
    borderTop: '1px solid #eee',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    background: '#f8f9fa'
  },
  cancelButton: {
    padding: '10px 20px',
    background: '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  submitButton: {
    padding: '10px 20px',
    background: '#2ecc71',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  userDetails: {
    marginBottom: '20px'
  },
  userInfoRow: {
    padding: '10px 0',
    borderBottom: '1px solid #eee',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  userStats: {
    marginBottom: '20px'
  },
  statsGridSmall: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
    marginTop: '10px'
  },
  statCardSmall: {
    background: '#f8f9fa',
    padding: '15px',
    borderRadius: '8px',
    textAlign: 'center',
    border: '1px solid #eee'
  },
  statNumberSmall: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: '5px'
  },
  statLabelSmall: {
    color: '#7f8c8d',
    fontSize: '12px'
  },
  userRecentReports: {
    marginBottom: '20px'
  },
  recentReportItemSmall: {
    padding: '10px',
    border: '1px solid #eee',
    borderRadius: '6px',
    marginBottom: '10px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  equipmentDetailsFull: {
    marginBottom: '20px'
  },
  equipmentInfoRow: {
    padding: '10px 0',
    borderBottom: '1px solid #eee',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  equipmentStats: {
    marginBottom: '20px'
  },
  equipmentHistory: {
    marginBottom: '20px'
  },
  historyItem: {
    padding: '15px',
    border: '1px solid #eee',
    borderRadius: '8px',
    marginBottom: '10px',
    background: '#f9f9f9'
  },
  historyHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  historyDescription: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '10px'
  },
  historyFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#888'
  },
  specialtyStats: {
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'center'
  },
  usersList: {
    maxHeight: '400px',
    overflowY: 'auto'
  },
  userListItem: {
    padding: '15px',
    border: '1px solid #eee',
    borderRadius: '8px',
    marginBottom: '10px',
    background: '#f9f9f9'
  },
  userListItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  roleBadgeSmall: {
    padding: '4px 10px',
    borderRadius: '20px',
    fontSize: '11px',
    color: 'white',
    fontWeight: 'bold'
  },
  userListItemDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#666',
    marginBottom: '10px'
  },
  userListItemStats: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: '#888'
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px',
    color: '#7f8c8d'
  },
  emptyIcon: {
    fontSize: '48px',
    marginBottom: '15px',
    opacity: '0.5'
  }
};

export default AdminPage;