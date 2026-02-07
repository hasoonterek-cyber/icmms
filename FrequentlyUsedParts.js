import React, { useState, useEffect } from 'react';
import './FrequentlyUsedParts.css';

const FrequentlyUsedParts = () => {
  const [parts, setParts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    unit_id: '',
    equipment_id: '',
    change_type: '',
    order_by: 'change_count',
    order_dir: 'DESC',
    limit: 50
  });
  const [units, setUnits] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [changeTypes] = useState([
    'تعمیر', 'تعویض', 'تنظیم', 'بازرسی', 'کالیبراسیون', 'سرویس'
  ]);

  useEffect(() => {
    loadParts();
    loadStats();
    loadUnits();
    loadEquipments();
  }, [filters]);

  const loadParts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.unit_id) params.append('unit_id', filters.unit_id);
      if (filters.equipment_id) params.append('equipment_id', filters.equipment_id);
      if (filters.change_type) params.append('change_type', filters.change_type);
      params.append('order_by', filters.order_by);
      params.append('order_dir', filters.order_dir);
      params.append('limit', filters.limit);

      const response = await fetch(`http://localhost:8000/api/frequently-used-parts?${params}`);
      const data = await response.json();
      setParts(data);
    } catch (error) {
      console.error('خطا در بارگذاری قطعات:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/frequently-used-parts/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('خطا در بارگذاری آمار:', error);
    }
  };

  const loadUnits = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/units');
      const data = await response.json();
      setUnits(data);
    } catch (error) {
      console.error('خطا در بارگذاری واحدها:', error);
    }
  };

  const loadEquipments = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/equipments');
      const data = await response.json();
      setEquipments(data);
    } catch (error) {
      console.error('خطا در بارگذاری تجهیزات:', error);
    }
  };

  const exportToExcel = () => {
    // منطق ساده برای خروجی Excel (CSV)
    const csvContent = [
      ['نام قطعه', 'کد قطعه', 'تجهیز', 'واحد', 'نوع تغییر', 'تعداد', 'درصد', 'آخرین تغییر'],
      ...parts.map(part => [
        part.part_name,
        part.part_code || '-',
        part.equipment_name,
        part.unit_name,
        part.change_type,
        part.change_count,
        `${part.usage_percentage}%`,
        new Date(part.last_change_date).toLocaleDateString('fa-IR')
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `قطعات_پرمصرف_${new Date().toLocaleDateString('fa-IR')}.csv`;
    link.click();
  };

  const getUsageColor = (percentage) => {
    if (percentage >= 80) return '#e74c3c';
    if (percentage >= 50) return '#f39c12';
    if (percentage >= 20) return '#3498db';
    return '#2ecc71';
  };

  const getPriorityText = (count) => {
    if (count >= 10) return 'خیلی بالا';
    if (count >= 5) return 'بالا';
    if (count >= 3) return 'متوسط';
    return 'پایین';
  };

  if (loading && parts.length === 0) {
    return <div className="loading">در حال بارگذاری...</div>;
  }

  return (
    <div className="frequent-parts-container">
      <div className="header-section">
        <h1>🔩 مدیریت قطعات پرمصرف</h1>
        <div className="header-actions">
          <button onClick={loadParts} className="btn-refresh">
            🔄 به‌روزرسانی
          </button>
          <button onClick={exportToExcel} className="btn-export">
            📥 خروجی Excel
          </button>
        </div>
      </div>

      {/* آمار کلی */}
      {stats && (
        <div className="stats-section">
          <h3>📊 آمار کلی قطعات</h3>
          <div className="stats-grid">
            {stats.statistics.map(stat => (
              <div key={stat.change_type} className="stat-card">
                <div className="stat-icon">
                  {stat.change_type === 'تعمیر' ? '🔧' : 
                   stat.change_type === 'تعویض' ? '🔄' : '⚙️'}
                </div>
                <div className="stat-content">
                  <div className="stat-title">{stat.change_type}</div>
                  <div className="stat-numbers">
                    <span>قطعات: {stat.unique_parts_count}</span>
                    <span>تغییرات: {stat.total_changes}</span>
                    <span>میانگین: {stat.avg_changes_per_part?.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* فیلترها */}
      <div className="filters-section">
        <h3>🔍 فیلترها</h3>
        <div className="filters-grid">
          <div className="filter-group">
            <label>واحد:</label>
            <select 
              value={filters.unit_id}
              onChange={(e) => setFilters({...filters, unit_id: e.target.value})}
            >
              <option value="">همه واحدها</option>
              {units.map(unit => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>تجهیز:</label>
            <select 
              value={filters.equipment_id}
              onChange={(e) => setFilters({...filters, equipment_id: e.target.value})}
            >
              <option value="">همه تجهیزات</option>
              {equipments.map(eq => (
                <option key={eq.id} value={eq.id}>
                  {eq.name} ({eq.code})
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>نوع تغییر:</label>
            <select 
              value={filters.change_type}
              onChange={(e) => setFilters({...filters, change_type: e.target.value})}
            >
              <option value="">همه انواع</option>
              {changeTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>مرتب‌سازی:</label>
            <select 
              value={filters.order_by}
              onChange={(e) => setFilters({...filters, order_by: e.target.value})}
            >
              <option value="change_count">تعداد استفاده</option>
              <option value="last_change_date">آخرین استفاده</option>
              <option value="part_name">نام قطعه</option>
            </select>
          </div>

          <div className="filter-group">
            <label>ترتیب:</label>
            <select 
              value={filters.order_dir}
              onChange={(e) => setFilters({...filters, order_dir: e.target.value})}
            >
              <option value="DESC">نزولی</option>
              <option value="ASC">صعودی</option>
            </select>
          </div>
        </div>

        <div className="filter-info">
          <span>تعداد نتایج: {parts.length}</span>
          <button 
            onClick={() => setFilters({
              unit_id: '',
              equipment_id: '',
              change_type: '',
              order_by: 'change_count',
              order_dir: 'DESC',
              limit: 50
            })}
            className="btn-clear-filters"
          >
            پاک کردن فیلترها
          </button>
        </div>
      </div>

      {/* جدول قطعات */}
      <div className="table-section">
        <div className="table-responsive">
          <table className="parts-table">
            <thead>
              <tr>
                <th>ردیف</th>
                <th>نام قطعه</th>
                <th>کد قطعه</th>
                <th>تجهیز</th>
                <th>واحد</th>
                <th>نوع تغییر</th>
                <th>تعداد</th>
                <th>اولویت</th>
                <th>درصد استفاده</th>
                <th>آخرین تغییر</th>
                <th>اولین تغییر</th>
              </tr>
            </thead>
            <tbody>
              {parts.length === 0 ? (
                <tr>
                  <td colSpan="11" className="no-data">
                    ❌ هیچ قطعه‌ای یافت نشد
                  </td>
                </tr>
              ) : (
                parts.map((part, index) => (
                  <tr key={part.id}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>{part.part_name}</strong>
                    </td>
                    <td>{part.part_code || '-'}</td>
                    <td>
                      <div className="equipment-info">
                        <span className="equipment-name">{part.equipment_name}</span>
                        <span className="equipment-code">{part.equipment_code || part.equipment_id}</span>
                      </div>
                    </td>
                    <td>
                      <span className="unit-badge">
                        {part.unit_name}
                      </span>
                    </td>
                    <td>
                      <span className={`change-type-badge ${part.change_type}`}>
                        {part.change_type}
                      </span>
                    </td>
                    <td>
                      <div className="count-cell">
                        <span className="count-number">{part.change_count}</span>
                        <span className="count-label">بار</span>
                      </div>
                    </td>
                    <td>
                      <span className="priority-badge" style={{
                        backgroundColor: getUsageColor(part.usage_percentage)
                      }}>
                        {getPriorityText(part.change_count)}
                      </span>
                    </td>
                    <td>
                      <div className="usage-cell">
                        <div className="usage-bar-container">
                          <div 
                            className="usage-bar"
                            style={{
                              width: `${Math.min(100, part.usage_percentage)}%`,
                              backgroundColor: getUsageColor(part.usage_percentage)
                            }}
                          />
                        </div>
                        <span className="usage-percentage">
                          {part.usage_percentage?.toFixed(1) || '0'}%
                        </span>
                      </div>
                    </td>
                    <td>
                      {part.last_change_date ? 
                        new Date(part.last_change_date).toLocaleDateString('fa-IR') : 
                        'نامشخص'
                      }
                    </td>
                    <td>
                      {part.first_change_date ? 
                        new Date(part.first_change_date).toLocaleDateString('fa-IR') : 
                        'نامشخص'
                      }
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5 قطعه برتر */}
      {stats?.top_parts && stats.top_parts.length > 0 && (
        <div className="top-parts-section">
          <h3>🏆 5 قطعه پرمصرف برتر</h3>
          <div className="top-parts-grid">
            {stats.top_parts.slice(0, 5).map((part, index) => (
              <div key={index} className="top-part-card">
                <div className="top-part-rank">#{index + 1}</div>
                <div className="top-part-info">
                  <h4>{part.part_name}</h4>
                  <p>تجهیز: {part.equipment_name}</p>
                  <div className="top-part-stats">
                    <span>تعداد: {part.change_count} بار</span>
                    <span className="change-type">{part.change_type}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FrequentlyUsedParts;