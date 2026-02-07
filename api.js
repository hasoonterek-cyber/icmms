// src/services/api.js
// api.js - نسخه کامل با سیستم پایش چندحسی و اصلاحات جدید
const API_BASE = 'http://localhost:8000';

// ============ توابع کمکی اصلی ============

const getToken = () => {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user.access_token || user.token || 'dummy-token';
    }
  } catch (e) {
    console.error('Error getting token:', e);
  }
  return 'dummy-token';
};

const handleResponse = async (response) => {
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return null;
  }
  
  const data = await response.json();
  
  if (!response.ok) {
    const errorMessage = data.detail || data.message || data.error || `خطا: ${response.status}`;
    throw new Error(errorMessage);
  }
  
  return data;
};

const makeRequest = async (url, options = {}) => {
  const token = getToken();
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  };
  
  const finalOptions = { ...defaultOptions, ...options };
  
  if (finalOptions.body && typeof finalOptions.body !== 'string') {
    finalOptions.body = JSON.stringify(finalOptions.body);
  }
  
  console.log(`🌐 API Request: ${finalOptions.method || 'GET'} ${url}`);
  
  try {
    const response = await fetch(url, finalOptions);
    return await handleResponse(response);
  } catch (error) {
    console.error(`❌ API Error (${url}):`, error);
    
    if (error.message.includes('401') || error.message.includes('unauthorized')) {
      console.warn('⚠️ احراز هویت نامعتبر، در حال خروج...');
      removeUserFromStorage();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    
    throw error;
  }
};

// ============ توابع کمکی برای مدیریت حالت ============

export const saveUserToStorage = (user) => {
  try {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', user.token || 'dummy-token');
    console.log('✅ کاربر در localStorage ذخیره شد:', user.username);
    return true;
  } catch (error) {
    console.error('Error saving user to storage:', error);
    return false;
  }
};

export const removeUserFromStorage = () => {
  try {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    console.log('✅ کاربر از localStorage حذف شد');
    return true;
  } catch (error) {
    console.error('Error removing user from storage:', error);
    return false;
  }
};

export const getUserFromStorage = () => {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      console.log('👤 کاربر از localStorage دریافت شد:', user.username);
      return user;
    }
    return null;
  } catch (error) {
    console.error('Error getting user from storage:', error);
    return null;
  }
};

export const isLoggedIn = () => {
  return !!getUserFromStorage();
};

// ============ احراز هویت ============

export const login = async (username, password) => {
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.detail || data.message || 'خطا در ورود');
    }
    
    if (data.user && data.access_token) {
      data.user.token = data.access_token;
      saveUserToStorage(data.user);
    }
    
    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

export const getUserInfo = async (userId) => {
  return makeRequest(`${API_BASE}/auth/me/${userId}`);
};

// ============ سیستم پایش چندحسی ============

// ---------------------- دستگاه‌های پایش ----------------------
export const getMonitoringSensors = async (equipmentId = null, sensorType = null, status = null) => {
  let url = `${API_BASE}/api/monitoring/sensors`;
  const params = new URLSearchParams();
  
  if (equipmentId) params.append('equipment_id', equipmentId);
  if (sensorType) params.append('sensor_type', sensorType);
  if (status) params.append('status', status);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return makeRequest(url);
};

export const createMonitoringSensor = async (sensorData) => {
  if (!sensorData.sensor_id || !sensorData.equipment_id || !sensorData.sensor_type) {
    throw new Error('لطفا شناسه سنسور، تجهیز و نوع سنسور را وارد کنید');
  }
  
  const completeSensorData = {
    sensor_id: sensorData.sensor_id,
    equipment_id: sensorData.equipment_id,
    sensor_type: sensorData.sensor_type,
    manufacturer: sensorData.manufacturer || '',
    model: sensorData.model || '',
    installation_date: sensorData.installation_date || new Date().toISOString().split('T')[0],
    calibration_date: sensorData.calibration_date || null,
    status: sensorData.status || 'active',
    unit_id: sensorData.unit_id || null,
    location: sensorData.location || '',
    ip_address: sensorData.ip_address || '',
    mac_address: sensorData.mac_address || ''
  };
  
  return makeRequest(`${API_BASE}/api/monitoring/sensors`, {
    method: 'POST',
    body: completeSensorData,
  });
};

// ---------------------- داده‌های سنسور ----------------------
export const receiveSensorData = async (data) => {
  if (!data.sensor_id || data.value === undefined) {
    throw new Error('شناسه سنسور و مقدار الزامی هستند');
  }
  
  return makeRequest(`${API_BASE}/api/monitoring/sensor-data`, {
    method: 'POST',
    body: data,
  });
};

export const getSensorData = async (sensorId, startTime = null, endTime = null, limit = 1000) => {
  let url = `${API_BASE}/api/monitoring/sensor-data/${sensorId}`;
  const params = new URLSearchParams();
  
  if (startTime) params.append('start_time', startTime);
  if (endTime) params.append('end_time', endTime);
  params.append('limit', limit);
  
  url += `?${params.toString()}`;
  
  return makeRequest(url);
};

// ---------------------- فیلترهای فعال توان ----------------------
export const getActivePowerFilters = async (equipmentId = null, status = null) => {
  let url = `${API_BASE}/api/monitoring/apf`;
  const params = new URLSearchParams();
  
  if (equipmentId) params.append('equipment_id', equipmentId);
  if (status) params.append('status', status);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return makeRequest(url);
};

export const createActivePowerFilter = async (apfData) => {
  if (!apfData.apf_id || !apfData.equipment_id || !apfData.unit_id) {
    throw new Error('لطفا شناسه APF، تجهیز و واحد را وارد کنید');
  }
  
  const completeApfData = {
    apf_id: apfData.apf_id,
    equipment_id: apfData.equipment_id,
    unit_id: apfData.unit_id,
    manufacturer: apfData.manufacturer || '',
    model: apfData.model || '',
    rated_power_kw: apfData.rated_power_kw || 0,
    installation_date: apfData.installation_date || new Date().toISOString().split('T')[0],
    status: apfData.status || 'active',
    mode: apfData.mode || 'auto',
    settings: apfData.settings || {},
    last_maintenance: apfData.last_maintenance || null,
    next_maintenance: apfData.next_maintenance || null
  };
  
  return makeRequest(`${API_BASE}/api/monitoring/apf`, {
    method: 'POST',
    body: completeApfData,
  });
};

export const controlActivePowerFilter = async (controlData) => {
  if (!controlData.apf_id || !controlData.command) {
    throw new Error('شناسه APF و دستور کنترل الزامی هستند');
  }
  
  return makeRequest(`${API_BASE}/api/monitoring/apf/control`, {
    method: 'POST',
    body: controlData,
  });
};

// ---------------------- کیفیت توان ----------------------
export const getPowerQualityData = async (equipmentId, startTime = null, endTime = null, limit = 100) => {
  let url = `${API_BASE}/api/monitoring/power-quality/${equipmentId}`;
  const params = new URLSearchParams();
  
  if (startTime) params.append('start_time', startTime);
  if (endTime) params.append('end_time', endTime);
  params.append('limit', limit);
  
  url += `?${params.toString()}`;
  
  return makeRequest(url);
};

// ---------------------- تحلیل ML ----------------------
export const getMLAnalysis = async (equipmentId, limit = 10) => {
  return makeRequest(`${API_BASE}/api/monitoring/ml-analysis/${equipmentId}?limit=${limit}`);
};

export const triggerMLAnalysis = async (analysisData) => {
  if (!analysisData.equipment_id) {
    throw new Error('شناسه تجهیز الزامی است');
  }
  
  return makeRequest(`${API_BASE}/api/monitoring/ml-analysis/trigger`, {
    method: 'POST',
    body: analysisData,
  });
};

// ---------------------- هشدارهای پایش ----------------------
export const getMonitoringAlerts = async (equipmentId = null, severity = null, acknowledged = null, limit = 50) => {
  let url = `${API_BASE}/api/monitoring/alerts`;
  const params = new URLSearchParams();
  
  if (equipmentId) params.append('equipment_id', equipmentId);
  if (severity) params.append('severity', severity);
  if (acknowledged !== undefined && acknowledged !== null) {
    params.append('acknowledged', acknowledged.toString());
  }
  params.append('limit', limit);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return makeRequest(url);
};

export const createMonitoringAlert = async (alertData) => {
  if (!alertData.equipment_id || !alertData.alert_type || !alertData.message) {
    throw new Error('تجهیز، نوع هشدار و پیام الزامی هستند');
  }
  
  return makeRequest(`${API_BASE}/api/monitoring/alerts`, {
    method: 'POST',
    body: alertData,
  });
};

export const acknowledgeAlert = async (alertId, userId) => {
  if (!alertId || !userId) {
    throw new Error('شناسه هشدار و کاربر الزامی هستند');
  }
  
  return makeRequest(`${API_BASE}/api/monitoring/alerts/${alertId}/acknowledge`, {
    method: 'POST',
    body: { user_id: userId },
  });
};

// ---------------------- داشبورد پایش ----------------------
export const getMonitoringDashboard = async (equipmentId) => {
  if (!equipmentId) {
    throw new Error('شناسه تجهیز الزامی است');
  }
  
  return makeRequest(`${API_BASE}/api/monitoring/dashboard/${equipmentId}`);
};

// ---------------------- امنیت سایبری ----------------------
export const detectCyberAttack = async (detectionData) => {
  if (!detectionData.equipment_id) {
    throw new Error('شناسه تجهیز الزامی است');
  }
  
  return makeRequest(`${API_BASE}/api/cyber-security/detect`, {
    method: 'POST',
    body: detectionData,
  });
};

export const getCyberAttacks = async (equipmentId = null, startDate = null, limit = 50) => {
  let url = `${API_BASE}/api/cyber-security/attacks`;
  const params = new URLSearchParams();
  
  if (equipmentId) params.append('equipment_id', equipmentId);
  if (startDate) params.append('start_date', startDate);
  params.append('limit', limit);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return makeRequest(url);
};

// ---------------------- WebSocket ----------------------
export const setupMonitoringWebSocket = (equipmentId, onMessage, onError) => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  const wsUrl = `${protocol}//${host}/ws/monitoring/${equipmentId}`;
  
  const ws = new WebSocket(wsUrl);
  
  ws.onopen = () => {
    console.log(`✅ WebSocket پایش برای تجهیز ${equipmentId} متصل شد`);
  };
  
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (onMessage) onMessage(data);
    } catch (error) {
      console.error('خطا در پردازش پیام WebSocket:', error);
    }
  };
  
  ws.onerror = (error) => {
    console.error(`❌ خطای WebSocket برای تجهیز ${equipmentId}:`, error);
    if (onError) onError(error);
  };
  
  ws.onclose = () => {
    console.log(`🔌 WebSocket پایش برای تجهیز ${equipmentId} قطع شد`);
  };
  
  return ws;
};

// ============ ادمین ============

export const getAdminDashboard = async () => {
  return makeRequest(`${API_BASE}/api/admin/dashboard`);
};

export const getRecentReports = async (limit = 10) => {
  return makeRequest(`${API_BASE}/api/admin/reports/recent?limit=${limit}`);
};

export const getReportsAnalytics = async (startDate, endDate) => {
  let url = `${API_BASE}/api/admin/reports/analytics`;
  const params = new URLSearchParams();
  
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return makeRequest(url);
};

export const filterUsers = async (filters) => {
  const params = new URLSearchParams();
  
  if (filters.role) params.append('role', filters.role);
  if (filters.specialty_id) params.append('specialty_id', filters.specialty_id);
  if (filters.is_active !== undefined && filters.is_active !== '') {
    params.append('is_active', filters.is_active.toString());
  }
  
  return makeRequest(`${API_BASE}/api/admin/users/filter?${params.toString()}`);
};

export const getSpecialtyUsers = async (specialtyId) => {
  return makeRequest(`${API_BASE}/api/admin/specialties/${specialtyId}/users`);
};

export const updateUser = async (userId, userData) => {
  return makeRequest(`${API_BASE}/api/admin/users/${userId}`, {
    method: 'PUT',
    body: userData,
  });
};

export const deleteUser = async (userId) => {
  return makeRequest(`${API_BASE}/api/admin/users/${userId}`, {
    method: 'DELETE',
  });
};

export const deleteEquipment = async (equipmentId) => {
  return makeRequest(`${API_BASE}/api/admin/equipments/${equipmentId}`, {
    method: 'DELETE',
  });
};

export const getUserDetails = async (userId) => {
  return makeRequest(`${API_BASE}/api/users/${userId}/details`);
};

export const getEquipmentDetails = async (equipmentId) => {
  return makeRequest(`${API_BASE}/api/admin/equipments/${equipmentId}/details`);
};

export const getEquipmentDetailsV2 = async (equipmentId) => {
  return makeRequest(`${API_BASE}/api/equipments/${equipmentId}/details-v2`);
};

// ============ آمار واقعی ============

export const getRealStats = async () => {
  return makeRequest(`${API_BASE}/api/real-stats`);
};

// ============ مدیریت کاربران ============

export const getAllUsers = async () => {
  return makeRequest(`${API_BASE}/api/users`);
};

export const createUser = async (userData) => {
  if (!userData.username || !userData.full_name || !userData.email) {
    throw new Error('لطفا تمام فیلدهای الزامی را پر کنید');
  }
  
  const completeUserData = {
    username: userData.username,
    password: userData.password || "123456",
    full_name: userData.full_name,
    email: userData.email,
    role: userData.role || "technician",
    specialty_id: userData.specialty_id || null,
    unit_id: userData.unit_id || null,
    phone: userData.phone || "",
    is_active: true
  };
  
  console.log("📤 در حال ایجاد کاربر با داده‌های:", completeUserData);
  
  return makeRequest(`${API_BASE}/api/users`, {
    method: 'POST',
    body: completeUserData,
  });
};

export const getUser = async (userId) => {
  return makeRequest(`${API_BASE}/api/users/${userId}`);
};

// ============ مدیریت تجهیزات ============

export const getAllEquipments = async () => {
  return makeRequest(`${API_BASE}/api/equipments`);
};

export const createEquipment = async (equipmentData) => {
  if (!equipmentData.code || !equipmentData.name || !equipmentData.unit_id) {
    throw new Error('لطفا کد، نام و واحد تجهیز را وارد کنید');
  }
  
  const completeEquipmentData = {
    code: equipmentData.code,
    name: equipmentData.name,
    unit_id: equipmentData.unit_id,
    location: equipmentData.location || "نامشخص",
    specifications: equipmentData.specifications || {},
    status: "operational",
    health_score: 100
  };
  
  return makeRequest(`${API_BASE}/api/equipments`, {
    method: 'POST',
    body: completeEquipmentData,
  });
};

export const updateEquipment = async (equipmentId, equipmentData) => {
  return makeRequest(`${API_BASE}/api/equipments/${equipmentId}`, {
    method: 'PUT',
    body: equipmentData,
  });
};

export const updateEquipmentStatus = async (equipmentId, data) => {
  return updateEquipment(equipmentId, data);
};

export const getEquipmentsWithFilter = async (unitId, status) => {
  let url = `${API_BASE}/api/equipments`;
  const params = new URLSearchParams();
  
  if (unitId) params.append('unit_id', unitId);
  if (status) params.append('status', status);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return makeRequest(url);
};

// ============ مدیریت گرایش‌ها ============

export const getAllSpecialties = async () => {
  return makeRequest(`${API_BASE}/api/specialties`);
};

export const createSpecialty = async (specialtyData) => {
  if (!specialtyData.name || !specialtyData.code) {
    throw new Error('لطفا نام و کد گرایش را وارد کنید');
  }
  
  const completeSpecialtyData = {
    name: specialtyData.name,
    code: specialtyData.code,
    description: specialtyData.description || ""
  };
  
  console.log("📤 در حال ایجاد گرایش با داده‌های:", completeSpecialtyData);
  
  return makeRequest(`${API_BASE}/api/specialties`, {
    method: 'POST',
    body: completeSpecialtyData,
  });
};

export const deleteSpecialty = async (specialtyId) => {
  return makeRequest(`${API_BASE}/api/specialties/${specialtyId}`, {
    method: 'DELETE',
  });
};

// ============ مدیریت واحدها ============

export const getAllUnits = async () => {
  return makeRequest(`${API_BASE}/api/units`);
};

export const createUnit = async (unitData) => {
  if (!unitData.name || !unitData.code) {
    throw new Error('لطفا نام و کد واحد را وارد کنید');
  }
  
  const completeUnitData = {
    name: unitData.name,
    code: unitData.code,
    location: unitData.location || "",
    supervisor_id: unitData.supervisor_id || null
  };
  
  console.log("📤 در حال ایجاد واحد با داده‌های:", completeUnitData);
  
  return makeRequest(`${API_BASE}/api/units`, {
    method: 'POST',
    body: completeUnitData,
  });
};

// ============ سرپرست ============

export const getSupervisorDashboard = async (userId = null) => {
  try {
    if (!userId) {
      const user = getUserFromStorage();
      if (user && user.id) {
        userId = user.id;
      }
    }
    
    if (!userId) {
      throw new Error("شناسه کاربر مشخص نشده است");
    }
    
    console.log(`👨‍💼 دریافت داشبورد سرپرست برای user_id: ${userId}`);
    
    const url = `${API_BASE}/api/supervisor/dashboard?user_id=${userId}`;
    const result = await makeRequest(url);
    
    if (result.error) {
      console.error("❌ خطا از بک‌اند:", result.error);
      throw new Error(result.error);
    }
    
    return result;
  } catch (error) {
    console.error("❌ خطا در دریافت داشبورد سرپرست:", error);
    throw error;
  }
};

export const getUnitEquipments = async (unitId) => {
  return makeRequest(`${API_BASE}/api/supervisor/unit-equipments?unit_id=${unitId}`);
};

export const approveReport = async (reportId) => {
  return makeRequest(`${API_BASE}/api/supervisor/reports/${reportId}/approve`, {
    method: 'POST',
  });
};

export const rejectReport = async (reportId, reason) => {
  return makeRequest(`${API_BASE}/api/supervisor/reports/${reportId}/reject`, {
    method: 'POST',
    body: { reason },
  });
};

export const completeReport = async (reportId) => {
  return makeRequest(`${API_BASE}/api/supervisor/reports/${reportId}/complete`, {
    method: 'POST',
  });
};

export const getReportHistory = async (reportId) => {
  return makeRequest(`${API_BASE}/api/reports/${reportId}/history`);
};

// ============ درخواست تغییر گرایش ============

export const createSpecialtyChangeRequest = async (user_id, new_specialty_id, reason, requested_by) => {
  const requestData = {
    user_id: parseInt(user_id),
    new_specialty_id: parseInt(new_specialty_id),
    reason,
    requested_by: parseInt(requested_by)
  };
  
  console.log("📤 ایجاد درخواست تغییر گرایش:", requestData);
  
  return makeRequest(`${API_BASE}/api/supervisor/specialty-change-request`, {
    method: 'POST',
    body: requestData,
  });
};

export const getSpecialtyChangeRequests = async (status = null, userId = null) => {
  let url = `${API_BASE}/api/supervisor/specialty-change-requests`;
  const params = new URLSearchParams();
  
  if (status) params.append('status', status);
  if (userId) params.append('user_id', userId);
  
  const query = params.toString();
  if (query) {
    url += `?${query}`;
  }
  
  return makeRequest(url);
};

export const approveSpecialtyChangeRequest = async (requestId) => {
  return makeRequest(`${API_BASE}/api/admin/specialty-change-requests/${requestId}/approve`, {
    method: 'POST',
  });
};

export const rejectSpecialtyChangeRequest = async (requestId, reason) => {
  return makeRequest(`${API_BASE}/api/admin/specialty-change-requests/${requestId}/reject`, {
    method: 'POST',
    body: { reason },
  });
};

// ============ کاربر ============

export const getUserDashboard = async (userId = null) => {
  try {
    if (!userId) {
      const user = getUserFromStorage();
      if (user && user.id) {
        userId = user.id;
      }
    }
    
    if (!userId) {
      throw new Error("شناسه کاربر مشخص نشده است");
    }
    
    const url = `${API_BASE}/api/user/dashboard?user_id=${userId}`;
    return await makeRequest(url);
  } catch (error) {
    console.error("❌ خطا در دریافت داشبورد کاربر:", error);
    throw error;
  }
};

export const getUserReports = async (userId = null) => {
  if (!userId) {
    const user = getUserFromStorage();
    if (user && user.id) {
      userId = user.id;
    }
  }
  
  return makeRequest(`${API_BASE}/api/user/reports?user_id=${userId}`);
};

export const getUserEquipments = async (userId = null) => {
  if (!userId) {
    const user = getUserFromStorage();
    if (user && user.id) {
      userId = user.id;
    }
  }
  
  return makeRequest(`${API_BASE}/api/user/equipments?user_id=${userId}`);
};

export const getEquipmentHistory = async (equipmentId) => {
  return makeRequest(`${API_BASE}/api/equipments/${equipmentId}/history`);
};

// ============ گزارش‌ها ============

export const createReport = async (reportData) => {
  if (!reportData.title || !reportData.equipment_id || !reportData.description) {
    throw new Error('لطفا عنوان، تجهیز و شرح گزارش را وارد کنید');
  }
  
  let partsUsed = reportData.parts_used;
  if (typeof partsUsed === 'string') {
    partsUsed = partsUsed.split(',').map(part => part.trim()).filter(part => part.length > 0);
  }
  
  const completeReportData = {
    title: reportData.title,
    equipment_id: parseInt(reportData.equipment_id),
    description: reportData.description,
    work_performed: reportData.work_performed || "",
    parts_used: partsUsed || [],
    hours_spent: parseFloat(reportData.hours_spent) || 0,
    report_type: reportData.report_type || "maintenance",
    priority: reportData.priority || "medium"
  };
  
  return makeRequest(`${API_BASE}/api/reports`, {
    method: 'POST',
    body: completeReportData,
  });
};

export const getReport = async (reportId) => {
  return makeRequest(`${API_BASE}/api/reports/${reportId}`);
};

export const updateReportStatus = async (reportId, updateData) => {
  return makeRequest(`${API_BASE}/api/reports/${reportId}`, {
    method: 'PUT',
    body: updateData,
  });
};

// ============ آمار ============

export const getStatistics = async () => {
  return makeRequest(`${API_BASE}/api/stats`);
};

export const getUserStatistics = async (userId) => {
  return makeRequest(`${API_BASE}/api/stats/user/${userId}`);
};

// ============ ساختار سازمانی ============

export const getCompanyHierarchy = async () => {
  return makeRequest(`${API_BASE}/api/organization/hierarchy`);
};

export const getHierarchyTree = async () => {
  return makeRequest(`${API_BASE}/api/organization/hierarchy/tree`);
};

export const getOrganizationStructure = async () => {
  return makeRequest(`${API_BASE}/api/organization/structure`);
};

export const updateUserHierarchy = async (userId, hierarchyData) => {
  return makeRequest(`${API_BASE}/api/organization/users/${userId}/hierarchy`, {
    method: 'PUT',
    body: hierarchyData,
  });
};

export const getUsersWithHierarchy = async () => {
  return makeRequest(`${API_BASE}/api/organization/users/with-hierarchy`);
};

// ============ توابع جدید برای ساختار سازمانی ============

export const getHierarchyLevels = async () => {
  try {
    return makeRequest(`${API_BASE}/api/organization/hierarchy-levels`);
  } catch (error) {
    console.error('خطا در دریافت سطوح سلسله مراتبی:', error);
    // بازگرداندن داده‌های نمونه در صورت عدم دسترسی
    return [
      { id: 1, level_name: 'مدیریت ارشد', level_code: 'executive', department: 'مدیریت' },
      { id: 2, level_name: 'مدیریت میانی', level_code: 'middle', department: 'مدیریت' },
      { id: 3, level_name: 'سرپرست', level_code: 'supervisor', department: 'عملیات' },
      { id: 4, level_name: 'کارشناس ارشد', level_code: 'senior_expert', department: 'فنی' },
      { id: 5, level_name: 'کارشناس', level_code: 'expert', department: 'فنی' },
      { id: 6, level_name: 'تکنسین', level_code: 'technician', department: 'تعمیرات' }
    ];
  }
};

export const getDepartments = async () => {
  try {
    return makeRequest(`${API_BASE}/api/departments`);
  } catch (error) {
    console.error('خطا در دریافت دپارتمان‌ها:', error);
    // بازگرداندن داده‌های نمونه در صورت عدم دسترسی
    return [
      { id: 1, name: 'مدیریت', code: 'management' },
      { id: 2, name: 'فنی و مهندسی', code: 'engineering' },
      { id: 3, name: 'تعمیرات', code: 'maintenance' },
      { id: 4, name: 'عملیات', code: 'operations' },
      { id: 5, name: 'پشتیبانی', code: 'support' }
    ];
  }
};

export const getOrganizationHierarchy = async () => {
  return getOrganizationStructure();
};

// ============ چت روم ============

export const getChatRooms = async () => {
  try {
    return makeRequest(`${API_BASE}/api/chat/rooms`);
  } catch (error) {
    console.error('API چت موجود نیست، استفاده از localStorage');
    // بازگرداندن آرایه خالی
    return [];
  }
};

export const createChatRoom = async (roomData) => {
  try {
    return makeRequest(`${API_BASE}/api/chat/rooms`, {
      method: 'POST',
      body: roomData,
    });
  } catch (error) {
    console.error('API چت موجود نیست، استفاده از localStorage');
    // پرتاب خطا برای مدیریت در frontend
    throw new Error('API چت در دسترس نیست. از localStorage استفاده خواهد شد.');
  }
};

export const getChatUsers = async () => {
  try {
    return makeRequest(`${API_BASE}/api/chat/users`);
  } catch (error) {
    console.error('API کاربران چت موجود نیست، استفاده از API کاربران معمولی');
    // استفاده از API کاربران معمولی
    return getAllUsers();
  }
};

// ============ توابع کمکی اضافی ============

export const getSystemInfo = async () => {
  try {
    const [users, equipments, reports, units, specialties, stats] = await Promise.all([
      getAllUsers(),
      getAllEquipments(),
      getRecentReports(5),
      getAllUnits(),
      getAllSpecialties(),
      getStatistics()
    ]);
    
    return {
      users,
      equipments,
      recentReports: reports,
      units,
      specialties,
      stats
    };
  } catch (error) {
    console.error('Error fetching system info:', error);
    throw error;
  }
};

export const filterReports = async (filters) => {
  const params = new URLSearchParams();
  
  if (filters.user_id) params.append('user_id', filters.user_id);
  if (filters.unit_id) params.append('unit_id', filters.unit_id);
  if (filters.specialty) params.append('specialty', filters.specialty);
  if (filters.status) params.append('status', filters.status);
  if (filters.equipment_id) params.append('equipment_id', filters.equipment_id);
  
  return makeRequest(`${API_BASE}/api/reports?${params.toString()}`);
};

export const testConnection = async () => {
  try {
    const response = await fetch(`${API_BASE}/health`);
    if (response.ok) {
      const data = await response.json();
      return { success: true, message: 'اتصال به سرور برقرار است', data };
    }
    return { success: false, message: `سرور پاسخ نمی‌دهد: ${response.status}` };
  } catch (error) {
    return { success: false, message: `خطا در اتصال به سرور: ${error.message}` };
  }
};

// ============ توابع جدید برای پشتیبانی از SupervisorPage ============

export const getUnitUsers = async (unitId) => {
  try {
    const allUsers = await getAllUsers();
    return allUsers.filter(user => 
      user.unit_id === parseInt(unitId) && 
      user.role === 'technician' && 
      user.is_active
    );
  } catch (error) {
    console.error('Error getting unit users:', error);
    throw error;
  }
};

export const updateEquipmentStatusWithDetails = async (equipmentId, status, notes = '') => {
  const updateData = {
    status,
    ...(notes && { status_notes: notes })
  };
  
  return updateEquipment(equipmentId, updateData);
};

// ============ تست API ============

export const testAllAPIs = async () => {
  console.log('🔍 شروع تست تمام API‌ها');
  
  const results = {
    total: 0,
    success: 0,
    failed: 0,
    details: []
  };
  
  const testEndpoint = async (name, fn, ...args) => {
    results.total++;
    try {
      console.log(`🧪 تست ${name}...`);
      const result = await fn(...args);
      results.success++;
      results.details.push({ name, status: '✅ موفق', data: result });
      console.log(`✅ ${name}: موفق`);
      return result;
    } catch (error) {
      results.failed++;
      results.details.push({ name, status: '❌ خطا', error: error.message });
      console.log(`❌ ${name}: ${error.message}`);
      return null;
    }
  };
  
  await testEndpoint('اتصال سرور', testConnection);
  
  const loginResult = await testEndpoint('لاگین ادمین', login, 'admin', '123456');
  
  if (loginResult && loginResult.success) {
    await testEndpoint('دریافت کاربران', getAllUsers);
    await testEndpoint('دریافت گرایش‌ها', getAllSpecialties);
    await testEndpoint('دریافت واحدها', getAllUnits);
    await testEndpoint('داشبورد ادمین', getAdminDashboard);
    await testEndpoint('آمار کلی', getStatistics);
    await testEndpoint('ساختار سازمانی', getOrganizationStructure);
    
    // تست سیستم پایش
    const equipments = await getAllEquipments().catch(() => []);
    if (equipments.length > 0) {
      const equipment = equipments[0];
      await testEndpoint('داشبورد پایش', getMonitoringDashboard, equipment.id);
      await testEndpoint('سنسورهای پایش', getMonitoringSensors, equipment.id);
      await testEndpoint('فیلترهای فعال توان', getActivePowerFilters, equipment.id);
    }
    
    const users = await getAllUsers().catch(() => []);
    const supervisor = users.find(u => u.role === 'supervisor' && u.unit_id);
    
    if (supervisor) {
      await testEndpoint('داشبورد سرپرست', getSupervisorDashboard, supervisor.id);
    }
  }
  
  console.log('\n📊 نتیجه تست API‌ها:');
  console.log(`✅ موفق: ${results.success}`);
  console.log(`❌ خطا: ${results.failed}`);
  console.log(`📊 مجموع: ${results.total}`);
  
  return results;
};

// ============ شیء api برای سازگاری با نسخه قبلی ============

export const api = {
  // احراز هویت
  login,
  getUserInfo,
  
  // سیستم پایش
  getMonitoringSensors,
  createMonitoringSensor,
  getSensorData,
  receiveSensorData,
  getActivePowerFilters,
  createActivePowerFilter,
  controlActivePowerFilter,
  getPowerQualityData,
  getMLAnalysis,
  triggerMLAnalysis,
  getMonitoringAlerts,
  createMonitoringAlert,
  acknowledgeAlert,
  getMonitoringDashboard,
  detectCyberAttack,
  getCyberAttacks,
  setupMonitoringWebSocket,
  
  // کاربران
  getAllUsers,
  getUser,
  createUser,
  
  // تجهیزات
  getEquipments: getEquipmentsWithFilter,
  getEquipment: (equipmentId) => makeRequest(`${API_BASE}/api/equipments/${equipmentId}`),
  getEquipmentDetailsV2,
  
  // گزارش‌ها
  getReports: filterReports,
  getReport,
  getRecentReports,
  createReport,
  updateReportStatus,
  
  // گرایش‌ها
  getAllSpecialties,
  createSpecialty,
  
  // واحدها
  getUnits: getAllUnits,
  createUnit,
  
  // سرپرست
  getSupervisorDashboard,
  getUnitEquipments,
  approveReport,
  rejectReport,
  completeReport,
  
  // درخواست تغییر گرایش
  getSpecialtyChangeRequests: (status) => getSpecialtyChangeRequests(status, null),
  createSpecialtyChangeRequest,
  approveSpecialtyChangeRequest,
  rejectSpecialtyChangeRequest,
  
  // آمار
  getStats: getStatistics,
  getRealStats,
  getUserStats: getUserStatistics,
  
  // ادمین
  getAdminDashboard,
  getReportsAnalytics,
  filterUsers: (role, specialtyId, isActive) => filterUsers({ role, specialty_id: specialtyId, is_active: isActive }),
  updateUser,
  deleteUser,
  deleteEquipment,
  getEquipmentDetails,
  
  // کاربر عادی
  getUserDashboard: (userId) => getUserDashboard(userId),
  getUserReports: (userId) => getUserReports(userId),
  getUserEquipments: (userId) => getUserEquipments(userId),
  
  // تاریخچه
  getReportHistory,
  getEquipmentHistory,
  
  // جزئیات
  getUserDetails,
  getSpecialtyUsers,
  getSpecialtyChangeRequest: (requestId) => makeRequest(`${API_BASE}/api/supervisor/specialty-change-requests/${requestId}`),
  
  // ساختار سازمانی
  getCompanyHierarchy,
  getHierarchyTree,
  getOrganizationStructure,
  getOrganizationHierarchy,
  getHierarchyLevels,
  getDepartments,
  updateUserHierarchy,
  getUsersWithHierarchy,
  
  // چت روم
  getChatRooms,
  createChatRoom,
  getChatUsers,
  
  // توابع کمکی
  testConnection,
  testAllAPIs,
  saveUserToStorage,
  removeUserFromStorage,
  getUserFromStorage,
  isLoggedIn
};

// ============ اکسپورت پیش‌فرض ============

export default {
  // احراز هویت
  login,
  getUserInfo,
  
  // سیستم پایش چندحسی
  // سنسورها
  getMonitoringSensors,
  createMonitoringSensor,
  
  // داده‌های سنسور
  getSensorData,
  receiveSensorData,
  
  // فیلترهای فعال توان
  getActivePowerFilters,
  createActivePowerFilter,
  controlActivePowerFilter,
  
  // کیفیت توان
  getPowerQualityData,
  
  // تحلیل ML
  getMLAnalysis,
  triggerMLAnalysis,
  
  // هشدارها
  getMonitoringAlerts,
  createMonitoringAlert,
  acknowledgeAlert,
  
  // داشبورد پایش
  getMonitoringDashboard,
  
  // امنیت سایبری
  detectCyberAttack,
  getCyberAttacks,
  
  // WebSocket
  setupMonitoringWebSocket,
  
  // ادمین
  getAdminDashboard,
  getRecentReports,
  getReportsAnalytics,
  filterUsers,
  getSpecialtyUsers,
  updateUser,
  deleteUser,
  deleteEquipment,
  getUserDetails,
  getEquipmentDetails,
  getEquipmentDetailsV2,
  
  // آمار
  getRealStats,
  getStatistics,
  getUserStatistics,
  
  // کاربران
  getAllUsers,
  createUser,
  getUser,
  
  // تجهیزات
  getAllEquipments,
  createEquipment,
  updateEquipment,
  updateEquipmentStatus,
  updateEquipmentStatusWithDetails,
  getEquipmentsWithFilter,
  
  // گرایش‌ها
  getAllSpecialties,
  createSpecialty,
  deleteSpecialty,
  
  // واحدها
  getAllUnits,
  createUnit,
  
  // سرپرست
  getSupervisorDashboard,
  getUnitEquipments,
  approveReport,
  rejectReport,
  completeReport,
  getReportHistory,
  getUnitUsers,
  
  // تغییر گرایش
  createSpecialtyChangeRequest,
  getSpecialtyChangeRequests,
  approveSpecialtyChangeRequest,
  rejectSpecialtyChangeRequest,
  
  // کاربر
  getUserDashboard,
  getUserReports,
  getUserEquipments,
  getEquipmentHistory,
  
  // گزارش‌ها
  createReport,
  getReport,
  updateReportStatus,
  filterReports,
  
  // ساختار سازمانی
  getCompanyHierarchy,
  getHierarchyTree,
  getOrganizationStructure,
  getOrganizationHierarchy,
  getHierarchyLevels,
  getDepartments,
  updateUserHierarchy,
  getUsersWithHierarchy,
  
  // چت روم
  getChatRooms,
  createChatRoom,
  getChatUsers,
  
  // کمکی
  getSystemInfo,
  testConnection,
  testAllAPIs,
  saveUserToStorage,
  removeUserFromStorage,
  getUserFromStorage,
  isLoggedIn,
  
  // شیء api برای سازگاری
  api
};