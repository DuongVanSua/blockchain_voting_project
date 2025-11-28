import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useNotificationStore } from '../../../store/useNotificationStore';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Badge from '../../common/Badge';
import EmptyState from '../../common/EmptyState';
import './NotificationCenter.css';

const NotificationCenter = ({ maxItems = 10, showAll = false }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification, clearAll } = useNotificationStore();

  const displayNotifications = showAll ? notifications : notifications.slice(0, maxItems);
  const unreadNotifications = notifications.filter((n) => !n.read);

  const getNotificationIcon = (type) => {
    const icons = {
      info: '',
      success: '',
      warning: '',
      error: '',
      vote: '',
      election: '',
      kyc: '',
    };
    return icons[type] || icons.info;
  };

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
    return colors[type] || colors.info;
  };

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
      <div className="notification-header">
        <div className="notification-title-section">
          <h3>Thông báo</h3>
          {unreadCount > 0 && (
            <Badge variant="error" className="unread-badge">
              {unreadCount}
            </Badge>
          )}
        </div>
        <div className="notification-actions">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="small"
              onClick={markAllAsRead}
            >
              Đánh dấu đã đọc tất cả
            </Button>
          )}
          {notifications.length > 0 && (
            <Button
              variant="outline"
              size="small"
              onClick={clearAll}
            >
              Xóa tất cả
            </Button>
          )}
        </div>
      </div>

      <div className="notification-list">
        {displayNotifications.length === 0 ? (
          <EmptyState
            icon=""
            title="Chưa có thông báo"
            description="Bạn sẽ nhận được thông báo khi có cập nhật mới."
          />
        ) : (
          displayNotifications.map((notification) => (
            <div
              key={notification.id}
              className={`notification-item ${!notification.read ? 'unread' : ''}`}
              style={{ borderLeftColor: getNotificationColor(notification.type) }}
              onClick={() => !notification.read && markAsRead(notification.id)}
            >
              <div className="notification-icon" style={{ color: getNotificationColor(notification.type) }}>
                {getNotificationIcon(notification.type)}
              </div>
              <div className="notification-content">
                <div className="notification-title-row">
                  <h4 className="notification-title">{notification.title}</h4>
                  {!notification.read && <span className="unread-dot" />}
                </div>
                <p className="notification-message">{notification.message}</p>
                <div className="notification-footer">
                  <span className="notification-time">{formatTime(notification.timestamp)}</span>
                  {notification.actionUrl && (
                    <Link
                      to={notification.actionUrl}
                      className="notification-action-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        markAsRead(notification.id);
                      }}
                    >
                      {notification.actionLabel || 'Xem chi tiết'} →
                    </Link>
                  )}
                </div>
              </div>
              <button
                className="notification-delete"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteNotification(notification.id);
                }}
                aria-label="Xóa thông báo"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {!showAll && notifications.length > maxItems && (
        <div className="notification-footer-actions">
          <Link to="/voter/notifications" className="view-all-link">
            Xem tất cả thông báo ({notifications.length})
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

