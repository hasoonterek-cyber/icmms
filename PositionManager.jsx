// src/components/organization/PositionManager.jsx
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import './PositionManager.css';

const PositionManager = ({ userId, onPositionChange }) => {
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('');
  const [selectedManager, setSelectedManager] = useState('');
  const [newPosition, setNewPosition] = useState({
    code: '',
    title: '',
    level: '',
    department_id: ''
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedDept) {
      loadPositions(selectedDept);
    }
  }, [selectedDept]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [depts, users] = await Promise.all([
        api.getAllDepartments(),
        api.getAllUsers()
      ]);
      setDepartments(depts);
      setAllUsers(users);
    } catch (error) {
      console.error('خطا در بارگذاری داده‌ها:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPositions = async (departmentId) => {
    try {
      const data = await api.getAllPositions(departmentId);
      setPositions(data);
    } catch (error) {
      console.error('خطا در بارگذاری سمت‌ها:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      const updateData = {};
      if (selectedPosition) updateData.position_id = selectedPosition;
      if (selectedManager) updateData.reports_to = selectedManager;
      
      const result = await api.updateUserPosition(userId, updateData);
      
      if (onPositionChange) {
        onPositionChange(result);
      }
      
      alert('✅ سمت کاربر با موفقیت به‌روزرسانی شد');
    } catch (error) {
      console.error('خطا در به‌روزرسانی سمت:', error);
      alert(`❌ خطا: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPosition = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      const positionData = {
        code: newPosition.code.toUpperCase(),
        title: newPosition.title,
        level: parseInt(newPosition.level),
        department_id: newPosition.department_id ? parseInt(newPosition.department_id) : null
      };
      
      await api.createPosition(positionData);
      
      alert('✅ سمت جدید با موفقیت ایجاد شد');
      setShowAddForm(false);
      setNewPosition({ code: '', title: '', level: '', department_id: '' });
      
      if (selectedDept) {
        loadPositions(selectedDept);
      }
    } catch (error) {
      console.error('خطا در ایجاد سمت جدید:', error);
      alert(`❌ خطا: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // فیلتر کاربران برای انتخاب مدیر (کسانی که سطح بالاتری دارند)
  const getManagerCandidates = () => {
    if (!selectedPosition) return allUsers;
    
    const currentPosition = positions.find(p => p.id == selectedPosition);
    if (!currentPosition) return allUsers;
    
    return allUsers.filter(user => {
      if (!user.position_id) return false;
      const userPosition = positions.find(p => p.id == user.position_id);
      if (!userPosition) return false;
      
      // فقط کاربرانی که سطح پایین‌تری دارند می‌توانند مدیر باشند
      return userPosition.level < currentPosition.level;
    });
  };

  if (loading && !showAddForm) {
    return <div className="loading">در حال بارگذاری...</div>;
  }

  return (
    <div className="position-manager">
      <div className="position-header">
        <h3>🏢 مدیریت سمت سازمانی</h3>
        <button 
          className="btn-add-position"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '✕ لغو' : '➕ اضافه کردن سمت جدید'}
        </button>
      </div>

      {/* فرم اضافه کردن سمت جدید */}
      {showAddForm && (
        <div className="add-position-form">
          <h4>ایجاد سمت جدید</h4>
          <form onSubmit={handleAddPosition}>
            <div className="form-group">
              <label>کد سمت (انگلیسی)</label>
              <input
                type="text"
                value={newPosition.code}
                onChange={(e) => setNewPosition({...newPosition, code: e.target.value})}
                placeholder="مثال: SHIFT_MANAGER"
                required
              />
            </div>
            
            <div className="form-group">
              <label>عنوان سمت (فارسی)</label>
              <input
                type="text"
                value={newPosition.title}
                onChange={(e) => setNewPosition({...newPosition, title: e.target.value})}
                placeholder="مثال: مدیر شیفت"
                required
              />
            </div>
            
            <div className="form-group">
              <label>سطح سازمانی</label>
              <select
                value={newPosition.level}
                onChange={(e) => setNewPosition({...newPosition, level: e.target.value})}
                required
              >
                <option value="">انتخاب سطح</option>
                <option value="1">سطح ۱ - مدیر مجتمع</option>
                <option value="2">سطح ۲ - مدیران</option>
                <option value="3">سطح ۳ - روسا</option>
                <option value="4">سطح ۴ - سرپرستان</option>
                <option value="5">سطح ۵ - پرسنل عملیاتی</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>دپارتمان (اختیاری)</label>
              <select
                value={newPosition.department_id}
                onChange={(e) => setNewPosition({...newPosition, department_id: e.target.value})}
              >
                <option value="">بدون دپارتمان (عمومی)</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
            
            <div className="form-actions">
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'در حال ایجاد...' : 'ایجاد سمت'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* فرم انتخاب سمت */}
      <form onSubmit={handleSubmit} className="position-form">
        <div className="form-group">
          <label>دپارتمان</label>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
          >
            <option value="">همه دپارتمان‌ها</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>سمت سازمانی *</label>
          <select
            value={selectedPosition}
            onChange={(e) => setSelectedPosition(e.target.value)}
            required
          >
            <option value="">انتخاب سمت</option>
            {positions.map(pos => (
              <option key={pos.id} value={pos.id}>
                {pos.title} (سطح {pos.level})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>مدیر مستقیم (اختیاری)</label>
          <select
            value={selectedManager}
            onChange={(e) => setSelectedManager(e.target.value)}
          >
            <option value="">بدون مدیر مستقیم</option>
            {getManagerCandidates().map(user => (
              <option key={user.id} value={user.id}>
                {user.full_name} - {user.position?.title || 'بدون سمت'}
              </option>
            ))}
          </select>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? 'در حال به‌روزرسانی...' : 'ثبت تغییرات'}
          </button>
        </div>
      </form>

      {/* نمایش ساختار سلسله مراتبی */}
      <div className="hierarchy-preview">
        <h4>📊 پیش‌نمایش سلسله مراتب</h4>
        {selectedPosition && (
          <div className="hierarchy-tree">
            {renderHierarchy(selectedPosition, positions, allUsers)}
          </div>
        )}
      </div>
    </div>
  );
};

const renderHierarchy = (positionId, positions, users) => {
  const position = positions.find(p => p.id == positionId);
  if (!position) return null;

  const positionUsers = users.filter(u => u.position_id == positionId);
  const subordinates = users.filter(u => u.reports_to && users.find(m => m.id == u.reports_to)?.position_id == positionId);

  return (
    <div className="hierarchy-node">
      <div className="node-content">
        <strong>{position.title}</strong>
        <span className="node-level">سطح {position.level}</span>
        {positionUsers.length > 0 && (
          <span className="node-users">{positionUsers.length} نفر</span>
        )}
      </div>
      
      {subordinates.length > 0 && (
        <div className="subordinates">
          {subordinates.map(sub => {
            const subPosition = positions.find(p => p.id == sub.position_id);
            return (
              <div key={sub.id} className="subordinate-node">
                {sub.full_name} - {subPosition?.title || 'بدون سمت'}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PositionManager;