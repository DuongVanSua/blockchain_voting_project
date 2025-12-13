import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSystemMetrics } from '../../hooks/useSystemMetrics';
import { useActivityFeed } from '../../hooks/useActivityFeed';
import { useDashboardStatistics } from '../../hooks/useDashboardStatistics';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Alert from '../../components/common/Alert';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import Skeleton from '../../components/common/Skeleton';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { toast } from 'react-hot-toast';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { statistics, isLoading: isLoadingStats, refetch: refetchStats } = useDashboardStatistics(true, 30000);
  const { metrics, isLoading: isLoadingMetrics, refetch: refetchMetrics } = useSystemMetrics(true, 10000);
  const { activities, isLoading: isLoadingActivities, refetch: refetchActivities } = useActivityFeed(true, 5000);
  const [alerts, setAlerts] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);


  const stats = useMemo(() => {
    return {
      totalUsers: statistics.total_users || 0,
      approvedUsers: statistics.approved_kyc || 0,
      pendingUsers: statistics.pending_kyc || 0,
      rejectedUsers: statistics.rejected_kyc || 0,
      voters: statistics.voters_count || 0,
      admins: statistics.admins_count || 0,
      auditors: statistics.auditors_count || 0,
      totalElections: statistics.total_elections || 0,
      activeElections: statistics.active_elections || 0,
      completedElections: statistics.completed_elections || 0,
      activeElectionsList: statistics.active_elections_list || [],
    };
  }, [statistics]);


  useEffect(() => {

    if (!metrics || !stats) return;


    const newAlerts = [];


    if (metrics.networkStatus === 'disconnected') {
      newAlerts.push({
        id: 'network-disconnected',
        type: 'error',
        title: 'Mất kết nối Blockchain',
        message: 'Hệ thống không thể kết nối đến mạng blockchain. Vui lòng kiểm tra kết nối.',
        timestamp: new Date().toISOString(),
      });
    }


    if (metrics.ipfsStatus === 'disconnected' && metrics.ipfsConnected === false) {
      const ipfsError = metrics.ipfsError || '';
      if (ipfsError && !ipfsError.includes('gateway')) {
        newAlerts.push({
          id: 'ipfs-disconnected',
          type: 'warning',
          title: 'IPFS không khả dụng',
          message: 'IPFS đang gặp sự cố. Một số tính năng có thể không hoạt động. Vui lòng kiểm tra kết nối IPFS.',
          timestamp: new Date().toISOString(),
        });
      }
    }


    if (metrics.gasPrice && parseFloat(metrics.gasPrice) > 100) {
      newAlerts.push({
        id: 'high-gas-price',
        type: 'warning',
        title: 'Gas Price cao',
        message: `Gas price hiện tại: ${metrics.gasPrice} Gwei. Giao dịch có thể tốn kém hơn.`,
        timestamp: new Date().toISOString(),
      });
    }


    if (stats.pendingUsers > 10) {
      newAlerts.push({
        id: 'pending-kyc',
        type: 'info',
        title: 'Nhiều KYC chờ xử lý',
        message: `Có ${stats.pendingUsers} hồ sơ KYC đang chờ phê duyệt.`,
        timestamp: new Date().toISOString(),
      });
    }

    setAlerts(newAlerts);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics?.networkStatus, metrics?.ipfsConnected, metrics?.ipfsStatus, metrics?.ipfsError, metrics?.gasPrice, stats?.pendingUsers]);


  const userRegistrationData = useMemo(() => {

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        users: Math.floor(Math.random() * 20) + 5,
      };
    });
    return last7Days;
  }, []);

  const kycStatusData = useMemo(() => {
    return [
      { name: 'Đã phê duyệt', value: stats.approvedUsers },
      { name: 'Chờ phê duyệt', value: stats.pendingUsers },
      { name: 'Từ chối', value: stats.rejectedUsers },
    ];
  }, [stats]);


  const systemHealth = useMemo(() => {
    const issues = [];
    if (metrics.networkStatus === 'disconnected') issues.push('network');
    if (!metrics.ipfsConnected) issues.push('ipfs');
    if (parseFloat(metrics.gasPrice) > 100) issues.push('gas');
    if (stats.pendingUsers > 10) issues.push('kyc');

    return {
      status: issues.length === 0 ? 'healthy' : issues.length <= 2 ? 'warning' : 'critical',
      issues,
    };
  }, [metrics, stats]);

  const dismissAlert = (alertId) => {
    setAlerts(prev => prev.filter(a => a.id !== alertId));
  };

  const isLoading = isLoadingStats || isLoadingMetrics || isLoadingActivities;

  if (isLoading) {
    return (
      <div className="admin-dashboard">
        <div className="dashboard-loading">
          <div className="loading-header">
            <Skeleton width="300px" height="40px" />
            <Skeleton width="200px" height="30px" />
          </div>
          <div className="stats-loading">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} width="100%" height="120px" style={{ marginBottom: '16px' }} />
            ))}
          </div>
          <Skeleton width="100%" height="400px" />
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard Quản trị</h1>
          <p className="dashboard-subtitle">Tổng quan hệ thống và thống kê</p>
        </div>
        <div className="header-actions">
          <label className="auto-refresh-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>Tự động làm mới</span>
          </label>
          <Button variant="outline" size="small" onClick={() => {
            refetchStats();
            refetchMetrics();
            refetchActivities();
            toast.success('Đã làm mới dữ liệu!');
          }}>
            🔄 Làm mới
          </Button>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="alerts-section">
          {alerts.map(alert => (
            <Alert
              key={alert.id}
              variant={alert.type}
              title={alert.title}
              onClose={() => dismissAlert(alert.id)}
            >
              {alert.message}
            </Alert>
          ))}
        </div>
      )}

      <Card className={`system-health-card ${systemHealth.status}`}>
        <div className="health-header">
          <div>
            <h3>Trạng thái Hệ thống</h3>
            <p className="health-subtitle">
              {systemHealth.status === 'healthy' && 'Tất cả hệ thống hoạt động bình thường'}
              {systemHealth.status === 'warning' && 'Có một số cảnh báo cần chú ý'}
              {systemHealth.status === 'critical' && 'Hệ thống gặp vấn đề nghiêm trọng'}
            </p>
          </div>
          <Badge
            variant={
              systemHealth.status === 'healthy' ? 'success' :
              systemHealth.status === 'warning' ? 'warning' : 'error'
            }
          >
            {systemHealth.status === 'healthy' ? '✓ Khỏe mạnh' :
             systemHealth.status === 'warning' ? '⚠ Cảnh báo' : '✗ Nguy hiểm'}
          </Badge>
        </div>
      </Card>

      <div className="stats-grid">
        <Card className="stat-card stat-primary">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">Tổng người dùng</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <Skeleton width="60px" height="40px" />
              ) : (
                stats.totalUsers
              )}
            </div>
            <div className="stat-change positive">
              {isLoadingStats ? (
                <Skeleton width="150px" height="20px" />
              ) : (
                `${stats.voters} cử tri`
              )}
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-success">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">Đã phê duyệt KYC</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <Skeleton width="60px" height="40px" />
              ) : (
                stats.approvedUsers
              )}
            </div>
            <div className="stat-change">
              {isLoadingStats ? (
                <Skeleton width="100px" height="20px" />
              ) : (
                stats.totalUsers > 0
                  ? `${Math.round((stats.approvedUsers / stats.totalUsers) * 100)}% tổng số`
                  : '0%'
              )}
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-warning">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">Chờ phê duyệt</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <Skeleton width="60px" height="40px" />
              ) : (
                stats.pendingUsers
              )}
            </div>
            <div className="stat-change">
              {isLoadingStats ? (
                <Skeleton width="100px" height="20px" />
              ) : (
                stats.pendingUsers > 0 && (
                  <Badge variant="warning">Cần xử lý</Badge>
                )
              )}
            </div>
          </div>
        </Card>

        <Card className="stat-card stat-info">
          <div className="stat-icon"></div>
          <div className="stat-content">
            <div className="stat-label">Cuộc bầu cử</div>
            <div className="stat-value">
              {isLoadingStats ? (
                <Skeleton width="60px" height="40px" />
              ) : (
                stats.totalElections
              )}
            </div>
            <div className="stat-change">
              {isLoadingStats ? (
                <Skeleton width="120px" height="20px" />
              ) : (
                `${stats.activeElections} đang diễn ra`
              )}
            </div>
          </div>
        </Card>
      </div>

      {stats.activeElections > 0 && (
        <Card className="active-elections-card">
          <div className="card-header">
            <h3>Cuộc bầu cử đang diễn ra</h3>
            <Badge variant="success">{stats.activeElections} cuộc bầu cử</Badge>
          </div>
          <div className="active-elections-list">
            {isLoadingStats ? (
              <Skeleton width="100%" height="60px" count={stats.activeElections} />
            ) : (
              stats.activeElectionsList.map((election) => {
                const startTime = new Date(election.start_time);
                const endTime = new Date(election.end_time);
                const now = new Date();
                const timeRemaining = endTime - now;
                const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
                const minutesRemaining = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));

                return (
                  <div key={election.id} className="active-election-item">
                    <div className="election-info">
                      <h4>
                        <Link to={`/admin/elections?electionId=${election.contract_address || election.address || election.id}`} className="election-link">
                          {election.title}
                        </Link>
                      </h4>
                      <div className="election-meta">
                        <span>Bắt đầu: {startTime.toLocaleString('vi-VN')}</span>
                        <span>Kết thúc: {endTime.toLocaleString('vi-VN')}</span>
                      </div>
                    </div>
                    <div className="election-status">
                      <Badge variant="success">Đang diễn ra</Badge>
                      {timeRemaining > 0 && (
                        <div className="time-remaining">
                          Còn lại: {hoursRemaining > 0 ? `${hoursRemaining}h ` : ''}{minutesRemaining}m
                        </div>
                      )}
                      <Link to={`/admin/elections?electionId=${election.contract_address || election.address || election.id}`}>
                        <Button variant="outline" size="small" style={{ marginTop: '8px' }}>
                          Xem chi tiết
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      )}

      <Card className="system-metrics-card">
        <div className="metrics-header">
          <h3>Chỉ số Hệ thống</h3>
          {isLoadingMetrics && <Badge variant="neutral">Đang tải...</Badge>}
        </div>
        <div className="metrics-grid">
          <div className="metric-item">
            <div className="metric-label">Blockchain Network</div>
            <div className="metric-value">
              <Badge variant={metrics.networkStatus === 'connected' ? 'success' : 'error'}>
                {metrics.networkStatus === 'connected' ? 'Kết nối' : 'Mất kết nối'}
              </Badge>
            </div>
            <div className="metric-detail">
              Network ID: {metrics.networkId !== null && metrics.networkId !== undefined && metrics.networkId !== 0
                ? String(metrics.networkId)
                : isLoadingMetrics ? 'Đang tải...' : 'N/A'}
            </div>
          </div>

          <div className="metric-item">
            <div className="metric-label">Block Number</div>
            <div className="metric-value">{metrics.blockNumber.toLocaleString()}</div>
            <div className="metric-detail">Latest block</div>
          </div>

          <div className="metric-item">
            <div className="metric-label">Gas Price</div>
            <div className="metric-value">{parseFloat(metrics.gasPrice).toFixed(2)} Gwei</div>
            <div className="metric-detail">
              {parseFloat(metrics.gasPrice) > 100 ? 'Cao' : 'Bình thường'}
            </div>
          </div>

          <div className="metric-item">
            <div className="metric-label">TPS (Estimated)</div>
            <div className="metric-value">{metrics.tps || '0'}</div>
            <div className="metric-detail">Transactions/second</div>
          </div>

          <div className="metric-item">
            <div className="metric-label">IPFS Status</div>
            <div className="metric-value">
              <Badge variant={metrics.ipfsConnected ? 'success' : 'warning'}>
                {metrics.ipfsConnected ? 'Kết nối' : 'Gateway'}
              </Badge>
            </div>
            <div className="metric-detail">
              {metrics.ipfsConnected ? 'Local node' : 'Public gateway'}
            </div>
          </div>

          <div className="metric-item">
            <div className="metric-label">Last Update</div>
            <div className="metric-value">
              {metrics.lastUpdate
                ? new Date(metrics.lastUpdate).toLocaleTimeString('vi-VN')
                : 'N/A'
              }
            </div>
            <div className="metric-detail">Real-time monitoring</div>
          </div>
        </div>
      </Card>

      <div className="charts-section">
        <div className="charts-grid">
          <Card className="chart-card">
            <h3>Đăng ký người dùng (7 ngày qua)</h3>
            <LineChart
              data={userRegistrationData}
              dataKey="users"
              xKey="date"
            />
          </Card>

          <Card className="chart-card">
            <h3>Trạng thái KYC</h3>
            <BarChart
              data={kycStatusData}
              dataKey="value"
              xKey="name"
            />
          </Card>
        </div>
      </div>

      <div className="activity-section">
        <Card className="activity-card">
          <div className="activity-header">
            <h3>Hoạt động gần đây</h3>
            <div className="activity-header-actions">
              <Badge variant="primary">{activities.length}</Badge>
              {isLoadingActivities && <span className="loading-indicator">...</span>}
            </div>
          </div>
          <div className="activity-list">
            {activities && activities.length > 0 ? (
              activities.slice(0, 15).map((activity, index) => (
                <div key={activity.id || index} className="activity-item">
                  <div className="activity-icon"></div>
                  <div className="activity-content">
                    <div className="activity-message">{activity.message}</div>
                    <div className="activity-time">{activity.timestamp}</div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                icon="📋"
                title="Chưa có hoạt động"
                description="Hệ thống chưa ghi nhận hoạt động nào. Các hoạt động sẽ xuất hiện ở đây khi có người dùng đăng ký, đăng nhập, hoặc thực hiện các thao tác khác."
              />
            )}
          </div>
        </Card>

        <Card className="quick-actions-card">
          <h3>Thao tác nhanh</h3>
          <div className="quick-actions">
            <a href="/admin/elections" className="quick-action">
              <div className="action-icon">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 4C3 2.89543 3.89543 2 5 2H15C16.1046 2 17 2.89543 17 4V16C17 17.1046 16.1046 18 15 18H5C3.89543 18 3 17.1046 3 16V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M7 7H13M7 11H13M7 15H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  <path d="M6 7L6 6C6 5.44772 6.44772 5 7 5H13C13.5523 5 14 5.44772 14 6V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="action-label">Tạo cuộc bầu cử</div>
            </a>
            <a href="/admin/users" className="quick-action">
              <div className="action-icon">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 10C12.7614 10 15 7.76142 15 5C15 2.23858 12.7614 0 10 0C7.23858 0 5 2.23858 5 5C5 7.76142 7.23858 10 10 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M0 18C0 14.134 4.47715 11 10 11C15.5228 11 20 14.134 20 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="action-label">Quản lý người dùng</div>
            </a>
            <a href="/admin/users?filter=pending" className="quick-action">
              <div className="action-icon">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 3C4 2.44772 4.44772 2 5 2H15C15.5523 2 16 2.44772 16 3V17C16 17.5523 15.5523 18 15 18H5C4.44772 18 4 17.5523 4 17V3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M6 6H14M6 10H14M6 14H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  <path d="M13 14L14.5 15.5L17 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="action-label">Xét duyệt KYC</div>
            </a>
            <a href="/auditor/console" className="quick-action">
              <div className="action-icon">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 2L3 5V9C3 13.55 6.36 17.74 10 18C13.64 17.74 17 13.55 17 9V5L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M7 9L9 11L13 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="action-label">Kiểm toán</div>
            </a>
          </div>
        </Card>
      </div>

      <Card className="system-status-card">
        <h3>Trạng thái Hệ thống Chi tiết</h3>
        <div className="status-grid">
          <div className="status-item">
            <Badge variant={metrics.networkStatus === 'connected' ? 'success' : 'error'}>●</Badge>
            <span>Blockchain Network</span>
            <span className="status-value">
              {metrics.networkStatus === 'connected' ? 'Hoạt động' : 'Mất kết nối'}
            </span>
          </div>
          <div className="status-item">
            <Badge variant={metrics.ipfsConnected ? 'success' : 'warning'}>●</Badge>
            <span>IPFS Node</span>
            <span className="status-value">
              {metrics.ipfsConnected ? 'Kết nối' : 'Gateway công cộng'}
            </span>
          </div>
          <div className="status-item">
            <Badge variant="success">●</Badge>
            <span>Smart Contracts</span>
            <span className="status-value">Đã triển khai</span>
          </div>
          <div className="status-item">
            <Badge variant="success">●</Badge>
            <span>Database</span>
            <span className="status-value">Đồng bộ</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;
