import { formatTime } from '../utils/formatters';

/**
 * Reusable "Today's activity" live timeline card shared across all 4 employee dashboards.
 * Renders real today-only events without fabricated fallback tasks.
 */
export default function TodayActivityTimeline({ timeline = [], accentColor = '#2563eb' }) {
  const safeTimeline = Array.isArray(timeline) ? timeline : [];

  return (
    <div className="cs-panel-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
          Today's activity
        </h3>
        <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: 'bold' }}>
          <span className="live-dot"></span> Live
        </span>
      </div>

      <div style={{ padding: '4px 0', maxHeight: '380px', overflowY: 'auto' }}>
        {safeTimeline.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '13px', padding: '28px 12px', margin: 0 }}>
            No activity recorded yet for today. Start a task or take a break to see live updates.
          </p>
        ) : (
          safeTimeline.map((act, idx, arr) => {
            const rawTime = act.time;
            const timeStr = rawTime
              ? (typeof rawTime === 'string' && (rawTime.includes('AM') || rawTime.includes('PM'))
                  ? rawTime
                  : formatTime(rawTime))
              : '—';

            return (
              <div key={act.id || idx} className="cs-timeline-item">
                {idx < arr.length - 1 && <div className="cs-timeline-line" />}
                <div className="cs-timeline-dot" style={{ background: accentColor }} />
                <div className="cs-timeline-text" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      className="cs-timeline-time"
                      style={{ color: accentColor, fontWeight: 700, fontSize: '13px', whiteSpace: 'nowrap' }}
                    >
                      {timeStr}
                    </span>
                    <span style={{ color: '#0f172a', fontWeight: 600, fontSize: '13px' }}>
                      {act.text}
                    </span>
                  </div>
                  {act.note && (
                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '11.5px',
                        color: '#475569',
                        background: '#f8fafc',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        borderLeft: `3px solid ${accentColor}`,
                        lineHeight: 1.35
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#334155' }}>Process:</span> {act.note}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
