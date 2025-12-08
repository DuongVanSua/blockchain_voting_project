import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useElectionManagement } from '../../hooks/useElectionManagement';
import { useKYCWorkflow } from '../../hooks/useKYCWorkflow';
import { useAppStore } from '../../store/useAppStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import useWallet from '../../hooks/useWallet';
import ElectionCard from '../../components/features/voter/ElectionCard';
import VoteHistory from '../../components/features/voter/VoteHistory';
import NotificationCenter from '../../components/features/voter/NotificationCenter';
import ElectionTimeline from '../../components/features/voter/ElectionTimeline';
import EmptyState from '../../components/common/EmptyState';
import Skeleton from '../../components/common/Skeleton';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import Badge from '../../components/common/Badge';
import './VoterDashboard.css';

const VoterDashboard = () => {
  const { allElections = [], isLoadingElections = false } = useElectionManagement();
  const { kycStatus = 'NONE' } = useKYCWorkflow();
  const { user, getVoteHistory } = useAppStore();
  const { addNotification, unreadCount } = useNotificationStore();
  const wallet = useWallet();
  // Check both MetaMask connection and wallet from store
  const isConnected = wallet?.isConnected || (user?.wallet?.address && user?.wallet?.status === 'connected') || false;
  const [stats, setStats] = useState({
    totalElections: 0,
    votedCount: 0,
    liveElections: 0,
    upcomingElections: 0,
  });
  const [showVoteHistory, setShowVoteHistory] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  // Get vote history
  const voteHistory = useMemo(() => {
    return getVoteHistory() || [];
  }, [getVoteHistory]);

  // Separate elections by status - MUST BE BEFORE recommendations
  const upcomingElections = useMemo(() => {
    if (!allElections) return [];
    const now = new Date().getTime() / 1000;
    return allElections.filter(election => {
      const startTime = election.startTime || 0;
      return now < startTime;
    });
  }, [allElections]);

  const liveElections = useMemo(() => {
    if (!allElections) return [];
    const now = new Date().getTime() / 1000;
    return allElections.filter(election => {
      const startTime = election.startTime || 0;
      const endTime = election.endTime || 0;
      return now >= startTime && now <= endTime;
    });
  }, [allElections]);

  // Generate personalized recommendations
  const recommendations = useMemo(() => {
    const recs = [];

    // Recommend based on user preferences and history
    if (liveElections.length > 0 && voteHistory.length === 0) {
      recs.push({
        id: 'vote-now',
        type: 'vote',
        title: 'Bỏ phiếu ngay!',
        message: `Có ${liveElections.length} cuộc bầu cử đang diễn ra. Hãy tham gia bỏ phiếu!`,
        priority: 'high',
        actionUrl: `/voter/vote/${liveElections[0].electionAddress || liveElections[0].address}`,
        actionLabel: 'Bỏ phiếu ngay',
      });
    }

    if (upcomingElections.length > 0) {
      const nextElection = upcomingElections[0];
      const startTime = (nextElection.startTime || 0) * 1000;
      const daysUntil = Math.floor((startTime - Date.now()) / (1000 * 60 * 60 * 24));
      
      if (daysUntil <= 7 && daysUntil > 0) {
        recs.push({
          id: 'upcoming-soon',
          type: 'election',
          title: 'Cuộc bầu cử sắp diễn ra',
          message: `${nextElection.title || nextElection.name} sẽ bắt đầu trong ${daysUntil} ngày`,
          priority: 'medium',
          actionUrl: `/voter/results?election=${nextElection.electionAddress || nextElection.address}`,
          actionLabel: 'Xem chi tiết',
        });
      }
    }

    if (kycStatus === 'PENDING') {
      recs.push({
        id: 'kyc-pending',
        type: 'kyc',
        title: 'KYC đang chờ duyệt',
        message: 'Hồ sơ KYC của bạn đang được xét duyệt. Vui lòng chờ thông báo.',
        priority: 'medium',
        actionUrl: '/voter/kyc',
        actionLabel: 'Xem trạng thái',
      });
    }

    if (!isConnected && kycStatus === 'APPROVED') {
      recs.push({
        id: 'connect-wallet',
        type: 'kyc',
        title: 'Kết nối ví để bỏ phiếu',
        message: 'Bạn đã được phê duyệt KYC. Hãy kết nối ví để tham gia bỏ phiếu.',
        priority: 'high',
        actionUrl: '/auth/wallet-onboarding',
        actionLabel: 'Kết nối ví',
      });
    }

    return recs.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }, [liveElections, upcomingElections, voteHistory.length, kycStatus, isConnected]);

  // Generate notifications for elections (only once per election)
  useEffect(() => {
    if (!allElections || allElections.length === 0) return;

    const { notifications } = useNotificationStore.getState();
    const now = Date.now();
    
    allElections.forEach((election) => {
      const electionId = election.electionAddress || election.address;
      if (!electionId) return;

      const startTime = (election.startTime || 0) * 1000;
      const endTime = (election.endTime || 0) * 1000;
      const oneDayBefore = startTime - 86400000; // 1 day in ms

      // Check if notification already exists
      const hasUpcomingNotification = notifications.some(
        (n) => n.actionUrl?.includes(electionId) && n.type === 'election'
      );
      const hasLiveNotification = notifications.some(
        (n) => n.actionUrl?.includes(electionId) && n.type === 'vote'
      );

      // Check if election starts in 1 day
      if (now >= oneDayBefore && now < startTime && !hasUpcomingNotification) {
        addNotification({
          type: 'election',
          title: 'Cuộc bầu cử sắp bắt đầu',
          message: `${election.title || election.name} sẽ bắt đầu vào ngày mai`,
          actionUrl: `/voter/results?election=${electionId}`,
          actionLabel: 'Xem chi tiết',
        });
      }

      // Check if election is live
      if (now >= startTime && now <= endTime && !hasLiveNotification) {
        const hasVoted = voteHistory.some(
          (vote) => vote.electionAddress === electionId
        );
        if (!hasVoted) {
          addNotification({
            type: 'vote',
            title: 'Cuộc bầu cử đang diễn ra',
            message: `${election.title || election.name} đang diễn ra. Hãy tham gia bỏ phiếu!`,
            actionUrl: `/voter/vote/${electionId}`,
            actionLabel: 'Bỏ phiếu ngay',
          });
        }
      }
    });
    // Only run when elections change, not on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allElections.length, voteHistory.length]);

  // Calculate stats
  useEffect(() => {
    if (!allElections) return;
    
    const now = new Date().getTime() / 1000;
    const live = allElections.filter(e => {
      const start = e.startTime || 0;
      const end = e.endTime || 0;
      return now >= start && now <= end;
    }).length;
    
    const upcoming = allElections.filter(e => {
      const start = e.startTime || 0;
      return now < start;
    }).length;

    // Get actual voted count from voting history
    const voted = voteHistory.length;

    setStats({
      totalElections: allElections.length,
      votedCount: voted,
      liveElections: live,
      upcomingElections: upcoming,
    });
  }, [allElections, voteHistory.length]);

  // Find active elections that haven't been voted on
  const activeElections = useMemo(() => {
    if (!allElections || allElections.length === 0) return [];
    const now = new Date().getTime() / 1000;
    return allElections.filter(election => {
      const startTime = election.startTime || 0;
      const endTime = election.endTime || 0;
      return now >= startTime && now <= endTime;
    });
  }, [allElections]);

  const closedElections = useMemo(() => {
    if (!allElections) return [];
    const now = new Date().getTime() / 1000;
    return allElections.filter(election => {
      const endTime = election.endTime || 0;
      return now > endTime;
    });
  }, [allElections]);

  // Get first active election for banner
  const firstActiveElection = activeElections[0];

  // Early return AFTER all hooks
  if (isLoadingElections) {
    return (
      <div className="voter-dashboard">
        <div className="dashboard-loading">
          <Skeleton width="100%" height="200px" />
          <Skeleton width="100%" height="300px" />
          <Skeleton width="100%" height="300px" />
        </div>
      </div>
    );
  }

  return (
    <div className="voter-dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <div>
            <h1>Dashboard Cử tri</h1>
            <p className="dashboard-subtitle">
              Xin chào, {user?.name || 'Cử tri'}! Quản lý và tham gia các cuộc bầu cử
            </p>
          </div>
          <div className="header-actions">
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="small"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                Thông báo
                {unreadCount > 0 && (
                  <Badge variant="error" style={{ marginLeft: '8px' }}>
                    {unreadCount}
                  </Badge>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Status Alerts */}
      <div className="dashboard-alerts">
        {!isConnected && (
          <Alert variant="warning" title="Ví chưa kết nối">
            Vui lòng kết nối ví để tham gia bỏ phiếu. 
            <Link to="/auth/wallet-onboarding" style={{ marginLeft: '8px', textDecoration: 'underline' }}>
              Kết nối ngay
            </Link>
          </Alert>
        )}
        {(kycStatus === 'NONE' || kycStatus === 'REJECTED') && (
          <Alert variant="error" title="Chưa hoàn tất KYC">
            Bạn cần hoàn tất xác thực danh tính để tham gia bỏ phiếu.
            <Link to="/voter/kyc" style={{ marginLeft: '8px', textDecoration: 'underline' }}>
              Đăng ký KYC ngay
            </Link>
          </Alert>
        )}
        {kycStatus === 'PENDING' && (
          <Alert variant="warning" title="KYC đang chờ duyệt">
            Hồ sơ KYC của bạn đang được xét duyệt. Vui lòng chờ thông báo.
          </Alert>
        )}
      </div>

      {/* Stats Cards */}
      <div className="dashboard-stats">
        <StatsCard
          title="Tổng cuộc bầu cử"
          value={stats.totalElections}
          icon="total"
          color="#2563eb"
        />
        <StatsCard
          title="Đã bỏ phiếu"
          value={stats.votedCount}
          icon="voted"
          color="#10b981"
        />
        <StatsCard
          title="Đang diễn ra"
          value={stats.liveElections}
          icon="live"
          color="#f59e0b"
        />
        <StatsCard
          title="Sắp diễn ra"
          value={stats.upcomingElections}
          icon="upcoming"
          color="#8b5cf6"
        />
      </div>

      {/* Notification Center */}
      {showNotifications && (
        <section className="dashboard-section">
          <div className="section-header-with-toggle">
            <h2 className="section-title">Thông báo</h2>
            <Button
              variant="outline"
              size="small"
              onClick={() => setShowNotifications(false)}
            >
              Đóng
            </Button>
          </div>
          <NotificationCenter maxItems={10} />
        </section>
      )}

      {/* Personalized Recommendations */}
      {recommendations.length > 0 && (
        <section className="dashboard-section">
          <h2 className="section-title">Gợi ý cho bạn</h2>
          <div className="recommendations-grid">
            {recommendations.map((rec) => (
              <Card key={rec.id} className={`recommendation-card ${rec.priority}`}>
                <div className="recommendation-icon"></div>
                <div className="recommendation-content">
                  <h4>{rec.title}</h4>
                  <p>{rec.message}</p>
                  {rec.actionUrl && (
                    <Link to={rec.actionUrl}>
                      <Button variant="primary" size="small">
                        {rec.actionLabel}
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Election Timeline */}
      <section className="dashboard-section">
        <div className="section-header-with-toggle">
          <h2 className="section-title">Lịch trình Bầu cử</h2>
          <Button
            variant="outline"
            size="small"
            onClick={() => setShowTimeline(!showTimeline)}
          >
            {showTimeline ? 'Ẩn' : 'Hiện'} timeline
          </Button>
        </div>
        {showTimeline && (
          <ElectionTimeline elections={allElections} />
        )}
      </section>

      {/* Quick Actions */}
      <div className="dashboard-quick-actions">
        <h2 className="section-title">Thao tác nhanh</h2>
        <div className="quick-actions-grid">
          <QuickActionCard
            title="Xác thực danh tính"
            description={kycStatus === 'APPROVED' ? 'Đã xác thực' : 'Hoàn tất KYC để tham gia bỏ phiếu'}
            icon=""
            link="/voter/kyc"
            variant={kycStatus === 'APPROVED' ? 'success' : 'primary'}
            disabled={kycStatus === 'APPROVED'}
          />
          <QuickActionCard
            title="Kết nối ví"
            description={isConnected ? 'Ví đã kết nối' : 'Kết nối ví blockchain để bỏ phiếu'}
            icon=""
            link="/auth/wallet-onboarding"
            variant={isConnected ? 'success' : 'primary'}
            disabled={isConnected}
          />
          <QuickActionCard
            title="Xem kết quả"
            description="Xem kết quả các cuộc bầu cử đã kết thúc"
            icon=""
            link="/voter/results"
            variant="outline"
          />
        </div>
      </div>

      {/* Banner for active election */}
      {firstActiveElection && (
        <ActiveElectionBanner election={firstActiveElection} />
      )}

      {/* Live Elections */}
      {liveElections.length > 0 && (
        <section className="dashboard-section">
          <h2 className="section-title">Cuộc bầu cử đang diễn ra</h2>
          <div className="elections-grid">
            {liveElections.map((election) => (
              <ElectionCard 
                key={election.electionId || election.address} 
                election={election}
                hasVoted={voteHistory.some(
                  (vote) => (vote.electionAddress || vote.electionId) === (election.electionAddress || election.address)
                )}
              />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Elections */}
      {upcomingElections.length > 0 && (
        <section className="dashboard-section">
          <h2 className="section-title">Cuộc bầu cử sắp diễn ra</h2>
          <div className="elections-grid">
            {upcomingElections.map((election) => (
              <ElectionCard 
                key={election.electionId || election.address} 
                election={election}
              />
            ))}
          </div>
        </section>
      )}

      {/* Closed Elections */}
      {closedElections.length > 0 && (
        <section className="dashboard-section">
          <h2 className="section-title">Cuộc bầu cử đã kết thúc</h2>
          <div className="elections-grid">
            {closedElections.map((election) => (
              <ElectionCard 
                key={election.electionId || election.address} 
                election={election}
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty State */}
      {allElections.length === 0 && (
        <EmptyState
          title="Chưa có cuộc bầu cử nào"
          description="Hiện tại chưa có cuộc bầu cử nào được tạo. Vui lòng quay lại sau."
        />
      )}

      {/* Vote History Section */}
      <section className="dashboard-section">
        <div className="section-header-with-toggle">
          <h2 className="section-title">Lịch sử Bỏ phiếu</h2>
          <div className="section-actions">
            <Badge variant="info">{voteHistory.length} phiếu</Badge>
            <Button
              variant="outline"
              size="small"
              onClick={() => setShowVoteHistory(!showVoteHistory)}
            >
              {showVoteHistory ? 'Ẩn' : 'Hiện'} lịch sử
            </Button>
          </div>
        </div>
        {showVoteHistory && (
          <VoteHistory votes={voteHistory} />
        )}
      </section>
    </div>
  );
};

// Stats Card Component
const StatsCard = ({ title, value, icon, color }) => {
  const getIcon = () => {
    switch (icon) {
      case 'total':
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
            <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>
          </svg>
        );
      case 'voted':
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        );
      case 'live':
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
        );
      case 'upcoming':
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
            <path d="M14 14h.01M10 14h.01M16 18h.01M10 18h.01"/>
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <Card className="stats-card">
      <div className="stats-card-content">
        <div className="stats-icon" style={{ backgroundColor: `${color}15`, color }}>
          {getIcon()}
        </div>
        <div className="stats-info">
          <div className="stats-value" style={{ color }}>
            {value}
          </div>
          <div className="stats-title">{title}</div>
        </div>
      </div>
    </Card>
  );
};

// Quick Action Card Component
const QuickActionCard = ({ title, description, icon, link, disabled }) => {
  return (
    <Card className={`quick-action-card ${disabled ? 'disabled' : ''}`}>
      <Link to={link} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="quick-action-content">
          <div className="quick-action-icon">{icon}</div>
          <div className="quick-action-info">
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
          {!disabled && (
            <div className="quick-action-arrow">→</div>
          )}
        </div>
      </Link>
    </Card>
  );
};

StatsCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.number.isRequired,
  icon: PropTypes.string.isRequired,
  color: PropTypes.string.isRequired,
};

QuickActionCard.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  icon: PropTypes.string.isRequired,
  link: PropTypes.string.isRequired,
  variant: PropTypes.string,
  disabled: PropTypes.bool,
};

// Active Election Banner Component
const ActiveElectionBanner = ({ election }) => {
  const now = new Date();
  const endTime = new Date((election.endTime || 0) * 1000);
  const timeRemaining = endTime - now;

  const formatTimeRemaining = () => {
    if (timeRemaining <= 0) return 'Đã kết thúc';
    const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days} ngày ${hours} giờ`;
    if (hours > 0) return `${hours} giờ ${minutes} phút`;
    return `${minutes} phút`;
  };

  return (
    <Card className="active-election-banner">
      <div className="banner-content">
        <div className="banner-icon"></div>
        <div className="banner-text">
          <h3>Cuộc bầu cử đang diễn ra!</h3>
          <p>{election.title || election.name}</p>
          <p className="banner-countdown">Còn lại: {formatTimeRemaining()}</p>
        </div>
        <div className="banner-action">
          <Button 
            variant="primary" 
            size="large"
            onClick={() => {
              const address = election.electionAddress || election.address;
              if (address) {
                window.location.href = `/voter/vote/${address}`;
              }
            }}
          >
            Bỏ phiếu ngay
          </Button>
        </div>
      </div>
    </Card>
  );
};

ActiveElectionBanner.propTypes = {
  election: PropTypes.shape({
    title: PropTypes.string,
    name: PropTypes.string,
    endTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    electionAddress: PropTypes.string,
    address: PropTypes.string,
  }).isRequired,
};

export default VoterDashboard;
