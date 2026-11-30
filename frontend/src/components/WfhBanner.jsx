export default function WfhBanner({ wfh, session }) {
  if (!wfh || !wfh.status) return null;

  const formatTime = (dt) =>
    dt ? new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null;

  const formatDate = (dt) =>
    dt ? new Date(dt).toLocaleDateString('en-IN') : '—';

  const loginTimeStr = formatTime(session?.loginTime);
  const logoutTimeStr = formatTime(session?.logoutTime);

  if (wfh.status === 'Approved') {
    return (
      <div
        style={{
          background: '#f0fdf4',
          border: '1px solid #86efac',
          borderRadius: '10px',
          padding: '14px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 2px 6px rgba(22,101,52,0.06)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '26px' }}>🏠</span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <strong style={{ color: '#166534', fontSize: '14px' }}>
                {wfh.is_wfh_today ? 'Work From Home Active Today' : 'Work From Home Approved'}
              </strong>
              <span
                style={{
                  background: '#dcfce7',
                  color: '#15803d',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: 700
                }}
              >
                {wfh.is_wfh_today ? 'Active Today' : 'Scheduled'} ({wfh.days_count || 1} Days)
              </span>
              {wfh.is_wfh_today && loginTimeStr && (
                <span
                  style={{
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    padding: '2px 9px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: 700,
                    border: '1px solid #bfdbfe'
                  }}
                >
                  🕒 Login: {loginTimeStr}
                  {logoutTimeStr ? ` · Logout: ${logoutTimeStr}` : ''}
                </span>
              )}
            </div>
            <p style={{ margin: '4px 0 0', color: '#15803d', fontSize: '13px' }}>
              Dates: <strong>{formatDate(wfh.start_date)}</strong> to <strong>{formatDate(wfh.end_date)}</strong>
              {wfh.admin_remarks
                ? ` • Note from Admin: "${wfh.admin_remarks}"`
                : ' • Please maintain high productivity and ensure all daily deliverables are submitted.'}
            </p>
          </div>
        </div>
        <span
          style={{
            background: '#16a34a',
            color: '#fff',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700
          }}
        >
          ✓ {wfh.is_wfh_today ? 'WFH Authorized' : 'Scheduled'}
        </span>
      </div>
    );
  }

  if (wfh.status === 'Pending') {
    return (
      <div
        style={{
          background: '#fffbeb',
          border: '1px solid #fde68a',
          borderRadius: '10px',
          padding: '14px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 2px 6px rgba(180,83,9,0.06)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '26px' }}>⏳</span>
          <div>
            <strong style={{ color: '#92400e', fontSize: '14px' }}>WFH Application Under Review</strong>
            <p style={{ margin: '3px 0 0', color: '#b45309', fontSize: '13px' }}>
              Your request for <strong>{formatDate(wfh.start_date)}</strong> to <strong>{formatDate(wfh.end_date)}</strong> is awaiting Admin approval.
            </p>
          </div>
        </div>
        <span
          style={{
            background: '#fef3c7',
            color: '#92400e',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700,
            border: '1px solid #fde68a'
          }}
        >
          Pending Approval
        </span>
      </div>
    );
  }

  if (wfh.status === 'Rejected') {
    return (
      <div
        style={{
          background: '#fef2f2',
          border: '1px solid #fca5a5',
          borderRadius: '10px',
          padding: '14px 18px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '26px' }}>❌</span>
          <div>
            <strong style={{ color: '#991b1b', fontSize: '14px' }}>WFH Application Not Approved</strong>
            <p style={{ margin: '3px 0 0', color: '#b91c1c', fontSize: '13px' }}>
              {wfh.admin_remarks
                ? `Admin Remarks: "${wfh.admin_remarks}"`
                : 'Please report to the office as per normal working schedule.'}
            </p>
          </div>
        </div>
        <span
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700
          }}
        >
          Rejected
        </span>
      </div>
    );
  }

  return null;
}
