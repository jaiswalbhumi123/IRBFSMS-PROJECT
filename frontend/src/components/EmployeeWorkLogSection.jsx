import { formatDate, formatTime } from '../utils/formatters';

/**
 * Reusable Employee Work Log / Attendance History view shared across all module dashboards.
 */
export default function EmployeeWorkLogSection({ workLogs = [] }) {
  return (
    <div>
      <div className="greeting-header">
        <h1 style={{ margin: 0 }}>⏱️ My Work Log History</h1>
        <p style={{ margin: '4px 0 0', color: '#64748b' }}>
          Your recorded work hours, break times, and completed sessions
        </p>
      </div>

      <div className="panel-card" style={{ marginTop: 16 }}>
        <div className="panel-title">
          <span>Session Records ({workLogs.length})</span>
        </div>

        {workLogs.length === 0 ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: 30 }}>No past sessions found.</p>
        ) : (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Login Time</th>
                <th>Logout Time</th>
                <th>Break Minutes</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {workLogs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <strong>{formatDate(log.login_time)}</strong>
                  </td>
                  <td>{formatTime(log.login_time)}</td>
                  <td>{log.logout_time ? formatTime(log.logout_time) : 'In Progress'}</td>
                  <td>{log.break_minutes || 0} mins</td>
                  <td>
                    <span
                      style={{
                        background: log.status === 'Working' ? '#dcfce7' : '#f1f5f9',
                        color: log.status === 'Working' ? '#15803d' : '#64748b',
                        padding: '3px 8px',
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    >
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
