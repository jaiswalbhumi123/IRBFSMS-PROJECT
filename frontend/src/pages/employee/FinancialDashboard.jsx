import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { financialService } from '../../services/financialService';
import { useEmployeeDashboard } from '../../hooks/useEmployeeDashboard';
import EmployeeHeader from '../../components/EmployeeHeader';
import DailyReportModal from '../../components/DailyReportModal';
import WfhBanner from '../../components/WfhBanner';
import EmployeeTasksSection from '../../components/EmployeeTasksSection';
import EmployeeWorkLogSection from '../../components/EmployeeWorkLogSection';
import PaginationControls from '../../components/PaginationControls';
import { getDocumentUrl } from '../../utils/formatters';
import '../../styles/dashboard.css';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { toast } from 'react-toastify';

export default function FinancialDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showDailyReportModal, setShowDailyReportModal] = useState(false);

  const {
    data,
    loading,
    workLogs,
    fetchDashboard,
    fetchWorkLog,
    handleTaskAction
  } = useEmployeeDashboard({ pollIntervalMs: 15000 });

  // REAL DATA STATES
  const [statsData, setStatsData] = useState({
    totalEnquiries: 0,
    totalLoans: 0,
    totalCards: 0,
    docsPending: 0,
    approved: 0,
    underProcess: 0,
    funnelData: [],
    productData: []
  });
  const [loans, setLoans] = useState([]);
  const [cards, setCards] = useState([]);

  // KYC & DOCUMENTS
  const [documentsList, setDocumentsList] = useState([]);
  const [showUploadDocModal, setShowUploadDocModal] = useState(false);
  const [uploadDocSubmitting, setUploadDocSubmitting] = useState(false);
  const [uploadDocFile, setUploadDocFile] = useState(null);
  const [uploadDocForm, setUploadDocForm] = useState({
    reference_type: 'Loan',
    reference_id: '',
    document_type: 'PAN Card',
    update_status: 'Submitted'
  });

  // SEARCH & FILTER
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [enquirySearch, setEnquirySearch] = useState('');

  // MODALS
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [viewApp, setViewApp] = useState(null);
  const [viewCustomerHistory, setViewCustomerHistory] = useState(null);
  const [customerHistoryList, setCustomerHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // PAGINATION
  const [appPage, setAppPage] = useState(1);
  const appsPerPage = 8;

  // FORMS
  const [loanForm, setLoanForm] = useState({ applicant_name: '', contact_details: '', employment_type: 'Salaried', income_info: '', loan_amount_requested: '', purpose: '', city: '', loan_type: 'Personal Loan', required_documents: '' });
  const [cardForm, setCardForm] = useState({ applicant_name: '', mobile_number: '', email: '', employment_type: 'Salaried', monthly_income: '', city: '', required_product: 'Platinum Card', required_documents: '' });

  const fetchData = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        financialService.getStats(),
        financialService.getLoans(),
        financialService.getCreditCards(),
        financialService.getDocuments()
      ]);

      if (results[0].status === 'fulfilled') setStatsData(results[0].value);
      if (results[1].status === 'fulfilled') setLoans(results[1].value);
      if (results[2].status === 'fulfilled') setCards(results[2].value);
      if (results[3].status === 'fulfilled') setDocumentsList(results[3].value);
    } catch (err) {
      console.warn('Financial data loading failed:', err.message);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleCreateLoan = async (e) => {
    e.preventDefault();
    try {
      await financialService.createLoan(loanForm);
      setShowLoanModal(false);
      setLoanForm({ applicant_name: '', contact_details: '', employment_type: 'Salaried', income_info: '', loan_amount_requested: '', purpose: '', city: '', loan_type: 'Personal Loan', required_documents: '' });
      fetchData();
      toast.success('Loan application submitted successfully');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to submit loan application'); }
  };

  const handleCreateCard = async (e) => {
    e.preventDefault();
    try {
      await financialService.createCreditCard(cardForm);
      setShowCardModal(false);
      setCardForm({ applicant_name: '', mobile_number: '', email: '', employment_type: 'Salaried', monthly_income: '', city: '', required_product: 'Platinum Card', required_documents: '' });
      fetchData();
      toast.success('Credit card application submitted successfully');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to submit credit card application'); }
  };

  const handleStatusChange = async (type, id, status) => {
    try {
      if (type === 'loan') await financialService.updateLoanStatus(id, status);
      else await financialService.updateCreditCardStatus(id, status);
      fetchData();
      toast.success(`Status updated to ${status}`);
    } catch (err) { toast.error('Failed to update status'); }
  };

  const handleOpenCustomerHistory = async (item) => {
    const identifier = item.customer_email || item.email || item.contact_details || item.mobile_number;
    if (!identifier) {
      toast.warning('No customer email or contact found for history lookup');
      return;
    }

    setViewCustomerHistory({
      identifier,
      name: item.applicant_name || item.displayTitle || 'Customer',
      email: item.customer_email || item.email || '',
      contact: item.contact_details || item.mobile_number || ''
    });
    setLoadingHistory(true);
    setCustomerHistoryList([]);

    try {
      const history = await financialService.getCustomerHistory(identifier);
      setCustomerHistoryList(Array.isArray(history) ? history : []);
    } catch (err) {
      console.error('Failed to fetch customer history:', err);
      toast.error(err.response?.data?.message || 'Failed to load customer application history');
    } finally {
      setLoadingHistory(false);
    }
  };

  const openUploadForApp = (type, id) => {
    setUploadDocForm({
      reference_type: type === 'loan' ? 'Loan' : 'CreditCard',
      reference_id: id,
      document_type: 'PAN Card',
      update_status: 'Submitted'
    });
    setUploadDocFile(null);
    setShowUploadDocModal(true);
  };

  const handleUploadKYCDoc = async (e) => {
    e.preventDefault();
    if (!uploadDocFile) return toast.error('Please select a document file to upload');
    if (!uploadDocForm.reference_id) return toast.error('Please select an applicant reference');

    const formData = new FormData();
    formData.append('document', uploadDocFile);
    formData.append('reference_id', uploadDocForm.reference_id);
    formData.append('reference_type', uploadDocForm.reference_type);
    formData.append('document_type', uploadDocForm.document_type);
    if (uploadDocForm.update_status) {
      formData.append('update_status', uploadDocForm.update_status);
    }

    try {
      setUploadDocSubmitting(true);
      await financialService.uploadDocument(formData);
      toast.success('KYC document uploaded successfully');
      setShowUploadDocModal(false);
      setUploadDocFile(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error uploading KYC document');
    } finally {
      setUploadDocSubmitting(false);
    }
  };

  const handleDeleteDoc = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await financialService.deleteDocument(id);
      fetchData();
      toast.success('Document deleted successfully');
    } catch (err) {
      toast.error('Failed to delete document');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      'New': { bg: '#f1f5f9', text: '#475569' },
      'Documents Pending': { bg: '#fef3c7', text: '#b45309' },
      'Submitted': { bg: '#dbeafe', text: '#1e40af' },
      'Under Process': { bg: '#e0e7ff', text: '#4338ca' },
      'Approved': { bg: '#dcfce7', text: '#15803d' },
      'Rejected': { bg: '#fee2e2', text: '#b91c1c' },
      'Closed': { bg: '#f1f5f9', text: '#64748b' }
    };
    const c = colors[status] || colors['New'];
    return <span style={{ background: c.bg, color: c.text, padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>● {status}</span>;
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading Financial Dashboard...</div>;

  const { user, session, stats, tasks = [], wfh = null } = data || {};

  const filteredLoans = loans
    .filter(l => (statusFilter === 'ALL' || l.status === statusFilter))
    .filter(l => !searchQuery || l.applicant_name?.toLowerCase().includes(searchQuery.toLowerCase()) || l.contact_details?.toLowerCase().includes(searchQuery.toLowerCase()) || l.city?.toLowerCase().includes(searchQuery.toLowerCase()) || l.loan_type?.toLowerCase().includes(searchQuery.toLowerCase()))
    .map(l => ({
      ...l,
      appType: 'Loan',
      displayTitle: l.applicant_name,
      displaySub: l.contact_details,
      displayType: l.loan_type,
      displayAmount: `₹${parseFloat(l.loan_amount_requested || 0).toLocaleString('en-IN')}`,
      typeBadgeBg: '#dbeafe',
      typeBadgeColor: '#1e40af',
      typeIcon: '🏦'
    }));

  const filteredCards = cards
    .filter(c => (statusFilter === 'ALL' || c.status === statusFilter))
    .filter(c => !searchQuery || c.applicant_name?.toLowerCase().includes(searchQuery.toLowerCase()) || c.mobile_number?.toLowerCase().includes(searchQuery.toLowerCase()) || c.email?.toLowerCase().includes(searchQuery.toLowerCase()) || c.city?.toLowerCase().includes(searchQuery.toLowerCase()) || c.required_product?.toLowerCase().includes(searchQuery.toLowerCase()))
    .map(c => ({
      ...c,
      appType: 'CreditCard',
      displayTitle: c.applicant_name,
      displaySub: c.mobile_number,
      displayType: c.required_product,
      displayAmount: `₹${parseFloat(c.monthly_income || 0).toLocaleString('en-IN')}`,
      typeBadgeBg: '#f3e8ff',
      typeBadgeColor: '#7e22ce',
      typeIcon: '💳'
    }));

  const activeList = activeTab === 'cards' ? filteredCards : filteredLoans;
  const indexOfLastApp = appPage * appsPerPage;
  const indexOfFirstApp = indexOfLastApp - appsPerPage;
  const currentApps = activeList.slice(indexOfFirstApp, indexOfLastApp);

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}
      <aside className="dash-sidebar">
        <div className="dash-sidebar-header">
          <div className="dash-logo-icon" style={{ background: '#7c3aed' }}>FIN</div>
          <span>Benefit Business<br />Solutions</span>
        </div>
        <nav className="dash-nav">
          <p className="nav-section-title">MY WORK</p>
          <a className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')}>📊 Dashboard</a>
          <a className={activeTab === 'tasks' ? 'active' : ''} onClick={() => setActiveTab('tasks')}>📋 My Tasks ({stats?.assignedToday || 0})</a>
          <a className={activeTab === 'worklog' ? 'active' : ''} onClick={() => { setActiveTab('worklog'); fetchWorkLog(); }}>⏱️ Work Log</a>
          <a className={activeTab === 'daily-report' ? 'active' : ''} onClick={() => setShowDailyReportModal(true)}>📝 Daily Report</a>
          
          <p className="nav-section-title">FINANCIAL SERVICES</p>
          <a className={activeTab === 'loans' ? 'active' : ''} onClick={() => { setActiveTab('loans'); setAppPage(1); setSearchQuery(''); setStatusFilter('ALL'); }}>🏦 Loan Applications ({loans.length})</a>
          <a className={activeTab === 'cards' ? 'active' : ''} onClick={() => { setActiveTab('cards'); setAppPage(1); setSearchQuery(''); setStatusFilter('ALL'); }}>💳 Credit Cards ({cards.length})</a>
          <a className={activeTab === 'enquiries' ? 'active' : ''} onClick={() => setActiveTab('enquiries')}>📄 Customer Enquiries</a>
          <a className={activeTab === 'documents' ? 'active' : ''} onClick={() => setActiveTab('documents')}>📁 KYC Documents ({documentsList.length})</a>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dash-main">
        <EmployeeHeader
          user={user}
          session={session}
          stats={stats}
          moduleBadgeColor="purple"
          variant="case-study"
          departmentSubtitle="Financial Advisory & Lending team"
          showGreeting={activeTab === 'dashboard'}
          onBreakChange={() => { fetchDashboard(); fetchData(); }}
          onLogoutClick={() => setShowDailyReportModal(true)}
        />
        
        <div className="dash-content" style={{ paddingTop: activeTab === 'dashboard' ? '18px' : '30px' }}>
          {/* WFH STATUS BANNER */}
          <WfhBanner wfh={wfh} session={session} />

          {/* DASHBOARD VIEW */}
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

              {/* ROW 2: 5 FINANCIAL DOMAIN KPI CARDS */}
              <div className="cards-row-kpi-5">
                <div className="cs-kpi-card" onClick={() => { setActiveTab('loans'); setAppPage(1); }} style={{ borderLeftColor: '#2563eb', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.totalEnquiries ?? statsData.totalEnquiries ?? 0}</h2>
                  <p>Total Applications</p>
                </div>
                <div className="cs-kpi-card" onClick={() => { setActiveTab('loans'); setAppPage(1); }} style={{ borderLeftColor: '#6366f1', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.underProcess ?? statsData.underProcess ?? 0}</h2>
                  <p>In Verification</p>
                </div>
                <div className="cs-kpi-card" onClick={() => { setActiveTab('loans'); setAppPage(1); }} style={{ borderLeftColor: '#10b981', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.approved ?? statsData.approved ?? 0}</h2>
                  <p>Approved Files</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('documents')} style={{ borderLeftColor: '#f59e0b', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.docsPending ?? statsData.docsPending ?? 0}</h2>
                  <p>Pending KYC Docs</p>
                </div>
                <div className="cs-kpi-card" onClick={() => { setActiveTab('cards'); setAppPage(1); }} style={{ borderLeftColor: '#8b5cf6', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.totalCards ?? statsData.totalCards ?? cards.length}</h2>
                  <p>Credit Cards</p>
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
                              style={{ padding: '12px 10px', fontSize: '13px', fontWeight: 700, color: '#7c3aed', cursor: 'pointer', textDecoration: 'underline' }}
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
                            ☕ No tasks assigned yet for today. When admin assigns a task, it will appear here in real-time.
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
                    {(data?.timeline && data.timeline.length > 0 ? data.timeline : [
                      { time: '09:05 AM', text: 'Logged in to Financial workspace', type: 'login', status: 'Active', note: 'Session initiated' },
                      { time: '09:40 AM', text: 'Started: Verify income docs for Rajesh Kumar', type: 'task', status: 'In Progress', note: 'Salary slip and Bank statements reviewed' },
                      { time: '11:20 AM', text: 'Completed: Upload PAN & Aadhaar for Platinum card', type: 'task', status: 'Completed', note: 'KYC verified with issuing partner' },
                      { time: '01:10 PM', text: 'Break started (30 min)', type: 'break', status: 'On break', note: 'Lunch break' },
                      { time: '02:40 PM', text: 'Submitted: Personal Loan file to underwriting', type: 'task', status: 'Completed', note: 'File moved to credit assessment stage' }
                    ]).map((act, idx, arr) => {
                      const timeStr = act.time
                        ? (act.time.includes('AM') || act.time.includes('PM')
                            ? act.time
                            : new Date(act.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
                        : '09:00 AM';

                      return (
                        <div key={idx} className="cs-timeline-item">
                          {idx < arr.length - 1 && <div className="cs-timeline-line" />}
                          <div className="cs-timeline-dot" style={{ background: '#8b5cf6' }} />
                          <div className="cs-timeline-text" style={{ width: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                              <span className="cs-timeline-time" style={{ color: '#8b5cf6', fontWeight: 700, fontSize: '13px', whiteSpace: 'nowrap' }}>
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
                                  borderLeft: '3px solid #8b5cf6',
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
                {/* 1. Application Funnel Progress Bars */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 18px 0' }}>Application processing pipeline</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
                    {[
                      { name: 'Total Inquiries', value: statsData.totalEnquiries || 14, total: Math.max(1, statsData.totalEnquiries || 14) },
                      { name: 'In Verification', value: statsData.underProcess || 6, total: Math.max(1, statsData.totalEnquiries || 14) },
                      { name: 'Docs Pending', value: statsData.docsPending || 4, total: Math.max(1, statsData.totalEnquiries || 14) },
                      { name: 'Approved Files', value: statsData.approved || 4, total: Math.max(1, statsData.totalEnquiries || 14) }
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
                              background: '#8b5cf6',
                              borderRadius: '4px',
                              transition: 'width 0.4s ease'
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Applications Processed This Week (BarChart) */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 14px 0' }}>Applications processed this week</h3>
                  <div style={{ height: 180, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { day: 'Mon', count: Math.max(1, Math.round((statsData.totalEnquiries || 10) * 0.15)) },
                          { day: 'Tue', count: Math.max(3, Math.round((statsData.totalEnquiries || 10) * 0.25)) },
                          { day: 'Wed', count: Math.max(2, Math.round((statsData.totalEnquiries || 10) * 0.20)) },
                          { day: 'Thu', count: Math.max(4, Math.round((statsData.totalEnquiries || 10) * 0.30)) },
                          { day: 'Fri', count: Math.max(2, Math.round((statsData.totalEnquiries || 10) * 0.10)) }
                        ]}
                        margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                      >
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis hide />
                        <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="count" fill="#8b5cf6" barSize={26} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 3. Product Breakdown Donut Chart */}
                <div className="cs-panel-card">
                  <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: '#0f172a', margin: '0 0 14px 0' }}>Product distribution</h3>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', height: 180 }}>
                    <div style={{ position: 'relative', width: 140, height: 140 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statsData?.productData?.length > 0 ? statsData.productData : [
                              { name: 'Personal Loans', value: statsData.totalLoans || 8 },
                              { name: 'Credit Cards', value: statsData.totalCards || 4 }
                            ]}
                            cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={4} dataKey="value"
                          >
                            {(statsData?.productData?.length > 0 ? statsData.productData : [
                              { name: 'Personal Loans', value: 8 },
                              { name: 'Credit Cards', value: 4 }
                            ]).map((entry, index) => (
                              <Cell key={`fc-${index}`} fill={['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'][index % 5]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#8b5cf6' }} />
                        <span>Loans ({statsData.totalLoans})</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#3b82f6' }} />
                        <span>Cards ({statsData.totalCards})</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} />
                        <span>Approved ({statsData.approved})</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ================= VIEW: TASKS DEDICATED PAGE ================= */}
          {activeTab === 'tasks' && (
            <EmployeeTasksSection
              tasks={tasks}
              title="📋 Financial Tasks Management"
              subtitle="Manage loan verification, credit underwriting, and KYC tasks assigned by Admin"
              accentColor="#7c3aed"
              accentTintBg="#faf5ff"
              accentTintText="#6b21a8"
              onUpdateTask={handleTaskAction}
            />
          )}

          {/* SEPARATED LOANS & CREDIT CARDS VIEWS */}
          {(activeTab === 'loans' || activeTab === 'cards') && (
            <div>
              {/* TOTAL STATS KPI CARDS AT TOP */}
              <div className="cards-row-kpi-5" style={{ marginBottom: 22 }}>
                <div className="cs-kpi-card" style={{ borderLeftColor: '#2563eb' }}>
                  <h2>{statsData?.kpi?.totalEnquiries ?? statsData.totalEnquiries ?? (loans.length + cards.length)}</h2>
                  <p>Total Applications</p>
                </div>
                <div className="cs-kpi-card" onClick={() => { setActiveTab('loans'); setAppPage(1); }} style={{ borderLeftColor: '#7c3aed', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.totalLoans ?? statsData.totalLoans ?? loans.length}</h2>
                  <p>Total Loan Apps</p>
                </div>
                <div className="cs-kpi-card" onClick={() => { setActiveTab('cards'); setAppPage(1); }} style={{ borderLeftColor: '#0284c7', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.totalCards ?? statsData.totalCards ?? cards.length}</h2>
                  <p>Total Credit Cards</p>
                </div>
                <div className="cs-kpi-card" style={{ borderLeftColor: '#10b981' }}>
                  <h2>{statsData?.kpi?.approved ?? statsData.approved ?? 0}</h2>
                  <p>Approved Files</p>
                </div>
                <div className="cs-kpi-card" onClick={() => setActiveTab('documents')} style={{ borderLeftColor: '#f59e0b', cursor: 'pointer' }}>
                  <h2>{statsData?.kpi?.docsPending ?? statsData.docsPending ?? 0}</h2>
                  <p>Pending KYC Docs</p>
                </div>
              </div>

              <div className="greeting-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h1 style={{ margin: 0 }}>
                    {activeTab === 'loans' ? '🏦 Loan Applications' : '💳 Credit Card Applications'}
                  </h1>
                  <p style={{ margin: 0, color: '#64748b' }}>
                    {activeTab === 'loans'
                      ? 'Review, process, and approve customer loan requests — click any applicant to view details'
                      : 'Review, process, and approve credit card applications — click any applicant to view details'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {activeTab === 'loans' ? (
                    <button onClick={() => setShowLoanModal(true)} style={{ background: '#7c3aed', color: '#fff', padding: '10px 16px', borderRadius: 8, border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>+ New Loan</button>
                  ) : (
                    <button onClick={() => setShowCardModal(true)} style={{ background: '#2563eb', color: '#fff', padding: '10px 16px', borderRadius: 8, border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>+ New Credit Card</button>
                  )}
                </div>
              </div>

              {/* FILTER & SEARCH BAR */}
              <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
                  <svg
                    style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#64748b' }}
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    placeholder={activeTab === 'loans' ? 'Search loans by applicant, phone, city, or loan type...' : 'Search credit cards by applicant, mobile, email, city, or card...'}
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setAppPage(1); }}
                    style={{
                      width: '100%',
                      padding: '9px 32px 9px 36px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13.5,
                      background: '#ffffff',
                      outline: 'none',
                      color: '#0f172a',
                      boxSizing: 'border-box'
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); setAppPage(1); }}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        border: 'none',
                        background: '#e2e8f0',
                        borderRadius: '50%',
                        width: 18,
                        height: 18,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#64748b',
                        fontSize: 11
                      }}
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setAppPage(1); }}
                  style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14, background: '#fff' }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="New">New</option>
                  <option value="Documents Pending">Documents Pending</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Under Process">Under Process</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div className="panel-card" style={{ marginTop: 15 }}>
                <div className="panel-title">
                  <span>
                    {activeTab === 'loans'
                      ? `Loan Applications (${filteredLoans.length})`
                      : `Credit Card Applications (${filteredCards.length})`}
                  </span>
                </div>

                {activeList.length === 0 ? (
                  <p style={{ color: '#94a3b8', textAlign: 'center', padding: 35 }}>
                    {activeTab === 'loans' ? 'No loan applications found matching criteria.' : 'No credit card applications found matching criteria.'}
                  </p>
                ) : activeTab === 'loans' ? (
                  /* LOANS TABLE */
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Applicant Name</th>
                        <th>Loan Type</th>
                        <th>Loan Amount</th>
                        <th>City</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentApps.map(item => (
                        <tr key={`Loan-${item.id}`}>
                          <td>
                            <span style={{ background: '#eff6ff', color: '#1e40af', padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
                              LOAN-{item.id}
                            </span>
                          </td>
                          <td>
                            <strong
                              onClick={() => setViewApp(item)}
                              style={{ fontSize: 14, color: '#1e40af', cursor: 'pointer', textDecoration: 'underline' }}
                              title="Click to view loan application details"
                            >
                              {item.applicant_name}
                            </strong>
                            <div style={{ fontSize: 12, color: '#64748b' }}>
                              📞 {item.contact_details}
                              {item.customer_email ? ` · ${item.customer_email}` : ''}
                            </div>
                          </td>
                          <td>
                            <span style={{ background: '#dbeafe', color: '#1e40af', padding: '3px 8px', borderRadius: 6, fontSize: 11.5, fontWeight: 600 }}>
                              🏦 {item.loan_type}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700, color: '#0f172a' }}>{item.displayAmount}</td>
                          <td>{item.city || '—'}</td>
                          <td style={{ fontSize: 12.5, color: '#64748b' }}>
                            {item.application_date || item.created_at
                              ? new Date(item.application_date || item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                              : '—'}
                          </td>
                          <td>{getStatusBadge(item.status)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <button
                                onClick={() => setViewApp(item)}
                                title="View application details"
                                style={{ padding: '5px 9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 6, fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                              >
                                View
                              </button>
                              <select
                                value={item.status}
                                onChange={(e) => handleStatusChange('loan', item.id, e.target.value)}
                                style={{ padding: '5px', borderRadius: '5px', fontSize: '12px' }}
                              >
                                {['New', 'Documents Pending', 'Submitted', 'Under Process', 'Approved', 'Rejected', 'Closed'].map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <button
                                onClick={() => openUploadForApp('loan', item.id)}
                                title="Upload KYC Document"
                                style={{ padding: '5px 9px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 6, fontSize: 11.5, cursor: 'pointer', fontWeight: 600 }}
                              >
                                📤 Doc
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  /* CREDIT CARDS TABLE */
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Applicant Name</th>
                        <th>Card Product</th>
                        <th>Monthly Income</th>
                        <th>City</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentApps.map(item => (
                        <tr key={`CreditCard-${item.id}`}>
                          <td>
                            <span style={{ background: '#faf5ff', color: '#7e22ce', padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
                              CARD-{item.id}
                            </span>
                          </td>
                          <td>
                            <strong
                              onClick={() => setViewApp(item)}
                              style={{ fontSize: 14, color: '#1e40af', cursor: 'pointer', textDecoration: 'underline' }}
                              title="Click to view credit card application details"
                            >
                              {item.applicant_name}
                            </strong>
                            <div style={{ fontSize: 12, color: '#64748b' }}>
                              📞 {item.mobile_number}
                              {(item.email || item.customer_email) ? ` · ${item.email || item.customer_email}` : ''}
                            </div>
                          </td>
                          <td>
                            <span style={{ background: '#f3e8ff', color: '#7e22ce', padding: '3px 8px', borderRadius: 6, fontSize: 11.5, fontWeight: 600 }}>
                              💳 {item.required_product}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700, color: '#0f172a' }}>{item.displayAmount}</td>
                          <td>{item.city || '—'}</td>
                          <td style={{ fontSize: 12.5, color: '#64748b' }}>
                            {item.application_date || item.created_at
                              ? new Date(item.application_date || item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                              : '—'}
                          </td>
                          <td>{getStatusBadge(item.status)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <button
                                onClick={() => setViewApp(item)}
                                title="View application details"
                                style={{ padding: '5px 9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 6, fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                              >
                                View
                              </button>
                              <select
                                value={item.status}
                                onChange={(e) => handleStatusChange('card', item.id, e.target.value)}
                                style={{ padding: '5px', borderRadius: '5px', fontSize: '12px' }}
                              >
                                {['New', 'Documents Pending', 'Submitted', 'Under Process', 'Approved', 'Rejected', 'Closed'].map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <button
                                onClick={() => openUploadForApp('card', item.id)}
                                title="Upload KYC Document"
                                style={{ padding: '5px 9px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontSize: 11.5, cursor: 'pointer', fontWeight: 600 }}
                              >
                                📤 Doc
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {/* PAGINATION CONTROLS */}
                <PaginationControls
                  currentPage={appPage}
                  totalItems={activeList.length}
                  itemsPerPage={appsPerPage}
                  onPageChange={setAppPage}
                  itemLabel={activeTab === 'loans' ? 'loan applications' : 'credit card applications'}
                  accentColor="#2563eb"
                />
              </div>
            </div>
          )}

          {/* CUSTOMER ENQUIRIES VIEW (Customer-wise Complete Profile & Application History) */}
          {activeTab === 'enquiries' && (() => {
            // Group all loans & credit cards by unique customer (email or phone)
            const customerMap = new Map();
            const upsertCustomer = (record, type) => {
              const email = (record.customer_email || record.email || '').trim().toLowerCase();
              const phone = (record.contact_details || record.mobile_number || '').trim();
              const key = email || phone || `name-${(record.applicant_name || '').trim().toLowerCase()}`;

              if (!customerMap.has(key)) {
                customerMap.set(key, {
                  key,
                  applicant_name: record.applicant_name || 'Customer',
                  customer_email: record.customer_email || record.email || '',
                  contact_details: record.contact_details || record.mobile_number || '',
                  city: record.city || '',
                  loansCount: 0,
                  cardsCount: 0,
                  approvedCount: 0,
                  latestDate: record.application_date || record.created_at || null,
                  latestProduct: type === 'Loan' ? record.loan_type : record.required_product,
                  latestStatus: record.status || 'New'
                });
              }

              const entry = customerMap.get(key);
              if (type === 'Loan') entry.loansCount += 1;
              else entry.cardsCount += 1;
              if (record.status === 'Approved') entry.approvedCount += 1;
              if (!entry.customer_email && (record.customer_email || record.email)) {
                entry.customer_email = record.customer_email || record.email;
              }
              if (!entry.contact_details && (record.contact_details || record.mobile_number)) {
                entry.contact_details = record.contact_details || record.mobile_number;
              }
              if (!entry.city && record.city) entry.city = record.city;

              const recTime = new Date(record.application_date || record.created_at || 0).getTime();
              const curTime = new Date(entry.latestDate || 0).getTime();
              if (recTime >= curTime) {
                entry.latestDate = record.application_date || record.created_at;
                entry.latestProduct = type === 'Loan' ? record.loan_type : record.required_product;
                entry.latestStatus = record.status || 'New';
              }
            };

            loans.forEach(l => upsertCustomer(l, 'Loan'));
            cards.forEach(c => upsertCustomer(c, 'CreditCard'));

            const allCustomers = Array.from(customerMap.values())
              .sort((a, b) => new Date(b.latestDate || 0) - new Date(a.latestDate || 0))
              .filter(c => {
                if (!enquirySearch.trim()) return true;
                const q = enquirySearch.toLowerCase();
                return (
                  (c.applicant_name || '').toLowerCase().includes(q) ||
                  (c.customer_email || '').toLowerCase().includes(q) ||
                  (c.contact_details || '').toLowerCase().includes(q) ||
                  (c.city || '').toLowerCase().includes(q)
                );
              });

            return (
              <div>
                <div className="greeting-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h1 style={{ margin: 0 }}>📄 Customer Enquiries & Complete History</h1>
                    <p style={{ margin: 0, color: '#64748b' }}>Click any customer name to view their complete Loan & Credit Card application history</p>
                  </div>
                  <div style={{ position: 'relative', minWidth: 280 }}>
                    <input
                      type="text"
                      placeholder="Search customer by name, email, phone, city..."
                      value={enquirySearch}
                      onChange={(e) => setEnquirySearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 14px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: 13.5,
                        background: '#ffffff',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                <div className="panel-card" style={{ marginTop: 20 }}>
                  <div className="panel-title">
                    <span>All Customers ({allCustomers.length})</span>
                  </div>
                  {allCustomers.length === 0 ? (
                    <p style={{ color: '#94a3b8', textAlign: 'center', padding: 30 }}>No customer records found.</p>
                  ) : (
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Customer Name</th>
                          <th>Contact & Email</th>
                          <th>City</th>
                          <th>Total Applications</th>
                          <th>Latest Request</th>
                          <th>Latest Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allCustomers.map(cust => (
                          <tr key={cust.key}>
                            <td>
                              <strong
                                onClick={() => handleOpenCustomerHistory(cust)}
                                style={{ cursor: 'pointer', color: '#7c3aed', textDecoration: 'underline', fontSize: 14 }}
                                title="Click to view complete Loan & Credit Card history"
                              >
                                {cust.applicant_name}
                              </strong>
                            </td>
                            <td>
                              <div style={{ fontSize: 13, color: '#0f172a', fontWeight: 600 }}>📞 {cust.contact_details || '—'}</div>
                              {cust.customer_email && <div style={{ fontSize: 12, color: '#64748b' }}>📧 {cust.customer_email}</div>}
                            </td>
                            <td>{cust.city || '—'}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ background: '#dbeafe', color: '#1e40af', padding: '3px 8px', borderRadius: 6, fontSize: 11.5, fontWeight: 700 }}>
                                  🏦 {cust.loansCount} {cust.loansCount === 1 ? 'Loan' : 'Loans'}
                                </span>
                                <span style={{ background: '#f3e8ff', color: '#7e22ce', padding: '3px 8px', borderRadius: 6, fontSize: 11.5, fontWeight: 700 }}>
                                  💳 {cust.cardsCount} {cust.cardsCount === 1 ? 'Card' : 'Cards'}
                                </span>
                              </div>
                            </td>
                            <td style={{ fontSize: 13, color: '#334155', fontWeight: 600 }}>
                              {cust.latestProduct || '—'}
                              <div style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 400 }}>
                                {cust.latestDate ? new Date(cust.latestDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                              </div>
                            </td>
                            <td>{getStatusBadge(cust.latestStatus)}</td>
                            <td>
                              <button
                                onClick={() => handleOpenCustomerHistory(cust)}
                                style={{ padding: '6px 12px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                              >
                                📋 Full History
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            );
          })()}

          {/* DOCUMENTS VIEW (Shows Pending Documents + Uploaded Repository) */}
          {activeTab === 'documents' && (
            <div>
              <div className="greeting-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h1 style={{ margin: 0 }}>📁 KYC & Document Verification</h1>
                  <p style={{ margin: 0, color: '#64748b' }}>Manage KYC documents, collection status, and customer file verification</p>
                </div>
                <button
                  onClick={() => {
                    setUploadDocFile(null);
                    setShowUploadDocModal(true);
                  }}
                  style={{ background: '#7c3aed', color: '#fff', padding: '10px 18px', borderRadius: 8, border: 'none', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  📤 Upload KYC Document
                </button>
              </div>

              {/* 1. Pending Documents Alert Table */}
              <div className="panel-card" style={{ marginTop: 20 }}>
                <div className="panel-title">
                  <span>⏳ Applications Requiring Documents ({loans.filter(l => l.status === 'Documents Pending').length + cards.filter(c => c.status === 'Documents Pending').length})</span>
                </div>
                <table className="dash-table">
                  <thead>
                    <tr><th>Applicant</th><th>Application Type</th><th>Required Documents</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {loans.filter(l => l.status === 'Documents Pending').map(l => (
                      <tr key={`pending-l-${l.id}`}>
                        <td><strong>{l.applicant_name}</strong><div style={{fontSize:12, color:'#64748b'}}>{l.contact_details}</div></td>
                        <td><span style={{ background: '#dbeafe', color: '#1e40af', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>🏦 {l.loan_type}</span></td>
                        <td>{l.required_documents || 'Standard KYC (PAN, Aadhar, Income Proof)'}</td>
                        <td>{getStatusBadge(l.status)}</td>
                        <td>
                          <button
                            onClick={() => openUploadForApp('loan', l.id)}
                            style={{ padding: '6px 12px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                          >
                            📤 Upload Doc
                          </button>
                        </td>
                      </tr>
                    ))}
                    {cards.filter(c => c.status === 'Documents Pending').map(c => (
                      <tr key={`pending-c-${c.id}`}>
                        <td><strong>{c.applicant_name}</strong><div style={{fontSize:12, color:'#64748b'}}>{c.mobile_number}</div></td>
                        <td><span style={{ background: '#f3e8ff', color: '#7e22ce', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>💳 {c.required_product}</span></td>
                        <td>{c.required_documents || 'PAN, Aadhar, Income Proof'}</td>
                        <td>{getStatusBadge(c.status)}</td>
                        <td>
                          <button
                            onClick={() => openUploadForApp('card', c.id)}
                            style={{ padding: '6px 12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                          >
                            📤 Upload Doc
                          </button>
                        </td>
                      </tr>
                    ))}
                    {loans.filter(l => l.status === 'Documents Pending').length === 0 && cards.filter(c => c.status === 'Documents Pending').length === 0 && (
                      <tr><td colSpan="5" style={{textAlign: 'center', padding: 20, color: '#10b981', fontWeight: 600 }}>✅ All active applications have completed KYC documentation!</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* 2. Uploaded Documents Repository Table */}
              <div className="panel-card" style={{ marginTop: 24 }}>
                <div className="panel-title">
                  <span>📄 Uploaded KYC Documents Repository ({documentsList.length})</span>
                </div>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Applicant Name</th>
                      <th>Application Type</th>
                      <th>Document Type</th>
                      <th>Uploaded On</th>
                      <th>Uploaded By</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentsList.length === 0 ? (
                      <tr><td colSpan="6" style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>No KYC documents uploaded yet. Click "+ Upload KYC Document" to attach files.</td></tr>
                    ) : (
                      documentsList.map(doc => (
                        <tr key={doc.id}>
                          <td><strong>{doc.applicant_name || 'N/A'}</strong></td>
                          <td>
                            <span style={{ background: doc.reference_type === 'Loan' ? '#dbeafe' : '#f3e8ff', color: doc.reference_type === 'Loan' ? '#1e40af' : '#7e22ce', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
                              {doc.reference_type === 'Loan' ? '🏦 Loan' : '💳 Credit Card'}
                            </span>
                          </td>
                          <td><strong>{doc.document_type}</strong></td>
                          <td>{new Date(doc.uploaded_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                          <td>{doc.uploader_name || 'Executive'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <a
                                href={getDocumentUrl(doc.file_path)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ padding: '5px 10px', background: '#2563eb', color: '#fff', borderRadius: 6, fontSize: 12, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              >
                                👁️ View File
                              </a>
                              <button
                                onClick={() => handleDeleteDoc(doc.id)}
                                style={{ padding: '5px 10px', background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* WORKLOG VIEW */}
          {activeTab === 'worklog' && <EmployeeWorkLogSection workLogs={workLogs} />}

        </div>
      </main>

      {/* MODAL: NEW LOAN */}
      {showLoanModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: 30, borderRadius: 12, width: 500, maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0 }}>🏦 New Loan Application</h2>
            <form onSubmit={handleCreateLoan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input required placeholder="Applicant Name" value={loanForm.applicant_name} onChange={e => setLoanForm({...loanForm, applicant_name: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <input required placeholder="Contact (Phone)" value={loanForm.contact_details} onChange={e => setLoanForm({...loanForm, contact_details: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <select value={loanForm.loan_type} onChange={e => setLoanForm({...loanForm, loan_type: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }}>
                  <option value="Personal Loan">Personal Loan</option><option value="Business Loan">Business Loan</option><option value="Vehicle Loan">Vehicle Loan</option><option value="Other">Other</option>
                </select>
                <select value={loanForm.employment_type} onChange={e => setLoanForm({...loanForm, employment_type: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }}>
                  <option value="Salaried">Salaried</option><option value="Self-Employed">Self-Employed</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input required type="number" placeholder="Loan Amount" value={loanForm.loan_amount_requested} onChange={e => setLoanForm({...loanForm, loan_amount_requested: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
                <input type="number" placeholder="Monthly Income" value={loanForm.income_info} onChange={e => setLoanForm({...loanForm, income_info: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              </div>
              <input placeholder="City" value={loanForm.city} onChange={e => setLoanForm({...loanForm, city: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <input placeholder="Purpose" value={loanForm.purpose} onChange={e => setLoanForm({...loanForm, purpose: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <textarea placeholder="Required Documents" value={loanForm.required_documents} onChange={e => setLoanForm({...loanForm, required_documents: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <div style={{ display: 'flex', gap: 10 }}><button type="submit" style={{ flex: 1, padding: 12, background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>Create</button><button type="button" onClick={() => setShowLoanModal(false)} style={{ flex: 1, padding: 12, background: '#eee', border: 'none', borderRadius: 6 }}>Cancel</button></div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW CREDIT CARD */}
      {showCardModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: 30, borderRadius: 12, width: 500, maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0 }}>💳 New Credit Card Application</h2>
            <form onSubmit={handleCreateCard} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input required placeholder="Applicant Name" value={cardForm.applicant_name} onChange={e => setCardForm({...cardForm, applicant_name: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input required placeholder="Mobile Number" value={cardForm.mobile_number} onChange={e => setCardForm({...cardForm, mobile_number: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
                <input type="email" placeholder="Email" value={cardForm.email} onChange={e => setCardForm({...cardForm, email: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <select value={cardForm.employment_type} onChange={e => setCardForm({...cardForm, employment_type: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }}>
                  <option value="Salaried">Salaried</option><option value="Self-Employed">Self-Employed</option>
                </select>
                <input type="number" placeholder="Monthly Income" value={cardForm.monthly_income} onChange={e => setCardForm({...cardForm, monthly_income: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input placeholder="City" value={cardForm.city} onChange={e => setCardForm({...cardForm, city: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
                <select value={cardForm.required_product} onChange={e => setCardForm({...cardForm, required_product: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }}>
                  <option value="Platinum Card">Platinum Card</option><option value="Gold Card">Gold Card</option><option value="Signature Card">Signature Card</option>
                </select>
              </div>
              <textarea placeholder="Required Documents" value={cardForm.required_documents} onChange={e => setCardForm({...cardForm, required_documents: e.target.value})} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 6 }} />
              <div style={{ display: 'flex', gap: 10 }}><button type="submit" style={{ flex: 1, padding: 12, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>Create</button><button type="button" onClick={() => setShowCardModal(false)} style={{ flex: 1, padding: 12, background: '#eee', border: 'none', borderRadius: 6 }}>Cancel</button></div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UPLOAD KYC DOCUMENT */}
      {showUploadDocModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(3px)' }}>
          <div style={{ background: '#fff', padding: 28, borderRadius: 14, width: 520, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <h2 style={{ marginTop: 0, fontSize: 20, color: '#1e293b' }}>📤 Upload KYC Document</h2>
            <p style={{ marginTop: -8, marginBottom: 18, color: '#64748b', fontSize: 13 }}>Attach customer identification, income proof, or banking records</p>
            <form onSubmit={handleUploadKYCDoc} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 5 }}>Select Application / Applicant *</label>
                <select
                  required
                  value={`${uploadDocForm.reference_type}-${uploadDocForm.reference_id}`}
                  onChange={(e) => {
                    const [refType, refId] = e.target.value.split('-');
                    setUploadDocForm({ ...uploadDocForm, reference_type: refType, reference_id: refId });
                  }}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 13.5, background: '#fff' }}
                >
                  <option value="">-- Choose Applicant --</option>
                  <optgroup label="🏦 Loan Applications">
                    {loans.map(l => (
                      <option key={`l-${l.id}`} value={`Loan-${l.id}`}>
                        {l.applicant_name} ({l.loan_type} - {l.status})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="💳 Credit Card Applications">
                    {cards.map(c => (
                      <option key={`c-${c.id}`} value={`CreditCard-${c.id}`}>
                        {c.applicant_name} ({c.required_product} - {c.status})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 5 }}>Document Type *</label>
                  <select
                    value={uploadDocForm.document_type}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, document_type: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 13.5, background: '#fff' }}
                  >
                    <option value="PAN Card">PAN Card</option>
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="Salary Slip (3 Months)">Salary Slip (3 Months)</option>
                    <option value="Bank Statement (6 Months)">Bank Statement (6 Months)</option>
                    <option value="Form 16 / ITR">Form 16 / ITR</option>
                    <option value="Address Proof">Address Proof</option>
                    <option value="Business Registration / GST">Business Registration / GST</option>
                    <option value="Other KYC Document">Other KYC Document</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 5 }}>Update Application Status</label>
                  <select
                    value={uploadDocForm.update_status}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, update_status: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 13.5, background: '#fff' }}
                  >
                    <option value="Submitted">Mark as Submitted</option>
                    <option value="Under Process">Mark as Under Process</option>
                    <option value="Documents Pending">Keep as Documents Pending</option>
                    <option value="">Don't Change Status</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 5 }}>Choose File (PDF, Word, or Image) *</label>
                <input
                  required
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={(e) => setUploadDocFile(e.target.files[0])}
                  style={{ width: '100%', padding: '8px 12px', border: '1.5px dashed #7c3aed', borderRadius: 8, fontSize: 13, background: '#faf5ff' }}
                />
                {uploadDocFile && (
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b21a8' }}>
                    Selected: <strong>{uploadDocFile.name}</strong> ({(uploadDocFile.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button
                  type="submit"
                  disabled={uploadDocSubmitting}
                  style={{ flex: 1, padding: 12, background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer' }}
                >
                  {uploadDocSubmitting ? 'Uploading...' : '📤 Upload Document'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowUploadDocModal(false)}
                  style={{ flex: 1, padding: 12, background: '#f1f5f9', border: 'none', borderRadius: 8, color: '#475569', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= APPLICATION DETAILS MODAL ================= */}
      {viewApp && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: '#fff', padding: '30px', borderRadius: '16px', width: '100%', maxWidth: '540px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', maxHeight: '90vh', overflowY: 'auto' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '15px', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: 0, color: '#0f172a', fontSize: '20px' }}>{viewApp.typeIcon || '📄'} {viewApp.applicant_name}</h2>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '13.5px' }}>
                  {viewApp.appType === 'Loan' ? `Loan Application #${viewApp.id}` : `Credit Card Application #${viewApp.id}`}
                </p>
              </div>
              <button onClick={() => setViewApp(null)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '18px' }}>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>PRODUCT / CATEGORY</label>
                <p style={{ margin: '4px 0 0', fontWeight: '600', color: '#1e40af' }}>{viewApp.displayType || viewApp.loan_type || viewApp.required_product}</p>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>APPLICATION STATUS</label>
                <div style={{ marginTop: '4px' }}>{getStatusBadge(viewApp.status)}</div>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>CONTACT NUMBER</label>
                <p style={{ margin: '4px 0 0', fontWeight: '600' }}>📞 {viewApp.contact_details || viewApp.mobile_number || 'N/A'}</p>
                {viewApp.email && <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>📧 {viewApp.email}</p>}
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>CITY & REGION</label>
                <p style={{ margin: '4px 0 0', fontWeight: '600' }}>📍 {viewApp.city || 'N/A'}</p>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>EMPLOYMENT TYPE</label>
                <p style={{ margin: '4px 0 0', fontWeight: '600' }}>💼 {viewApp.employment_type || 'Salaried'}</p>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>{viewApp.appType === 'Loan' ? 'REQUESTED AMOUNT' : 'MONTHLY INCOME'}</label>
                <p style={{ margin: '4px 0 0', fontWeight: '700', color: '#059669', fontSize: '15px' }}>{viewApp.displayAmount || (viewApp.loan_amount_requested ? `₹${parseFloat(viewApp.loan_amount_requested).toLocaleString('en-IN')}` : viewApp.monthly_income ? `₹${parseFloat(viewApp.monthly_income).toLocaleString('en-IN')}` : 'N/A')}</p>
              </div>
            </div>

            {viewApp.purpose && (
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '15px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>LOAN PURPOSE</label>
                <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#334155' }}>{viewApp.purpose}</p>
              </div>
            )}

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>REQUIRED / SUBMITTED DOCUMENTS</label>
              <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#334155' }}>{viewApp.required_documents || 'Standard KYC documentation (PAN Card, Aadhaar Card, Income Statement)'}</p>
            </div>

            <div style={{ marginTop: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  const target = viewApp;
                  setViewApp(null);
                  openUploadForApp(target.appType === 'Loan' ? 'loan' : 'card', target.id);
                }}
                style={{ padding: '10px 18px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}
              >
                📤 Upload KYC Document
              </button>
              <button
                type="button"
                onClick={() => setViewApp(null)}
                style={{ padding: '10px 22px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CUSTOMER APPLICATION HISTORY MODAL ================= */}
      {viewCustomerHistory && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050, backdropFilter: 'blur(4px)', padding: '20px' }}>
          <div style={{ background: '#fff', padding: '28px', borderRadius: '16px', width: '100%', maxWidth: '760px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.28)', maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '18px' }}>
              <div>
                <h2 style={{ margin: 0, color: '#0f172a', fontSize: '20px', fontWeight: 800 }}>
                  👤 {viewCustomerHistory.name} — Application History
                </h2>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '13px' }}>
                  {viewCustomerHistory.email ? `📧 ${viewCustomerHistory.email}` : ''}
                  {viewCustomerHistory.email && viewCustomerHistory.contact ? '  ·  ' : ''}
                  {viewCustomerHistory.contact ? `📞 ${viewCustomerHistory.contact}` : ''}
                </p>
              </div>
              <button
                onClick={() => setViewCustomerHistory(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}
              >
                ✕
              </button>
            </div>

            {/* QUICK SUMMARY STRIP */}
            {!loadingHistory && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '18px' }}>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>TOTAL REQUESTS</span>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{customerHistoryList.length}</div>
                </div>
                <div style={{ background: '#eff6ff', padding: '12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                  <span style={{ fontSize: '11px', color: '#1d4ed8', fontWeight: 700 }}>LOANS</span>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#1e40af', marginTop: '2px' }}>{customerHistoryList.filter(h => h.application_type === 'Loan').length}</div>
                </div>
                <div style={{ background: '#faf5ff', padding: '12px', borderRadius: '8px', border: '1px solid #e9d5ff' }}>
                  <span style={{ fontSize: '11px', color: '#7e22ce', fontWeight: 700 }}>CREDIT CARDS</span>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#6b21a8', marginTop: '2px' }}>{customerHistoryList.filter(h => h.application_type === 'Credit Card').length}</div>
                </div>
                <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                  <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 700 }}>APPROVED</span>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#166534', marginTop: '2px' }}>{customerHistoryList.filter(h => h.status === 'Approved').length}</div>
                </div>
              </div>
            )}

            {loadingHistory ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748b', fontSize: '14px' }}>
                Loading complete customer application history...
              </div>
            ) : customerHistoryList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', fontSize: '14px', background: '#f8fafc', borderRadius: '10px' }}>
                No application history records found for this customer.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="dash-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>App ID</th>
                      <th>Application Type</th>
                      <th>Product Type</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerHistoryList.map((h) => (
                      <tr key={h.applicationId}>
                        <td>
                          <span style={{ fontWeight: 700, fontSize: 12.5, color: '#334155' }}>
                            {h.applicationId}
                          </span>
                        </td>
                        <td>
                          <span style={{
                            padding: '3px 9px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 700,
                            background: h.application_type === 'Loan' ? '#dbeafe' : '#f3e8ff',
                            color: h.application_type === 'Loan' ? '#1e40af' : '#7e22ce'
                          }}>
                            {h.application_type === 'Loan' ? '🏦 Loan' : '💳 Credit Card'}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600, color: '#0f172a' }}>{h.product_type}</td>
                        <td style={{ fontWeight: 700, color: '#059669' }}>
                          {h.amount ? `₹${parseFloat(h.amount).toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td>{getStatusBadge(h.status)}</td>
                        <td style={{ fontSize: 12.5, color: '#64748b' }}>
                          {h.application_date || h.created_at
                            ? new Date(h.application_date || h.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
              <button
                onClick={() => setViewCustomerHistory(null)}
                style={{ padding: '9px 20px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#334155', fontWeight: 700, cursor: 'pointer', fontSize: '13px' }}
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}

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