import PropTypes from 'prop-types';
import { useMemo } from 'react';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import './ElectionTimeline.css';

const ElectionTimeline = ({ elections = [] }) => {
  
  // Tính toán và sắp xếp các sự kiện timeline
  const timelineEvents = useMemo(() => {
    if (!elections || elections.length === 0) return [];

    const events = [];
    const now = new Date().getTime() / 1000;

    elections.forEach((election) => {
      const startTime = election.startTime || 0;
      const endTime = election.endTime || 0;
      
      // Sự kiện 1: Hạn chót đăng ký (24h trước khi bắt đầu)
      const registrationDeadline = startTime - 86400;
      
      events.push({
        id: `${election.electionId}-reg`,
        title: election.title || 'Cuộc bầu cử',
        type: 'registration',
        timestamp: registrationDeadline,
        date: new Date(registrationDeadline * 1000),
        label: 'Hết hạn đăng ký',
        status: now > registrationDeadline ? 'passed' : 'upcoming'
      });

      // Sự kiện 2: Bắt đầu bỏ phiếu
      events.push({
        id: `${election.electionId}-start`,
        title: election.title || 'Cuộc bầu cử',
        type: 'start',
        timestamp: startTime,
        date: new Date(startTime * 1000),
        label: 'Bắt đầu bỏ phiếu',
        status: now > startTime ? (now > endTime ? 'passed' : 'active') : 'upcoming'
      });

      // Sự kiện 3: Kết thúc bỏ phiếu
      events.push({
        id: `${election.electionId}-end`,
        title: election.title || 'Cuộc bầu cử',
        type: 'end',
        timestamp: endTime,
        date: new Date(endTime * 1000),
        label: 'Kết thúc bỏ phiếu',
        status: now > endTime ? 'passed' : 'upcoming'
      });
    });

    // Sắp xếp tăng dần theo thời gian
    return events.sort((a, b) => a.timestamp - b.timestamp);
  }, [elections]);

  // Helper: Group events theo ngày
  const groupedEvents = useMemo(() => {
    const groups = {};
    timelineEvents.forEach((event) => {
      // Key format: "Thứ 2, 20/11/2023"
      const dateKey = event.date.toLocaleDateString('vi-VN', { 
        weekday: 'long', 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric' 
      });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(event);
    });
    return groups;
  }, [timelineEvents]);

  // Helper: Format giờ phút
  const formatTime = (date) => {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  // Helper: Lấy màu sắc dựa trên trạng thái
  const getEventStatusConfig = (status, type) => {
    if (status === 'active') return { color: '#10b981', icon: '🟢', bg: '#ecfdf5' };
    if (status === 'passed') return { color: '#9ca3af', icon: '✓', bg: '#f3f4f6' };
    
    // Upcoming
    if (type === 'registration') return { color: '#f59e0b', icon: '📝', bg: '#fffbeb' };
    if (type === 'start') return { color: '#3b82f6', icon: '▶️', bg: '#eff6ff' };
    return { color: '#ef4444', icon: '🏁', bg: '#fef2f2' };
  };

  if (timelineEvents.length === 0) {
    return (
      <Card className="election-timeline-widget">
        <h3 className="timeline-widget-title">Lịch trình Sự kiện</h3>
        <div className="timeline-empty">Chưa có sự kiện nào sắp tới</div>
      </Card>
    );
  }

  return (
    <Card className="election-timeline-widget">
      <div className="timeline-widget-header">
        <h3 className="timeline-widget-title">Lịch trình Sự kiện</h3>
        <Badge variant="primary" size="small">{timelineEvents.length}</Badge>
      </div>

      <div className="timeline-scroll-area">
        {Object.entries(groupedEvents).map(([dateKey, events]) => (
          <div key={dateKey} className="timeline-group">
            <div className="timeline-date-sticky">
              <span>{dateKey}</span>
            </div>
            
            <div className="timeline-items">
              {events.map((event) => {
                const config = getEventStatusConfig(event.status, event.type);
                return (
                  <div key={event.id} className={`timeline-item ${event.status}`}>
                    <div className="timeline-time">{formatTime(event.date)}</div>
                    
                    <div className="timeline-marker">
                      <div className="marker-dot" style={{ backgroundColor: config.color }}>
                        {event.status === 'passed' && (
                          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </div>
                      <div className="marker-line" />
                    </div>

                    <div className="timeline-content" style={{ backgroundColor: config.bg }}>
                      <div className="event-title">{event.title}</div>
                      <div className="event-label" style={{ color: config.color }}>
                        {event.label}
                      </div>
                      {event.status === 'active' && (
                        <div className="event-live-indicator">
                          <span className="pulse-dot" /> Đang diễn ra
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};

ElectionTimeline.propTypes = {
  elections: PropTypes.arrayOf(
    PropTypes.shape({
      electionId: PropTypes.string,
      title: PropTypes.string,
      startTime: PropTypes.number,
      endTime: PropTypes.number,
    })
  ),
};

export default ElectionTimeline;