import { useState } from 'react';
import PaginationControls from './PaginationControls';
import { formatDate } from '../utils/formatters';

/**
 * Reusable Tasks management view + View Details & Complete-with-Remarks modals
 * used across IT, CRM, Financial, and Recruitment employee dashboards.
 */
export default function EmployeeTasksSection({
  tasks = [],
  title = '📋 My Tasks Management',
  subtitle = 'Manage and complete tasks assigned by Admin',
  accentColor = '#2563eb',
  accentTintBg = '#eff6ff',
  accentTintText = '#1e40af',
  onUpdateTask,
  itemsPerPage = 6
}) {
  const [taskFilter, setTaskFilter] = useState('ALL');
  const [taskPage, setTaskPage] = useState(1);
  const [viewTask, setViewTask] = useState(null);
  const [completeTaskModal, setCompleteTaskModal] = useState(null);
  const [taskRemarks, setTaskRemarks] = useState('');

  const filteredTasks = (tasks || []).filter((t) => {
    if (taskFilter === 'ALL') return true;
    return t.status === taskFilter;
  });

  const indexOfLastTask = taskPage * itemsPerPage;
  const indexOfFirstTask = indexOfLastTask - itemsPerPage;
  const currentTasks = filteredTasks.slice(indexOfFirstTask, indexOfLastTask);

  const handleConfirmComplete = async () => {
    if (!completeTaskModal) return;
    await onUpdateTask(completeTaskModal.id, 'Completed', taskRemarks);
    setCompleteTaskModal(null);
    setTaskRemarks('');
  };

  return (
    <div>
      <div
        className="greeting-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}
      >
        <div>
          <h1 style={{ margin: 0 }}>{title}</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b' }}>{subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, background: '#e2e8f0', padding: 4, borderRadius: 8 }}>
          {['ALL', 'In Progress', 'Assigned', 'Completed'].map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => {
                setTaskFilter(tab);
                setTaskPage(1);
              }}
              style={{
                padding: '6px 14px',
                border: 'none',
                borderRadius: 6,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                background: taskFilter === tab ? accentColor : 'transparent',
                color: taskFilter === tab ? '#ffffff' : '#475569'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="panel-card" style={{ marginTop: 16 }}>
        <div className="panel-title">
          <span>Tasks List ({filteredTasks.length})</span>
        </div>

        {filteredTasks.length === 0 ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: 35 }}>
            No tasks found in "{taskFilter}"
          </p>
        ) : (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Task Name & Details</th>
                <th>Assigned By</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {currentTasks.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong
                      onClick={() => setViewTask(t)}
                      style={{ fontSize: 14, color: accentColor, cursor: 'pointer', textDecoration: 'underline' }}
                      title="Click to view full task details"
                    >
                      {t.title}
                    </strong>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                      {t.description || 'No description provided'}
                    </div>
                  </td>
                  <td>{t.assigned_by_name || 'Admin'}</td>
                  <td>
                    <span className={`priority-badge ${(t.priority || 'medium').toLowerCase()}`}>
                      {t.priority || 'Medium'}
                    </span>
                  </td>
                  <td>
                    <span className={`task-status-badge ${(t.status || 'Assigned').toLowerCase().replace(' ', '-')}`}>
                      {t.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setViewTask(t)}
                        style={{
                          padding: '5px 10px',
                          background: accentTintBg,
                          color: accentTintText,
                          border: `1px solid ${accentColor}33`,
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        View
                      </button>
                      {t.status === 'Assigned' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTask(t.id, 'In Progress')}
                          className="btn-action-task start"
                        >
                          Start
                        </button>
                      )}
                      {t.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={() => setCompleteTaskModal(t)}
                          className="btn-action-task complete"
                        >
                          Complete
                        </button>
                      )}
                      {t.status === 'Completed' && (
                        <span style={{ color: '#16a34a', fontWeight: 700, fontSize: 13 }}>✓ Done</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <PaginationControls
          currentPage={taskPage}
          totalItems={filteredTasks.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setTaskPage}
          itemLabel="tasks"
          accentColor={accentColor}
        />
      </div>

      {/* VIEW TASK DETAILS MODAL */}
      {viewTask && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '30px',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '520px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: '15px',
                marginBottom: '20px'
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: '#0f172a', fontSize: '20px' }}>📋 {viewTask.title}</h2>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '13.5px' }}>
                  Task Details & Tracking #{viewTask.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewTask(null)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '18px' }}>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>ASSIGNED BY</label>
                <p style={{ margin: '4px 0 0', fontWeight: '600', color: '#334155' }}>
                  👤 {viewTask.assigned_by_name || 'Admin'}
                </p>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>PRIORITY LEVEL</label>
                <div style={{ marginTop: '4px' }}>
                  <span className={`priority-badge ${(viewTask.priority || 'medium').toLowerCase()}`}>
                    {viewTask.priority || 'Medium'}
                  </span>
                </div>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>TASK STATUS</label>
                <div style={{ marginTop: '4px' }}>
                  <span className={`task-status-badge ${(viewTask.status || 'assigned').toLowerCase().replace(' ', '-')}`}>
                    {viewTask.status}
                  </span>
                </div>
              </div>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>DUE DATE / TIME</label>
                <p style={{ margin: '4px 0 0', fontWeight: '600', color: '#dc2626' }}>
                  ⏰ {viewTask.due_time || (viewTask.due_at ? formatDate(viewTask.due_at) : viewTask.due_date || 'Today, 05:00 PM')}
                </p>
              </div>
            </div>

            <div
              style={{
                background: '#f8fafc',
                padding: '14px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                marginBottom: '16px'
              }}
            >
              <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>
                TASK DESCRIPTION & REQUIREMENTS
              </label>
              <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                {viewTask.description || 'No detailed instructions provided. Please follow standard operational guidelines.'}
              </p>
            </div>

            {viewTask.remarks && (
              <div
                style={{
                  background: '#f8fafc',
                  padding: '14px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '16px'
                }}
              >
                <label style={{ fontSize: '11px', color: '#64748b', fontWeight: 'bold' }}>REMARKS / RESOLUTION</label>
                <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: '#334155' }}>{viewTask.remarks}</p>
              </div>
            )}

            <div style={{ marginTop: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                {viewTask.status === 'Assigned' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTask(viewTask.id, 'In Progress');
                      setViewTask(null);
                    }}
                    style={{
                      padding: '9px 18px',
                      background: accentColor,
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    Start Task
                  </button>
                )}
                {viewTask.status === 'In Progress' && (
                  <button
                    type="button"
                    onClick={() => {
                      const t = viewTask;
                      setViewTask(null);
                      setCompleteTaskModal(t);
                    }}
                    style={{
                      padding: '9px 18px',
                      background: '#16a34a',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    Complete Task
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewTask(null)}
                style={{
                  padding: '9px 18px',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#334155',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPLETE TASK WITH REMARKS MODAL */}
      {completeTaskModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            backdropFilter: 'blur(4px)'
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '28px',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '460px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
            }}
          >
            <h3 style={{ margin: '0 0 8px', color: '#0f172a', fontSize: '18px' }}>✅ Complete Task</h3>
            <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: '13px' }}>
              Add completion notes or remarks for: <strong>{completeTaskModal.title}</strong>
            </p>
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                Completion Remarks / Summary
              </label>
              <textarea
                value={taskRemarks}
                onChange={(e) => setTaskRemarks(e.target.value)}
                placeholder="Enter outcome, resolution steps, or verification summary..."
                rows="4"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => {
                  setCompleteTaskModal(null);
                  setTaskRemarks('');
                }}
                style={{
                  padding: '9px 18px',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#475569',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmComplete}
                style={{
                  padding: '9px 20px',
                  background: '#16a34a',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '13px'
                }}
              >
                ✓ Confirm Completion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
