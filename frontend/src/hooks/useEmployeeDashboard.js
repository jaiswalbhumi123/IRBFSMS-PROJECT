import { useState, useEffect, useCallback } from 'react';
import { employeeService } from '../services/employeeService';
import { toast } from 'react-toastify';

/**
 * Shared business-logic hook for employee dashboards (IT, CRM, Financial, Recruitment).
 * Handles dashboard polling, attendance work-log fetching, and task status updates.
 */
export function useEmployeeDashboard({ pollIntervalMs = 15000 } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [workLogs, setWorkLogs] = useState([]);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await employeeService.getDashboardData();
      setData(res);
    } catch (err) {
      console.error('Failed to load employee dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWorkLog = useCallback(async () => {
    try {
      const res = await employeeService.getWorkLog();
      setWorkLogs(Array.isArray(res?.sessions) ? res.sessions : []);
    } catch (err) {
      console.error('Failed to load work logs:', err);
      setWorkLogs([]);
    }
  }, []);

  const handleTaskAction = useCallback(
    async (taskId, newStatus, remarks = null) => {
      try {
        await employeeService.updateTaskStatus(taskId, { status: newStatus, remarks });
        await fetchDashboard();
        toast.success(`Task marked as ${newStatus}`);
        return true;
      } catch (err) {
        console.error('Failed to update task:', err);
        toast.error(err.response?.data?.message || 'Failed to update task status');
        return false;
      }
    },
    [fetchDashboard]
  );

  useEffect(() => {
    fetchDashboard();
    fetchWorkLog();
    const timer = setInterval(fetchDashboard, pollIntervalMs);
    return () => clearInterval(timer);
  }, [fetchDashboard, fetchWorkLog, pollIntervalMs]);

  return {
    data,
    loading,
    workLogs,
    fetchDashboard,
    fetchWorkLog,
    handleTaskAction
  };
}
