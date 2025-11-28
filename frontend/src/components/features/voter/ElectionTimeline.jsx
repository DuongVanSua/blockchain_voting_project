import PropTypes from 'prop-types';
import { useMemo } from 'react';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import './ElectionTimeline.css';

const ElectionTimeline = ({ elections }) => {
  const timelineEvents = useMemo(() => {
    if (!elections || elections.length === 0) return [];

    const events = [];
    const now = new Date().getTime() / 1000;

    elections.forEach((election) => {
      const startTime = election.startTime || 0;
      const endTime = election.endTime || 0;
      const startDate = new Date(startTime * 1000);
      const endDate = new Date(endTime * 1000);

      // Registration deadline (1 day before start)
      const registrationDeadline = startTime - 86400;
      const regDeadlineDate = new Date(registrationDeadline * 1000);

      events.push({
        id: `${election.electionId || election.address}-registration`,
        electionId: election.electionId || election.address,
        electionTitle: election.title || election.name,
        type: 'registration',
        date: regDeadlineDate,
        timestamp: registrationDeadline,
        label: 'Hết hạn đăng ký',
        status: now > registrationDeadline ? 'passed' : 'upcoming',
      });

      events.push({
        id: `${election.electionId || election.address}-start`,
        electionId: election.electionId || election.address,
        electionTitle: election.title || election.name,
        type: 'start',
        date: startDate,
        timestamp: startTime,
        label: 'Bắt đầu bỏ phiếu',
        status: now > startTime ? (now > endTime ? 'passed' : 'active') : 'upcoming',
      });

      events.push({
        id: `${election.electionId || election.address}-end`,
        electionId: election.electionId || election.address,
        electionTitle: election.title || election.name,
        type: 'end',
        date: endDate,
        timestamp: endTime,
        label: 'Kết thúc bỏ phiếu',
        status: now > endTime ? 'passed' : 'upcoming',
      });
    });

    return events.sort((a, b) => a.timestamp - b.timestamp);
  }, [elections]);

  const getEventIcon = (type, status) => {
    if (status === 'active') {
      return type === 'start' ? '🟢' : '🔴';
    }
    if (status === 'passed') {
      return '✓';
    }
    return type === 'registration' ? '📝' : type === 'start' ? '▶️' : '⏹️';
  };

  const getEventColor = (status) => {
    if (status === 'active') return '#10b981';
    if (status === 'passed') return '#6b7280';
    return '#2563eb';
  };

  const formatDate = (date) => {
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (timelineEvents.length === 0) {
    return (
      <Card className="election-timeline-widget">
        <h3>Lịch trình Bầu cử</h3>
        <p className="timeline-empty">Chưa có cuộc bầu cử nào</p>
      </Card>
    );
  }

  // Group events by date
  const groupedEvents = useMemo(() => {
    const groups = {};
    timelineEvents.forEach((event) => {
      const dateKey = event.date.toLocaleDateString('vi-VN');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(event);
    });
    return groups;
  }, [timelineEvents]);

  return (
    <Card className="election-timeline-widget">
      <div className="timeline-widget-header">
        <h3>Lịch trình Bầu cử</h3>
        <Badge variant="info">{timelineEvents.length} sự kiện</Badge>
      </div>

      <div className="timeline-widget-content">
        {Object.entries(groupedEvents).map(([dateKey, events]) => (
          <div key={dateKey} className="timeline-date-group">
            <div className="timeline-date-header">
              <span className="timeline-date-label">{dateKey}</span>
            </div>
            <div className="timeline-events">
              {events.map((event) => (
                <div
                  key={event.id}
                  className={`timeline-event ${event.status}`}
                  style={{ borderLeftColor: getEventColor(event.status) }}
                >
                  <div className="timeline-event-icon" style={{ color: getEventColor(event.status) }}>
                    {getEventIcon(event.type, event.status)}
                  </div>
                  <div className="timeline-event-content">
                    <div className="timeline-event-title">{event.electionTitle}</div>
                    <div className="timeline-event-label">{event.label}</div>
                    <div className="timeline-event-time">{formatDate(event.date)}</div>
                  </div>
                  {event.status === 'active' && (
                    <Badge variant="success" className="timeline-event-badge">
                      Đang diễn ra
                    </Badge>
                  )}
                </div>
              ))}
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
      address: PropTypes.string,
      title: PropTypes.string,
      name: PropTypes.string,
      startTime: PropTypes.number,
      endTime: PropTypes.number,
    })
  ),
};

export default ElectionTimeline;

