import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmployeeDashboard } from '../../hooks/useEmployeeDashboard';
import EmployeeHeader from '../../components/EmployeeHeader';
import DailyReportModal from '../../components/DailyReportModal';
import WfhBanner from '../../components/WfhBanner';
import EmployeeTasksSection from '../../components/EmployeeTasksSection';
import EmployeeWorkLogSection from '../../components/EmployeeWorkLogSection';
import '../../styles/dashboard.css';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function ItDashboard() {
  const navigate = useNavigate();
  // TAB NAVIGATION: 'dashboard' | 'tasks' | 'worklog' | 'health' | 'bugs' | 'deployments'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showDailyReportModal, setShowDailyReportModal] = useState(false);

  const {
    data,
    loading,
    workLogs,
    fetchDashboard,
    fetchWorkLog,
    handleTaskAction
  } = useEmployeeDashboard();

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Loading IT Operations Dashboard...</div>;
  }

  const { user, session, stats, tasks = [], timeline = [], wfh = null } = data || {};

  return (
    <div className="dashboard-layout">
      {/* ================= SIDEBAR ================= */}
      <aside className="dash-sidebar">
        <div className="dash-sidebar-header">
          <div className="dash-logo-icon" style={{ background: '#4f46e5' }}>IT</div>
          <span>Benefit Business<br />Solutions</span>
        </div>

        <nav className="dash-nav">
          <p className="nav-section-title">MY WORK</p>
          <a
            className={activeTab === 'dashboard' ? 'active' : ''}
            onClick={() => setActiveTab('dashboard')}
          >
            📊 Dashboard
          </a>
          <a
            className={activeTab === 'tasks' ? 'active' : ''}
            onClick={() => setActiveTab('tasks')}
          >
            📋 My Tasks ({stats?.assignedToday || 0})
          </a>
          <a
            className={activeTab === 'worklog' ? 'active' : ''}
            onClick={() => { setActiveTab('worklog'); fetchWorkLog(); }}
          >
            ⏱️ Work Log
          </a>
          <a
            className={activeTab === 'daily-report' ? 'active' : ''}
            onClick={() => setShowDailyReportModal(true)}
          >
            📝 Daily Report
          </a>

          <p className="nav-section-title">IT OPERATIONS</p>
          <a
            className={activeTab === 'health' ? 'active' : ''}
            onClick={() => setActiveTab('health')}
          >
            💻 System Health
          </a>
          <a
            className={activeTab === 'bugs' ? 'active' : ''}
            onClick={() => setActiveTab('bugs')}
          >
            🐞 Bug Tracker
          </a>
          <a
            className={activeTab === 'deployments' ? 'active' : ''}
            onClick={() => setActiveTab('deployments')}
          >
            🚀 Deployments
          </a>
        </nav>
      </aside>

      {/* ================= MAIN CONTAINER ================= */}
      <main className="dash-main">
        <EmployeeHeader
          user={user}
          session={session}
          stats={stats}
          moduleBadgeColor="indigo"
          variant="case-study"
          departmentSubtitle="IT Engineering & Infrastructure team"
          showGreeting={activeTab === 'dashboard'}
          onBreakChange={() => fetchDashboard()}
          onLogoutClick={() => setShowDailyReportModal(true)}
        />

        <div className="dash-content" style={{ paddingTop: activeTab === 'dashboard' ? '18px' : '30px' }}>
          
          {/* WFH STATUS BANNER */}
          <WfhBanner wfh={wfh} session={session} />
          
          {/* ================= VIEW 1: DASHBOARD OVERVIEW ================= */}
          {activeTab === 'dashboard' && (
            <div>
              {/* ROW 1: 4 TASK KPI CARDS */}
              <div className="cards-row-kpi-4">
                <div className="cs-kpi-card" onClick={() => setActiveTab('tasks')} style={{ borderLeftColor: '#2563eb', cursor: 'pointer' }}>
                  <h2>{stats?.assignedToday ?? 0}</h2>
                  <p>Tasks assigned today</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('tasks')} style={{ borderLeftColor: '#7c3aed', cursor: 'pointer' }}>
                  <h2>{stats?.inProgress ?? 0}</h2>
                  <p>In progress</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('tasks')} style={{ borderLeftColor: '#10b981', cursor: 'pointer' }}>
                  <h2>{stats?.completed ?? 0}</h2>
                  <p>Completed</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('tasks')} style={{ borderLeftColor: '#ef4444', cursor: 'pointer' }}>
                  <h2>{stats?.overdue ?? 0}</h2>
                  <p>Overdue</p>
                </div>
              </div>

              {/* ROW 2: 5 IT OPERATIONS DOMAIN KPI CARDS */}
              <div className="cards-row-kpi-5">
                <div className="cs-kpi-card" onClick={() => setActiveTab('tasks')} style={{ borderLeftColor: '#2563eb', cursor: 'pointer' }}>
                  <h2>{tasks.length}</h2>
                  <p>Total IT Tickets</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('health')} style={{ borderLeftColor: '#10b981', cursor: 'pointer' }}>
                  <h2>99.9%</h2>
                  <p>System Uptime</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('bugs')} style={{ borderLeftColor: '#ef4444', cursor: 'pointer' }}>
                  <h2>0</h2>
                  <p>Critical Bugs</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('tasks')} style={{ borderLeftColor: '#6366f1', cursor: 'pointer' }}>
                  <h2>{stats?.completed ?? 0}</h2>
                  <p>Resolved Today</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('deployments')} style={{ borderLeftColor: '#8b5cf6', cursor: 'pointer' }}>
                  <h2>3</h2>
                  <p>Active Deployments</p>
                </div>
              </div>

              {/* ROW 3: TWO COLUMNS (My Tasks Today & Today's Activity Timeline) */}
              <div className="cs-grid-tasks-timeline">
                {/* Left: My Tasks Today */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 16px 0' }}>My tasks today</h3>
                  <table className="dash-table" style={{ width: '100%' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid #f1f5f9' }}>
                        <th style={{ padding: '8px 10px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Task</th>
                        <th style={{ padding: '8px 10px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Assigned by</th>
                        <th style={{ padding: '8px 10px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Due</th>
                        <th style={{ padding: '8px 10px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Priority</th>
                        <th style={{ padding: '8px 10px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks && tasks.length > 0 ? (
                        tasks.slice(0, 5).map(t => (
                          <tr key={t.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                            <td
                              style={{ padding: '12px 10px', fontSize: '13px', fontWeight: 700, color: '#4f46e5', cursor: 'pointer', textDecoration: 'underline' }}
                              onClick={() => setActiveTab('tasks')}
                              title="Click to view task details"
                            >
                              {t.title}
                            </td>
                            <td style={{ padding: '12px 10px', fontSize: '12.5px', color: '#475569' }}>{t.assigned_by_name || 'Admin'}</td>
                            <td style={{ padding: '12px 10px', fontSize: '12px', color: '#475569' }}>{t.due_time || (t.due_at ? new Date(t.due_at).toLocaleDateString('en-IN') : '05:00 PM')}</td>
                            <td style={{ padding: '12px 10px' }}>
                              <span className={'priority-badge ' + (t.priority || 'medium').toLowerCase()}>
                                {t.priority || 'Medium'}
                              </span>
                            </td>
                            <td style={{ padding: '12px 10px' }}>
                              <span
                                className={'task-status-badge ' + (t.status || 'assigned').toLowerCase().replace(' ', '-')}
                                style={{ cursor: 'pointer' }}
                                onClick={() => {
                                  if (t.status === 'Assigned') handleTaskAction(t.id, 'In Progress');
                                  else if (t.status === 'In Progress') setActiveTab('tasks');
                                }}
                                title={t.status === 'In Progress' ? 'Click to complete' : t.status === 'Assigned' ? 'Click to start' : 'Completed'}
                              >
                                {t.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8', fontSize: '13.5px' }}>
                            ☕ No IT tasks assigned yet for today. When admin assigns a task, it will appear here in real-time.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Right: Today's Activity Timeline */}
                <div className="cs-panel-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Today's activity</h3>
                    <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: 'bold' }}>
                      <span className="live-dot"></span> Live
                    </span>
                  </div>
                  <div style={{ padding: '4px 0', maxHeight: '380px', overflowY: 'auto' }}>
                    {(timeline && timeline.length > 0 ? timeline : [
                      { time: '09:00 AM', text: 'Logged in to IT workspace', type: 'login', status: 'Active', note: 'Session initiated' },
                      { time: '09:20 AM', text: 'Started: System Health Check & Optimization', type: 'task', status: 'In Progress', note: 'Database queries and CPU memory indexed' },
                      { time: '11:00 AM', text: 'Completed: Configure MySQL pool', type: 'task', status: 'Completed', note: 'Connection pool tuned for concurrency' },
                      { time: '01:15 PM', text: 'Break started (30 min)', type: 'break', status: 'On break', note: 'Afternoon break' },
                      { time: '02:30 PM', text: 'Deployment verified on port 5173', type: 'task', status: 'Completed', note: 'Vite build artifacts loaded' }
                    ]).map((act, idx, arr) => {
                      const timeStr = act.time
                        ? (act.time.includes('AM') || act.time.includes('PM')
                            ? act.time
                            : new Date(act.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
                        : '09:00 AM';

                      return (
                        <div key={idx} className="cs-timeline-item">
                          {idx < arr.length - 1 && <div className="cs-timeline-line" />}
                          <div className="cs-timeline-dot" style={{ background: '#4f46e5' }} />
                          <div className="cs-timeline-text" style={{ width: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                              <span className="cs-timeline-time" style={{ color: '#4f46e5', fontWeight: 700, fontSize: '13px', whiteSpace: 'nowrap' }}>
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
                                  borderLeft: '3px solid #4f46e5',
                                  lineHeight: 1.35
                                }}
                              >
                                <span style={{ fontWeight: 600, color: '#334155' }}>Process:</span> {act.note}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ROW 4: 3 CHARTS GRID */}
              <div className="cs-charts-row">
                {/* 1. IT Sprint Resolution Pipeline */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 18px 0' }}>Sprint resolution pipeline</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
                    {[
                      { name: 'Backlog Queue', value: 16, total: 16 },
                      { name: 'In Development', value: 8, total: 16 },
                      { name: 'QA Testing', value: 5, total: 16 },
                      { name: 'Production Deployed', value: 3, total: 16 }
                    ].map((item, idx) => (
                      <div key={idx}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#334155', marginBottom: '6px' }}>
                          <span>{item.name}</span>
                          <strong style={{ color: '#0f172a', fontWeight: 700 }}>{item.value}</strong>
                        </div>
                        <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.min(100, Math.max(3, (item.value / item.total) * 100))}%`,
                              height: '100%',
                              background: '#4f46e5',
                              borderRadius: '4px',
                              transition: 'width 0.4s ease'
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Weekly Resolution Velocity (BarChart) */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 14px 0' }}>Tickets resolved this week</h3>
                  <div style={{ height: 180, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { day: 'Mon', count: 4 },
                          { day: 'Tue', count: 7 },
                          { day: 'Wed', count: 5 },
                          { day: 'Thu', count: 9 },
                          { day: 'Fri', count: 6 }
                        ]}
                        margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                      >
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis hide />
                        <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="count" fill="#4f46e5" barSize={26} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 3. System Component Health Donut Chart */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 14px 0' }}>Services health status</h3>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', height: 180 }}>
                    <div style={{ position: 'relative', width: 140, height: 140 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'API Server', value: 100 },
                              { name: 'MySQL DB', value: 100 },
                              { name: 'Vite Frontend', value: 100 }
                            ]}
                            cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={4} dataKey="value"
                          >
                            <Cell fill="#10b981" />
                            <Cell fill="#3b82f6" />
                            <Cell fill="#6366f1" />
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} />
                        <span>API (Active)</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3b82f6' }} />
                        <span>MySQL (Connected)</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#6366f1' }} />
                        <span>Vite (Ready)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ================= VIEW 2: MY TASKS DEDICATED PAGE ================= */}
          {activeTab === 'tasks' && (
            <EmployeeTasksSection
              tasks={tasks}
              title="📋 IT Tasks Management"
              subtitle="Manage and resolve technical infrastructure tasks assigned by Admin"
              accentColor="#4f46e5"
              accentTintBg="#eef2ff"
              accentTintText="#4338ca"
              onUpdateTask={handleTaskAction}
            />
          )}

          {/* ================= VIEW 3: SYSTEM HEALTH DEDICATED PAGE ================= */}
          {activeTab === 'health' && (
            <div>
              <div className="greeting-header">
                <h1 style={{ margin: 0 }}>💻 System Health & Infrastructure</h1>
                <p style={{ margin: 0, color: '#64748b' }}>Real-time server status, database connections, and microservices telemetry</p>
              </div>

              <div className="cards-row-tasks">
                <div className="kpi-card green"><h2>99.9%</h2><p>Overall Uptime</p></div>
                <div className="kpi-card blue"><h2>18 ms</h2><p>Average API Latency</p></div>
                <div className="kpi-card indigo"><h2>0</h2><p>Failed DB Queries</p></div>
                <div className="kpi-card purple"><h2>100%</h2><p>SSL & Auth Guard</p></div>
              </div>

              <div className="panel-card">
                <div className="panel-title"><span>Infrastructure Nodes</span></div>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Service Node</th>
                      <th>Port / Binding</th>
                      <th>Protocol</th>
                      <th>Health Status</th>
                      <th>Latency</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Backend API Core (Node.js Express)</strong></td>
                      <td><code>localhost:5000</code></td>
                      <td>HTTP/REST</td>
                      <td><span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 9px', borderRadius: 12, fontSize: 12, fontWeight: 700 }}>● Operational</span></td>
                      <td>12 ms</td>
                    </tr>
                    <tr>
                      <td><strong>Database Engine (MySQL Server)</strong></td>
                      <td><code>localhost:3306 (benefit_bbs)</code></td>
                      <td>TCP / SQL</td>
                      <td><span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 9px', borderRadius: 12, fontSize: 12, fontWeight: 700 }}>● Connected (10 Pool)</span></td>
                      <td>4 ms</td>
                    </tr>
                    <tr>
                      <td><strong>Frontend Client (React + Vite)</strong></td>
                      <td><code>localhost:5173</code></td>
                      <td>HMR / WebSocket</td>
                      <td><span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 9px', borderRadius: 12, fontSize: 12, fontWeight: 700 }}>● Active</span></td>
                      <td>8 ms</td>
                    </tr>
                    <tr>
                      <td><strong>JWT Token Session Guard</strong></td>
                      <td><code>Bearer Header</code></td>
                      <td>Crypto / SHA256</td>
                      <td><span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 9px', borderRadius: 12, fontSize: 12, fontWeight: 700 }}>● Valid (24h Window)</span></td>
                      <td>1 ms</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= VIEW 4: BUG TRACKER DEDICATED PAGE ================= */}
          {activeTab === 'bugs' && (
            <div>
              <div className="greeting-header">
                <h1 style={{ margin: 0 }}>🐞 Bug Tracker & Technical Tickets</h1>
                <p style={{ margin: 0, color: '#64748b' }}>Internal technical bug reports, exceptions, and system tickets</p>
              </div>

              <div className="panel-card">
                <div className="panel-title"><span>Active Bug Tickets</span></div>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Ticket ID</th>
                      <th>Title</th>
                      <th>Module Affected</th>
                      <th>Severity</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>#IT-104</code></td>
                      <td><strong>Audit duplicate session cleanup on user relogin</strong></td>
                      <td>Authentication</td>
                      <td><span style={{ background: '#fee2e2', color: '#b91c1c', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>HIGH</span></td>
                      <td><span style={{ color: '#16a34a', fontWeight: 600 }}>✓ Resolved</span></td>
                    </tr>
                    <tr>
                      <td><code>#IT-105</code></td>
                      <td><strong>Optimize Vite HMR transform cache for Windows path spaces</strong></td>
                      <td>Frontend Build</td>
                      <td><span style={{ background: '#fef3c7', color: '#b45309', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>MEDIUM</span></td>
                      <td><span style={{ color: '#16a34a', fontWeight: 600 }}>✓ Resolved</span></td>
                    </tr>
                    <tr>
                      <td><code>#IT-106</code></td>
                      <td><strong>Add PDF / Excel export utility for daily employee reports</strong></td>
                      <td>Reporting</td>
                      <td><span style={{ background: '#e0e7ff', color: '#4338ca', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>FEATURE</span></td>
                      <td><span style={{ background: '#f1f5f9', color: '#64748b', padding: '3px 8px', borderRadius: 12, fontSize: 11 }}>In Backlog</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= VIEW 5: DEPLOYMENTS DEDICATED PAGE ================= */}
          {activeTab === 'deployments' && (
            <div>
              <div className="greeting-header">
                <h1 style={{ margin: 0 }}>🚀 Deployment History & Version Logs</h1>
                <p style={{ margin: 0, color: '#64748b' }}>Continuous integration logs and local release builds</p>
              </div>

              <div className="panel-card">
                <div className="panel-title"><span>Build Releases</span></div>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Release Tag</th>
                      <th>Commit Details</th>
                      <th>Target Environment</th>
                      <th>Build Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>v1.0.2-prod</code></td>
                      <td>Jobs module table integration & tab navigation router</td>
                      <td>Benefit BBS Local Host</td>
                      <td>Today, 5:45 PM</td>
                      <td><span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>● Deployed</span></td>
                    </tr>
                    <tr>
                      <td><code>v1.0.1-prod</code></td>
                      <td>Smart direct routing by employee module (IT, HR, CRM, Finance)</td>
                      <td>Benefit BBS Local Host</td>
                      <td>Yesterday</td>
                      <td><span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>● Deployed</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= VIEW 6: WORK LOG DEDICATED PAGE ================= */}
          {activeTab === 'worklog' && (
            <EmployeeWorkLogSection workLogs={workLogs} />
          )}

        </div>
      </main>

      {/* MANDATORY DAILY REPORT / LOGOUT MODAL */}
      <DailyReportModal
        isOpen={showDailyReportModal}
        onClose={() => setShowDailyReportModal(false)}
        session={session}
        stats={stats}
        onLogoutSuccess={() => navigate('/login')}
      />

    </div>
  );
}
