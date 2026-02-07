import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import './DataSheets.css';

const DataSheets = () => {
  const { user } = useAuth();
  const [sheets, setSheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newSheet, setNewSheet] = useState({
    title: '',
    description: '',
    data_type: 'datasheet',
    file_url: '',
    is_shared: true,
    shared_with: []
  });
  const [dataTypes] = useState([
    { value: 'datasheet', label: '📄 دیتاشیت', icon: '📄' },
    { value: 'manual', label: '📖 دستورالعمل', icon: '📖' },
    { value: 'diagram', label: '📐 نقشه', icon: '📐' },
    { value: 'instruction', label: '📋 راهنما', icon: '📋' },
    { value: 'report', label: '📊 گزارش', icon: '📊' },
    { value: 'safety', label: '⚠️ ایمنی', icon: '⚠️' },
  ]);

  useEffect(() => {
    if (user) {
      loadDataSheets();
    }
  }, [user]);

  const loadDataSheets = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/api/supervisor-data?supervisor_id=${user.id}`);
      const data = await response.json();
      setSheets(data);
    } catch (error) {
      console.error('خطا در بارگذاری داده‌ها:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSheet = async () => {
    try {
      const sheetData = {
        ...newSheet,
        supervisor_id: user.id,
        unit_id: user.unit_id
      };

      const response = await fetch('http://localhost:8000/api/supervisor-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sheetData)
      });

      if (response.ok) {
        alert('✅ داده با موفقیت ذخیره شد');
        setShowUploadModal(false);
        setNewSheet({
          title: '',
          description: '',
          data_type: 'datasheet',
          file_url: '',
          is_shared: true,
          shared_with: []
        });
        loadDataSheets();
      }
    } catch (error) {
      console.error('خطا در ذخیره داده:', error);
      alert('❌ خطا در ذخیره داده');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // در اینجا منطق آپلود فایل واقعی را پیاده‌سازی کن
    // برای نمونه، فقط نام فایل را نمایش می‌دهیم
    setNewSheet({...newSheet, file_url: file.name});
  };

  const getTypeIcon = (type) => {
    const found = dataTypes.find(t => t.value === type);
    return found ? found.icon : '📄';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fa-IR');
  };

  if (loading) {
    return <div className="loading">در حال بارگذاری داده‌ها...</div>;
  }

  return (
    <div className="data-sheets-container">
      <div className="header">
        <div>
          <h1>📚 مدیریت داده‌های فنی</h1>
          <p className="subtitle">ذخیره و اشتراک دیتاشیت‌ها، دستورالعمل‌ها و نقشه‌ها</p>
        </div>
        <button 
          onClick={() => setShowUploadModal(true)}
          className="btn-upload"
        >
          📤 آپلود داده جدید
        </button>
      </div>

      {/* آمار */}
      <div className="stats-cards">
        <div className="stat-card">
          <div className="stat-icon">📄</div>
          <div className="stat-content">
            <div className="stat-number">
              {sheets.filter(s => s.data_type === 'datasheet').length}
            </div>
            <div className="stat-label">دیتاشیت</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">📖</div>
          <div className="stat-content">
            <div className="stat-number">
              {sheets.filter(s => s.data_type === 'manual').length}
            </div>
            <div className="stat-label">دستورالعمل</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">📐</div>
          <div className="stat-content">
            <div className="stat-number">
              {sheets.filter(s => s.data_type === 'diagram').length}
            </div>
            <div className="stat-label">نقشه</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-number">
              {sheets.filter(s => s.is_shared).length}
            </div>
            <div className="stat-label">اشتراکی</div>
          </div>
        </div>
      </div>

      {/* فیلترها */}
      <div className="filters">
        <select className="filter-select">
          <option value="">همه انواع</option>
          {dataTypes.map(type => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
        
        <select className="filter-select">
          <option value="">همه وضعیت‌ها</option>
          <option value="shared">اشتراکی</option>
          <option value="private">خصوصی</option>
        </select>
        
        <input 
          type="text" 
          placeholder="جستجو در عنوان..." 
          className="search-input"
        />
      </div>

      {/* لیست داده‌ها */}
      <div className="sheets-grid">
        {sheets.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>هنوز داده‌ای ثبت نشده است</h3>
            <p>اولین دیتاشیت یا دستورالعمل خود را آپلود کنید</p>
            <button 
              onClick={() => setShowUploadModal(true)}
              className="btn-primary"
            >
              شروع کنید
            </button>
          </div>
        ) : (
          sheets.map(sheet => (
            <div key={sheet.id} className="sheet-card">
              <div className="sheet-header">
                <div className="sheet-type">
                  <span className="type-icon">{getTypeIcon(sheet.data_type)}</span>
                  <span className="type-label">
                    {dataTypes.find(t => t.value === sheet.data_type)?.label || 'دیتاشیت'}
                  </span>
                </div>
                <div className={`shared-badge ${sheet.is_shared ? 'shared' : 'private'}`}>
                  {sheet.is_shared ? '👥 اشتراکی' : '🔒 خصوصی'}
                </div>
              </div>
              
              <div className="sheet-body">
                <h3 className="sheet-title">{sheet.title}</h3>
                <p className="sheet-description">
                  {sheet.description || 'بدون توضیح'}
                </p>
                
                <div className="sheet-meta">
                  <span className="meta-item">
                    <strong>تاریخ:</strong> {formatDate(sheet.created_at)}
                  </span>
                  <span className="meta-item">
                    <strong>واحد:</strong> {sheet.unit_name || user.unit_name}
                  </span>
                </div>
              </div>
              
              <div className="sheet-footer">
                <button className="btn-view">
                  👁️ مشاهده
                </button>
                <button className="btn-download">
                  ⬇️ دانلود
                </button>
                <button className="btn-share">
                  🔗 اشتراک
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal آپلود */}
      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>📤 آپلود داده جدید</h3>
              <button 
                onClick={() => setShowUploadModal(false)}
                className="close-btn"
              >
                &times;
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>عنوان *</label>
                <input
                  type="text"
                  value={newSheet.title}
                  onChange={(e) => setNewSheet({...newSheet, title: e.target.value})}
                  placeholder="مثال: دیتاشیت پمپ سانتریفیوژ مدل CPK-200"
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>نوع داده *</label>
                <div className="type-selector">
                  {dataTypes.map(type => (
                    <div 
                      key={type.value}
                      className={`type-option ${newSheet.data_type === type.value ? 'selected' : ''}`}
                      onClick={() => setNewSheet({...newSheet, data_type: type.value})}
                    >
                      <span className="option-icon">{type.icon}</span>
                      <span className="option-label">{type.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>توضیحات</label>
                <textarea
                  value={newSheet.description}
                  onChange={(e) => setNewSheet({...newSheet, description: e.target.value})}
                  placeholder="توضیح مختصر درباره داده..."
                  className="form-textarea"
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>آپلود فایل</label>
                <div className="file-upload-area">
                  <input
                    type="file"
                    id="fileUpload"
                    onChange={handleFileUpload}
                    className="file-input"
                  />
                  <label htmlFor="fileUpload" className="file-upload-label">
                    📎 انتخاب فایل
                  </label>
                  {newSheet.file_url && (
                    <span className="file-name">{newSheet.file_url}</span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={newSheet.is_shared}
                    onChange={(e) => setNewSheet({...newSheet, is_shared: e.target.checked})}
                  />
                  <span>اشتراک با اعضای واحد</span>
                </label>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                onClick={() => setShowUploadModal(false)}
                className="btn-cancel"
              >
                انصراف
              </button>
              <button 
                onClick={handleUploadSheet}
                className="btn-save"
                disabled={!newSheet.title}
              >
                ذخیره داده
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataSheets;