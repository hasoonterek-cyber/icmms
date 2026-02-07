// src/components/monitoring/MonitoringDashboard.js
import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, 
         XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function MonitoringDashboard({ equipmentId }) {
  const [dashboard, setDashboard] = useState(null);
  const [sensorData, setSensorData] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const wsRef = useRef(null);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  useEffect(() => {
    if (equipmentId) {
      loadMonitoringData();
      setupWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [equipmentId]);

  const loadMonitoringData = async () => {
    try {
      setLoading(true);
      const data = await api.getMonitoringDashboard(equipmentId);
      setDashboard(data);
      
      // بارگذاری داده‌های سنسور
      const sensors = data.sensors || [];
      const allData = [];
      
      for (const sensor of sensors) {
        const sensorData = await api.getSensorData(sensor.sensor_id, null, null, 100);
        allData.push(...sensorData.map(d => ({
          ...d,
          sensor_type: sensor.sensor_type
        })));
      }
      
      setSensorData(allData);
      
      // بارگذاری هشدارها
      const alerts = await api.getMonitoringAlerts(equipmentId, null, false, 10);
      setActiveAlerts(alerts);
      
    } catch (error) {
      console.error('خطا در بارگذاری داده‌های پایش:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocket = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws/monitoring/${equipmentId}`;
    
    wsRef.current = new WebSocket(wsUrl);
    
    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'monitoring_data') {
        // به‌روزرسانی داده‌های بلادرنگ
        updateRealTimeData(data);
      } else if (data.type === 'monitoring_alert') {
        // دریافت هشدار جدید
        handleNewAlert(data);
      }
    };
    
    wsRef.current.onerror = (error) => {
      console.error('خطا در WebSocket پایش:', error);
    };
  };

  const updateRealTimeData = (data) => {
    setDashboard(prev => ({
      ...prev,
      sensor_data: data.sensor_data,
      power_quality: data.power_quality
    }));
  };

  const handleNewAlert = (alert) => {
    setActiveAlerts(prev => [alert, ...prev]);
    
    // نمایش نوتیفیکیشن
    if (Notification.permission === 'granted') {
      new Notification('هشدار پایش', {
        body: alert.message,
        icon: '/favicon.ico'
      });
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('fa-IR');
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#e74c3c';
      case 'high': return '#e67e22';
      case 'medium': return '#f39c12';
      case 'low': return '#3498db';
      default: return '#95a5a6';
    }
  };

  const renderOverview = () => {
    if (!dashboard) return null;

    return (
      <div style={styles.overviewGrid}>
        {/* سلامت تجهیز */}
        <div style={styles.healthCard}>
          <div style={styles.healthHeader}>
            <h3>❤️ سلامت تجهیز</h3>
            <span style={styles.healthScore}>
              {dashboard.health_score || 0}%
            </span>
          </div>
          
          <div style={styles.healthBar}>
            <div 
              style={{
                ...styles.healthBarFill,
                width: `${dashboard.health_score || 0}%`,
                backgroundColor: dashboard.health_score > 70 ? '#2ecc71' :
                                dashboard.health_score > 40 ? '#f39c12' : '#e74c3c'
              }}
            />
          </div>
          
          <div style={styles.healthRecommendation}>
            {dashboard.ml_analysis?.maintenance_recommendation || 
             'تجهیز در وضعیت نرمال قرار دارد'}
          </div>
        </div>

        {/* سنسورهای فعال */}
        <div style={styles.sensorsCard}>
          <h3>📡 سنسورهای فعال</h3>
          <div style={styles.sensorsGrid}>
            {dashboard.sensors?.map(sensor => (
              <div key={sensor.id} style={styles.sensorItem}>
                <div style={styles.sensorIcon}>
                  {sensor.sensor_type === 'temperature' ? '🌡️' : 
                   sensor.sensor_type === 'vibration' ? '📳' : '🔊'}
                </div>
                <div style={styles.sensorInfo}>
                  <div style={styles.sensorName}>
                    {sensor.sensor_type === 'temperature' ? 'دما' : 
                     sensor.sensor_type === 'vibration' ? 'ارتعاش' : 'صوت'}
                  </div>
                  <div style={styles.sensorValue}>
                    {dashboard.sensor_data?.[sensor.sensor_type]?.value || '--'} 
                    {sensor.sensor_type === 'temperature' ? '°C' : 
                     sensor.sensor_type === 'vibration' ? 'm/s²' : 'dB'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* کیفیت توان */}
        {dashboard.power_quality && (
          <div style={styles.powerQualityCard}>
            <h3>⚡ کیفیت توان</h3>
            <div style={styles.powerQualityGrid}>
              <div style={styles.powerMetric}>
                <div style={styles.metricLabel}>ولتاژ</div>
                <div style={styles.metricValue}>
                  {dashboard.power_quality.voltage?.toFixed(1) || '--'} V
                </div>
              </div>
              
              <div style={styles.powerMetric}>
                <div style={styles.metricLabel}>جریان</div>
                <div style={styles.metricValue}>
                  {dashboard.power_quality.current?.toFixed(1) || '--'} A
                </div>
              </div>
              
              <div style={styles.powerMetric}>
                <div style={styles.metricLabel}>هارمونیک</div>
                <div style={styles.metricValue}>
                  {dashboard.power_quality.total_harmonic_distortion?.toFixed(1) || '--'} %
                </div>
              </div>
              
              <div style={styles.powerMetric}>
                <div style={styles.metricLabel}>امتیاز</div>
                <div style={styles.metricValue}>
                  {dashboard.power_quality.quality_score?.toFixed(0) || '--'} %
                </div>
              </div>
            </div>
          </div>
        )}

        {/* هشدارها */}
        <div style={styles.alertsCard}>
          <div style={styles.alertsHeader}>
            <h3>⚠️ هشدارهای فعال ({activeAlerts.length})</h3>
            {activeAlerts.length > 0 && (
              <button 
                onClick={() => setActiveTab('alerts')}
                style={styles.viewAllButton}
              >
                مشاهده همه
              </button>
            )}
          </div>
          
          {activeAlerts.length === 0 ? (
            <div style={styles.noAlerts}>
              <div style={styles.noAlertsIcon}>✅</div>
              <p>هیچ هشداری وجود ندارد</p>
            </div>
          ) : (
            <div style={styles.alertsList}>
              {activeAlerts.slice(0, 3).map(alert => (
                <div 
                  key={alert.id} 
                  style={{
                    ...styles.alertItem,
                    borderLeftColor: getSeverityColor(alert.severity)
                  }}
                >
                  <div style={styles.alertMessage}>
                    {alert.message}
                  </div>
                  <div style={styles.alertDetails}>
                    <span style={styles.alertTime}>
                      {formatTimestamp(alert.created_at)}
                    </span>
                    <span style={{
                      ...styles.severityBadge,
                      backgroundColor: getSeverityColor(alert.severity)
                    }}>
                      {alert.severity === 'critical' ? 'بحرانی' :
                       alert.severity === 'high' ? 'بالا' :
                       alert.severity === 'medium' ? 'متوسط' : 'پایین'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCharts = () => {
    // آماده‌سازی داده‌ها برای نمودارها
    const temperatureData = sensorData
      .filter(d => d.sensor_type === 'temperature')
      .slice(-20)
      .map(d => ({
        time: formatTimestamp(d.timestamp),
        value: d.value
      }));

    const vibrationData = sensorData
      .filter(d => d.sensor_type === 'vibration')
      .slice(-20)
      .map(d => ({
        time: formatTimestamp(d.timestamp),
        value: d.value
      }));

    return (
      <div style={styles.chartsGrid}>
        <div style={styles.chartCard}>
          <h4>📈 نمودار دما</h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={temperatureData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#e74c3c" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={styles.chartCard}>
          <h4>📊 نمودار ارتعاش</h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={vibrationData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#3498db" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderAlerts = () => (
    <div style={styles.alertsTab}>
      <div style={styles.alertsHeaderFull}>
        <h2>⚠️ هشدارهای پایش</h2>
        <div style={styles.alertsStats}>
          <span style={styles.statItem}>
            کل: {activeAlerts.length}
          </span>
          <span style={styles.statItem}>
            بحرانی: {activeAlerts.filter(a => a.severity === 'critical').length}
          </span>
          <span style={styles.statItem}>
            تایید نشده: {activeAlerts.filter(a => !a.acknowledged).length}
          </span>
        </div>
      </div>

      <div style={styles.alertsTable}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.tableHeader}>زمان</th>
              <th style={styles.tableHeader}>نوع هشدار</th>
              <th style={styles.tableHeader}>پیام</th>
              <th style={styles.tableHeader}>شدت</th>
              <th style={styles.tableHeader}>وضعیت</th>
              <th style={styles.tableHeader}>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {activeAlerts.map(alert => (
              <tr key={alert.id}>
                <td style={styles.tableCell}>
                  {formatTimestamp(alert.created_at)}
                </td>
                <td style={styles.tableCell}>
                  {alert.alert_type === 'temperature_high' ? 'دمای بالا' :
                   alert.alert_type === 'vibration_high' ? 'ارتعاش بالا' :
                   alert.alert_type === 'anomaly_detected' ? 'آنومالی' :
                   alert.alert_type === 'power_quality' ? 'کیفیت توان' :
                   alert.alert_type === 'cyber_attack' ? 'حمله سایبری' : 'سایر'}
                </td>
                <td style={styles.tableCell}>
                  {alert.message}
                </td>
                <td style={styles.tableCell}>
                  <span style={{
                    ...styles.severityBadge,
                    backgroundColor: getSeverityColor(alert.severity)
                  }}>
                    {alert.severity === 'critical' ? 'بحرانی' :
                     alert.severity === 'high' ? 'بالا' :
                     alert.severity === 'medium' ? 'متوسط' : 'پایین'}
                  </span>
                </td>
                <td style={styles.tableCell}>
                  {alert.acknowledged ? (
                    <span style={styles.statusBadgeSuccess}>✅ تایید شده</span>
                  ) : (
                    <span style={styles.statusBadgeWarning}>⏳ در انتظار</span>
                  )}
                </td>
                <td style={styles.tableCell}>
                  <div style={styles.alertActions}>
                    {!alert.acknowledged && (
                      <button 
                        onClick={() => handleAcknowledgeAlert(alert.id)}
                        style={styles.acknowledgeButton}
                      >
                        تایید خواندن
                      </button>
                    )}
                    <button 
                      onClick={() => handleViewAlertDetails(alert)}
                      style={styles.viewButton}
                    >
                      جزئیات
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const handleAcknowledgeAlert = async (alertId) => {
    try {
      await api.acknowledgeAlert(alertId, user.id);
      setActiveAlerts(prev => 
        prev.map(alert => 
          alert.id === alertId 
            ? { ...alert, acknowledged: true, acknowledged_by_name: user.full_name }
            : alert
        )
      );
    } catch (error) {
      console.error('خطا در تایید هشدار:', error);
    }
  };

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.spinner}></div>
        <p>در حال بارگذاری داده‌های پایش...</p>
      </div>
    );
  }

  if (!equipmentId) {
    return (
      <div style={styles.emptyState}>
        <p>لطفا یک تجهیز را برای پایش انتخاب کنید</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2>📊 پایش هوشمند تجهیز</h2>
        <div style={styles.tabs}>
          <button
            style={{...styles.tab, ...(activeTab === 'overview' && styles.activeTab)}}
            onClick={() => setActiveTab('overview')}
          >
            📈 نمای کلی
          </button>
          <button
            style={{...styles.tab, ...(activeTab === 'charts' && styles.activeTab)}}
            onClick={() => setActiveTab('charts')}
          >
            📊 نمودارها
          </button>
          <button
            style={{...styles.tab, ...(activeTab === 'alerts' && styles.activeTab)}}
            onClick={() => setActiveTab('alerts')}
          >
            ⚠️ هشدارها
          </button>
          <button
            style={{...styles.tab, ...(activeTab === 'apf' && styles.activeTab)}}
            onClick={() => setActiveTab('apf')}
          >
            ⚡ فیلتر توان
          </button>
        </div>
      </div>

      <div style={styles.content}>
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'charts' && renderCharts()}
        {activeTab === 'alerts' && renderAlerts()}
        {activeTab === 'apf' && renderAPFControl()}
      </div>

      <div style={styles.footer}>
        <button 
          onClick={loadMonitoringData}
          style={styles.refreshButton}
        >
          🔄 به‌روزرسانی
        </button>
        <span style={styles.lastUpdate}>
          آخرین به‌روزرسانی: {new Date().toLocaleTimeString('fa-IR')}
        </span>
      </div>
    </div>
  );
}

const styles = {
  container: {
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    overflow: 'hidden',
    height: '100%',
    display: 'flex',
    flexDirection: 'column'
  },
  header: {
    padding: '20px',
    borderBottom: '1px solid #eee',
    background: '#f8f9fa'
  },
  tabs: {
    display: 'flex',
    gap: '10px',
    marginTop: '15px',
    overflowX: 'auto'
  },
  tab: {
    padding: '8px 16px',
    border: 'none',
    background: '#e9ecef',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '14px',
    whiteSpace: 'nowrap',
    transition: 'all 0.3s'
  },
  activeTab: {
    background: '#9b59b6',
    color: 'white'
  },
  content: {
    flex: 1,
    padding: '20px',
    overflowY: 'auto'
  },
  overviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '20px'
  },
  healthCard: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '20px',
    borderRadius: '10px'
  },
  healthHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px'
  },
  healthScore: {
    fontSize: '36px',
    fontWeight: 'bold'
  },
  healthBar: {
    height: '10px',
    background: 'rgba(255,255,255,0.3)',
    borderRadius: '5px',
    marginBottom: '15px',
    overflow: 'hidden'
  },
  healthBarFill: {
    height: '100%',
    borderRadius: '5px',
    transition: 'width 0.3s'
  },
  healthRecommendation: {
    fontSize: '14px',
    opacity: '0.9'
  },
  sensorsCard: {
    background: '#fff',
    border: '1px solid #eee',
    borderRadius: '10px',
    padding: '20px'
  },
  sensorsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: '15px',
    marginTop: '15px'
  },
  sensorItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    padding: '10px',
    background: '#f8f9fa',
    borderRadius: '8px'
  },
  sensorIcon: {
    fontSize: '24px'
  },
  sensorInfo: {
    flex: 1
  },
  sensorName: {
    fontSize: '12px',
    color: '#666'
  },
  sensorValue: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  powerQualityCard: {
    background: '#fff',
    border: '1px solid #eee',
    borderRadius: '10px',
    padding: '20px'
  },
  powerQualityGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '15px',
    marginTop: '15px'
  },
  powerMetric: {
    textAlign: 'center',
    padding: '10px',
    background: '#f8f9fa',
    borderRadius: '8px'
  },
  metricLabel: {
    fontSize: '12px',
    color: '#666',
    marginBottom: '5px'
  },
  metricValue: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  alertsCard: {
    background: '#fff',
    border: '1px solid #eee',
    borderRadius: '10px',
    padding: '20px'
  },
  alertsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px'
  },
  viewAllButton: {
    padding: '6px 12px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  noAlerts: {
    textAlign: 'center',
    padding: '20px'
  },
  noAlertsIcon: {
    fontSize: '36px',
    marginBottom: '10px'
  },
  alertsList: {
    maxHeight: '200px',
    overflowY: 'auto'
  },
  alertItem: {
    padding: '10px',
    borderLeft: '3px solid #3498db',
    background: '#f8f9fa',
    borderRadius: '4px',
    marginBottom: '10px'
  },
  alertMessage: {
    fontSize: '14px',
    marginBottom: '5px'
  },
  alertDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#666'
  },
  alertTime: {
    fontFamily: 'monospace'
  },
  severityBadge: {
    padding: '2px 8px',
    borderRadius: '10px',
    color: 'white',
    fontSize: '11px',
    fontWeight: 'bold'
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
    gap: '20px'
  },
  chartCard: {
    background: '#fff',
    border: '1px solid #eee',
    borderRadius: '10px',
    padding: '20px'
  },
  alertsTab: {
    animation: 'fadeIn 0.3s'
  },
  alertsHeaderFull: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  alertsStats: {
    display: 'flex',
    gap: '15px'
  },
  statItem: {
    padding: '8px 16px',
    background: '#f8f9fa',
    borderRadius: '20px',
    fontSize: '14px'
  },
  alertsTable: {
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
  statusBadgeSuccess: {
    padding: '4px 8px',
    background: '#2ecc71',
    color: 'white',
    borderRadius: '4px',
    fontSize: '12px'
  },
  statusBadgeWarning: {
    padding: '4px 8px',
    background: '#f39c12',
    color: 'white',
    borderRadius: '4px',
    fontSize: '12px'
  },
  alertActions: {
    display: 'flex',
    gap: '8px'
  },
  acknowledgeButton: {
    padding: '6px 12px',
    background: '#2ecc71',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '300px'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #f3f3f3',
    borderTop: '4px solid #3498db',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '20px'
  },
  footer: {
    padding: '15px 20px',
    borderTop: '1px solid #eee',
    background: '#f8f9fa',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  refreshButton: {
    padding: '8px 16px',
    background: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  lastUpdate: {
    fontSize: '12px',
    color: '#666'
  }
};

// CSS animations
const css = `
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
`;

export default MonitoringDashboard;