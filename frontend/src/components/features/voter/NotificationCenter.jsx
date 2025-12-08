import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useNotificationStore } from '../../../store/useNotificationStore';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Badge from '../../common/Badge';
import EmptyState from '../../common/EmptyState';
import './NotificationCenter.css';

const NotificationCenter = ({ maxItems = 10, showAll = false }) => {
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification, 
    clearAll 
  } = useNotificationStore();

  const displayNotifications = showAll ? notifications : notifications.slice(0, maxItems);

  // Helper: Icon Map
  const getNotificationIcon = (type) => {
    const icons = {
      info: 'ℹ️',
      success: '✅',
      warning: '⚠️',
      error: '❌',
      vote: '🗳️',
      election: '📢',
      kyc: '🆔',
    };
    return icons[type] || '🔔';
  };

  // Helper: Color Map
  const getNotificationColor = (type) => {
    const colors = {
      info: '#2563eb',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      vote: '#8b5cf6',
      election: '#06b6d4',
      kyc: '#ec4899',
    };
    return colors[type] || '#6b7280';
  };

  // Helper: Time Format
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    if (days < 7) return `${days} ngày trước`;
    return date.toLocaleDateString('vi-VN');
  };

  return (
    <Card className="notification-center">
      {/* Header */}
      <div className="notification-header">
        <div className="notification-title-group">
          <h3 className="notification-heading">Thông báo</h3>
          {unreadCount > 0 && (
            <Badge variant="error" size="small" className="unread-badge">
              {unreadCount} mới
            </Badge>
          )}
        </div>
        
        <div className="notification-actions">
          {unreadCount > 0 && (
            <Button variant="ghost" size="small" onClick={markAllAsRead}>
              Đã đọc tất cả
            </Button>
          )}
          {notifications.length > 0 && (
            <Button variant="ghost" size="small" onClick={clearAll} className="text-error">
              Xóa hết
            </Button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="notification-list">
        {displayNotifications.length === 0 ? (
          <EmptyState
            icon="🔕"
            title="Không có thông báo"
            description="Bạn sẽ nhận được cập nhật mới tại đây."
          />
        ) : (
          displayNotifications.map((notification) => (
            <div
              key={notification.id}
              className={`notification-item ${!notification.read ? 'unread' : ''}`}
              style={{ borderLeftColor: getNotificationColor(notification.type) }}
              onClick={() => !notification.read && markAsRead(notification.id)}
            >
              <div className="notification-icon-wrapper" style={{ backgroundColor: `${getNotificationColor(notification.type)}15`, color: getNotificationColor(notification.type) }}>
                {getNotificationIcon(notification.type)}
              </div>
              
              <div className="notification-content">
                <div className="notification-top-row">
                  <h4 className="notification-title">{notification.title}</h4>
                  {!notification.read && <span className="unread-dot" />}
                </div>
                
                <p className="notification-message">{notification.message}</p>
                
                <div className="notification-meta">
                  <span className="notification-time">{formatTime(notification.timestamp)}</span>
                  {notification.actionUrl && (
                    <Link
                      to={notification.actionUrl}
                      className="notification-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        markAsRead(notification.id);
                      }}
                    >
                      Xem chi tiết →
                    </Link>
                  )}
                </div>
              </div>

              <button
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteNotification(notification.id);
                }}
                title="Xóa thông báo"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer (View All) */}
      {!showAll && notifications.length > maxItems && (
        <div className="notification-footer">
          <Link to="/voter/notifications" className="view-all-btn">
            Xem tất cả ({notifications.length})
          </Link>
        </div>
      )}
    </Card>
  );
};

NotificationCenter.propTypes = {
  maxItems: PropTypes.number,
  showAll: PropTypes.bool,
};

export default NotificationCenter;