// src/components/organization/OrganizationLevels.js
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import './OrganizationLevels.css';

const OrganizationLevels = () => {
  const [organizationData, setOrganizationData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedItems, setExpandedItems] = useState(new Set());

  useEffect(() => {
    loadOrganizationData();
  }, []);

  const loadOrganizationData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // فرض می‌کنیم API ساختار سازمانی را برمی‌گرداند
      // اگر API ندارید، داده‌های نمونه استفاده کنید
      const data = await api.getOrganizationStructure();
      
      // اطمینان حاصل کنید که data یک آرایه است
      if (Array.isArray(data)) {
        setOrganizationData(data);
      } else if (data && data.items && Array.isArray(data.items)) {
        setOrganizationData(data.items);
      } else if (data && data.data && Array.isArray(data.data)) {
        setOrganizationData(data.data);
      } else {
        // اگر داده درستی دریافت نکردیم، داده‌های نمونه استفاده می‌کنیم
        setOrganizationData(getSampleData());
      }
      
    } catch (err) {
      console.error('خطا در بارگذاری ساختار سازمانی:', err);
      setError('خطا در بارگذاری داده‌ها');
      // در صورت خطا، داده‌های نمونه نشان دهید
      setOrganizationData(getSampleData());
    } finally {
      setLoading(false);
    }
  };

  // داده‌های نمونه برای نمایش
  const getSampleData = () => {
    return [
      {
        id: 1,
        name: 'شرکت iCMMS',
        type: 'company',
        children: [
          {
            id: 2,
            name: 'اداره فنی و مهندسی',
            type: 'department',
            children: [
              {
                id: 3,
                name: 'واحد تعمیرات',
                type: 'unit',
                children: [
                  {
                    id: 4,
                    name: 'تیم مکانیک',
                    type: 'team',
                    children: [
                      { id: 5, name: 'علیرضا محمدی', type: 'user', role: 'سرپرست' },
                      { id: 6, name: 'محمد حسینی', type: 'user', role: 'تکنسین' },
                      { id: 7, name: 'رضا کریمی', type: 'user', role: 'تکنسین' }
                    ]
                  },
                  {
                    id: 8,
                    name: 'تیم الکتریک',
                    type: 'team',
                    children: [
                      { id: 9, name: 'سارا احمدی', type: 'user', role: 'سرپرست' },
                      { id: 10, name: 'فاطمه رضایی', type: 'user', role: 'تکنسین' }
                    ]
                  }
                ]
              },
              {
                id: 11,
                name: 'واحد نگهداری',
                type: 'unit',
                children: [
                  {
                    id: 12,
                    name: 'تیم پیشگیرانه',
                    type: 'team',
                    children: [
                      { id: 13, name: 'حسین نوروزی', type: 'user', role: 'سرپرست' },
                      { id: 14, name: 'مجید جعفری', type: 'user', role: 'تکنسین' }
                    ]
                  }
                ]
              }
            ]
          },
          {
            id: 15,
            name: 'اداره منابع انسانی',
            type: 'department',
            children: [
              {
                id: 16,
                name: 'واحد جذب و استخدام',
                type: 'unit',
                children: [
                  { id: 17, name: 'مینا امیری', type: 'user', role: 'کارشناس' }
                ]
              }
            ]
          }
        ]
      }
    ];
  };

  const buildTree = (items, level = 0) => {
    // اطمینان حاصل کنید که items یک آرایه است
    if (!Array.isArray(items)) {
      console.warn('items is not an array:', items);
      return null;
    }

    return items.map(item => {
      const hasChildren = item.children && item.children.length > 0;
      const isExpanded = expandedItems.has(item.id);

      return (
        <div key={item.id} className="tree-node">
          <div 
            className="tree-item"
            style={{ paddingRight: `${level * 20 + 10}px` }}
            onClick={() => {
              if (hasChildren) {
                const newExpanded = new Set(expandedItems);
                if (isExpanded) {
                  newExpanded.delete(item.id);
                } else {
                  newExpanded.add(item.id);
                }
                setExpandedItems(newExpanded);
              }
            }}
          >
            <div className="tree-item-content">
              {hasChildren && (
                <span className="expand-icon">
                  {isExpanded ? '▼' : '▶'}
                </span>
              )}
              
              <span className="item-type-icon">
                {getTypeIcon(item.type)}
              </span>
              
              <span className="item-name">{item.name}</span>
              
              {item.role && (
                <span className="item-role">{item.role}</span>
              )}
              
              <span className="item-type">{getTypeName(item.type)}</span>
            </div>
          </div>
          
          {hasChildren && isExpanded && (
            <div className="tree-children">
              {buildTree(item.children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'company': return '🏢';
      case 'department': return '📊';
      case 'unit': return '🏭';
      case 'team': return '👥';
      case 'user': return '👤';
      default: return '📁';
    }
  };

  const getTypeName = (type) => {
    switch (type) {
      case 'company': return 'شرکت';
      case 'department': return 'اداره';
      case 'unit': return 'واحد';
      case 'team': return 'تیم';
      case 'user': return 'کاربر';
      default: return type;
    }
  };

  const handleExpandAll = () => {
    const allIds = getAllIds(organizationData);
    setExpandedItems(new Set(allIds));
  };

  const handleCollapseAll = () => {
    setExpandedItems(new Set());
  };

  const getAllIds = (items) => {
    if (!Array.isArray(items)) return [];
    
    let ids = [];
    items.forEach(item => {
      ids.push(item.id);
      if (item.children && item.children.length > 0) {
        ids = [...ids, ...getAllIds(item.children)];
      }
    });
    return ids;
  };

  if (loading) {
    return (
      <div className="organization-loading">
        <div className="loading-spinner"></div>
        <p>در حال بارگذاری ساختار سازمانی...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="organization-error">
        <div className="error-icon">⚠️</div>
        <p>{error}</p>
        <button 
          onClick={loadOrganizationData}
          className="retry-button"
        >
          تلاش مجدد
        </button>
      </div>
    );
  }

  return (
    <div className="organization-levels">
      <div className="organization-header">
        <h2>🏢 ساختار سازمانی iCMMS</h2>
        <div className="organization-actions">
          <button 
            onClick={handleExpandAll}
            className="action-button expand-all"
          >
            باز کردن همه
          </button>
          <button 
            onClick={handleCollapseAll}
            className="action-button collapse-all"
          >
            بستن همه
          </button>
          <button 
            onClick={loadOrganizationData}
            className="action-button refresh"
          >
            🔄 بروزرسانی
          </button>
        </div>
      </div>
      
      <div className="organization-stats">
        <div className="stat-card">
          <span className="stat-number">
            {countItemsByType(organizationData, 'user')}
          </span>
          <span className="stat-label">کاربر</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">
            {countItemsByType(organizationData, 'team')}
          </span>
          <span className="stat-label">تیم</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">
            {countItemsByType(organizationData, 'unit')}
          </span>
          <span className="stat-label">واحد</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">
            {countItemsByType(organizationData, 'department')}
          </span>
          <span className="stat-label">اداره</span>
        </div>
      </div>
      
      <div className="organization-tree-container">
        {organizationData.length === 0 ? (
          <div className="no-data">
            <div className="no-data-icon">📁</div>
            <p>هیچ داده‌ای برای نمایش وجود ندارد</p>
          </div>
        ) : (
          <div className="organization-tree">
            {buildTree(organizationData)}
          </div>
        )}
      </div>
    </div>
  );
};

// تابع کمکی برای شمارش آیتم‌ها بر اساس نوع
const countItemsByType = (items, type) => {
  if (!Array.isArray(items)) return 0;
  
  let count = 0;
  items.forEach(item => {
    if (item.type === type) {
      count++;
    }
    if (item.children && item.children.length > 0) {
      count += countItemsByType(item.children, type);
    }
  });
  return count;
};

export default OrganizationLevels;