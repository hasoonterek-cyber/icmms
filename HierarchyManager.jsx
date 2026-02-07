import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import './HierarchyManager.css';

const HierarchyManager = ({ userId, onHierarchyChange }) => {
  const [hierarchyLevels, setHierarchyLevels] = useState([]);
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState({
    hierarchy_level: '',
    main_department: '',
    sub_department: '',
    position: '',
    reports_to: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [levels, allUsers] = await Promise.all([
        api.getCompanyHierarchy(),
        api.getAllUsers()
      ]);
      setHierarchyLevels(levels);
      setUsers(allUsers);
    } catch (error) {
      console.error('خطا در بارگذاری داده‌ها:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      
      const result = await api.updateUserHierarchy(userId, formData);
      
      if (onHierarchyChange) {
        onHierarchyChange(result);
      }
      
      alert('✅ اطلاعات سازمانی با موفقیت به‌روزرسانی شد');
    } catch (error) {
      console.error('خطا در به‌روزرسانی:', error);
      alert(`❌ خطا: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLevelChange = (levelCode) => {
    const selectedLevel = hierarchyLevels.find(level => level.level_code === levelCode);
    if (selectedLevel) {
      setFormData({
        ...formData,
        hierarchy_level: levelCode,
        main_department: selectedLevel.department || ''
      });
    }
  };

  // گروه‌بندی سطوح بر اساس دپارتمان
  const groupedLevels = hierarchyLevels.reduce((acc, level) => {
    const dept = level.department || 'عمومی';
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(level);
    return acc;
  }, {});

  if (loading) {
    return <div className="loading">در حال بارگذاری...</div>;
  }

  return (
    <div className="hierarchy-manager">
      <h3>🏢 مدیریت ساختار سازمانی</h3>
      
      <form onSubmit={handleSubmit} className="hierarchy-form">
        {/* انتخاب سطح سازمانی */}
        <div className="form-group">
          <label>سطح سازمانی *</label>
          <select
            value={formData.hierarchy_level}
            onChange={(e) => handleLevelChange(e.target.value)}
            required
          >
            <option value="">انتخاب سطح</option>
            {Object.entries(groupedLevels).map(([dept, levels]) => (
              <optgroup key={dept} label={dept}>
                {levels.map(level => (
                  <option key={level.level_code} value={level.level_code}>
                    {level.level_name} (سطح {level.level_order})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* دپارتمان اصلی */}
        <div className="form-group">
          <label>دپارتمان اصلی</label>
          <input
            type="text"
            value={formData.main_department}
            onChange={(e) => setFormData({...formData, main_department: e.target.value})}
            placeholder="مثال: ذوب"
          />
        </div>

        {/* زیردپارتمان */}
        <div className="form-group">
          <label>زیردپارتمان</label>
          <input
            type="text"
            value={formData.sub_department}
            onChange={(e) => setFormData({...formData, sub_department: e.target.value})}
            placeholder="مثال: عملیات"
          />
        </div>

        {/* سمت */}
        <div className="form-group">
          <label>سمت</label>
          <input
            type="text"
            value={formData.position}
            onChange={(e) => setFormData({...formData, position: e.target.value})}
            placeholder="مثال: سرپرست مکانیک"
          />
        </div>

        {/* مدیر مستقیم */}
        <div className="form-group">
          <label>مدیر مستقیم</label>
          <select
            value={formData.reports_to}
            onChange={(e) => setFormData({...formData, reports_to: e.target.value})}
          >
            <option value="">بدون مدیر مستقیم</option>
            {users
              .filter(user => user.id != userId) // نمی‌تواند مدیر خودش باشد
              .map(manager => (
                <option key={manager.id} value={manager.id}>
                  {manager.full_name} ({manager.hierarchy_level || 'بدون سطح'})
                </option>
              ))
            }
          </select>
        </div>

        <button type="submit" className="btn-submit" disabled={loading}>
          {loading ? 'در حال به‌روزرسانی...' : 'ثبت تغییرات'}
        </button>
      </form>

      {/* نمایش ساختار */}
      <div className="hierarchy-preview">
        <h4>ساختار انتخاب شده:</h4>
        {formData.hierarchy_level && (
          <div className="preview-structure">
            <div className="preview-item">
              <strong>سطح:</strong> {hierarchyLevels.find(l => l.level_code === formData.hierarchy_level)?.level_name}
            </div>
            {formData.main_department && (
              <div className="preview-item">
                <strong>دپارتمان:</strong> {formData.main_department}
              </div>
            )}
            {formData.position && (
              <div className="preview-item">
                <strong>سمت:</strong> {formData.position}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HierarchyManager;