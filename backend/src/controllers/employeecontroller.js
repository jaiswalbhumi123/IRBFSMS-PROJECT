const pool = require('../config/db');
const { broadcastEvent } = require('../utils/realtime');

// Helper to get active session
async function getActiveSession(userId, sessionId) {
  if (sessionId) {
    const [sessions] = await pool.query('SELECT * FROM sessions WHERE id = ? AND user_id = ?', [sessionId, userId]);
    if (sessions.length > 0) return sessions[0];
  }
  const [sessions] = await pool.query(
    'SELECT * FROM sessions WHERE user_id = ? AND status != "LoggedOut" ORDER BY id DESC LIMIT 1',
    [userId]
  );
  return sessions[0] || null;
}

// Helper to get ONLY current/upcoming/pending/recent WFH for a specific employee (using DB local CURDATE)
async function getEmployeeActiveWfh(userId) {
  const [wfhRows] = await pool.query(
    `SELECT *,
       (status = 'Approved' AND CURDATE() BETWEEN DATE(start_date) AND DATE(end_date)) AS is_wfh_today
     FROM wfh_requests
     WHERE user_id = ?
       AND (
         status = 'Pending'
         OR (status = 'Approved' AND DATE(end_date) >= CURDATE())
         OR (status = 'Rejected' AND DATE(COALESCE(reviewed_at, created_at)) >= CURDATE() - INTERVAL 1 DAY)
       )
     ORDER BY
       (status = 'Approved' AND CURDATE() BETWEEN DATE(start_date) AND DATE(end_date)) DESC,
       (status = 'Pending') DESC,
       (status = 'Approved' AND DATE(end_date) >= CURDATE()) DESC,
       id DESC
     LIMIT 1`,
    [userId]
  );

  const wfh = wfhRows[0] || null;
  if (!wfh) return null;

  return {
    id: wfh.id,
    user_id: wfh.user_id,
    status: wfh.status,
    start_date: wfh.start_date,
    end_date: wfh.end_date,
    days_count: wfh.days_count,
    reason: wfh.reason,
    admin_remarks: wfh.admin_remarks,
    is_wfh_today: Boolean(wfh.is_wfh_today)
  };
}

// 1. SELECT WORK AREA (Module)
exports.selectModule = async (req, res) => {
  try {
    const { module } = req.body;
    if (!['Recruitment', 'Business', 'Financial', 'IT'].includes(module)) {
      return res.status(400).json({ message: 'Invalid module specified' });
    }

    const session = await getActiveSession(req.user.id, req.headers['x-session-id']);
    if (session) {
      await pool.query('UPDATE sessions SET module = ? WHERE id = ?', [module, session.id]);
    }
    // Also update user's default module
    await pool.query('UPDATE users SET module = ? WHERE id = ?', [module, req.user.id]);

    res.json({ message: 'Module selected successfully', module });
  } catch (err) {
    console.error('selectModule error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 2. GET DASHBOARD DATA
exports.getDashboardData = async (req, res) => {
  try {
    const userId = req.user.id;
    const session = await getActiveSession(userId, req.headers['x-session-id']);

    let sessionInfo = {
      sessionId: session ? session.id : null,
      status: session ? session.status : 'Working',
      loginTime: session ? session.login_time : new Date(),
      logoutTime: session ? session.logout_time : null,
      module: (session && session.module) || req.user.module || 'Recruitment',
      breakMinutes: session ? session.break_minutes : 0,
      workingMinutes: 0
    };

    if (session && session.login_time) {
      let currentOngoingBreak = 0;
      if (session.status === 'Break') {
        const [activeBreak] = await pool.query(
          'SELECT TIMESTAMPDIFF(MINUTE, start_time, NOW()) AS ongoing_break FROM breaks WHERE session_id = ? AND end_time IS NULL ORDER BY id DESC LIMIT 1',
          [session.id]
        );
        currentOngoingBreak = activeBreak[0]?.ongoing_break || 0;
      }
      sessionInfo.breakMinutes = (session.break_minutes || 0) + currentOngoingBreak;

      const [diff] = await pool.query(
        'SELECT TIMESTAMPDIFF(MINUTE, login_time, NOW()) AS working_mins FROM sessions WHERE id = ?',
        [session.id]
      );
      sessionInfo.workingMinutes = Math.max(0, (diff[0]?.working_mins || 0) - sessionInfo.breakMinutes);
    }

    // Tasks for this employee
    const [tasks] = await pool.query(
      `SELECT t.*, u.name as assigned_by_name 
       FROM tasks t 
       JOIN users u ON t.assigned_by = u.id 
       WHERE t.assigned_to = ? 
       ORDER BY t.priority DESC, t.id DESC`,
      [userId]
    );

    // Calculate task summary cards
    const assignedToday = tasks.length;
    const inProgress = tasks.filter(t => t.status === 'In Progress').length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    const overdue = tasks.filter(t => t.due_at && new Date(t.due_at) < new Date() && t.status !== 'Completed').length;

    // Build timeline activities
    const timeline = [];
    if (session && session.login_time) {
      timeline.push({
        id: 'login',
        time: session.login_time,
        text: 'Logged in to dashboard',
        type: 'login',
        status: 'Active',
        note: 'Workspace session active'
      });
    }

    // Add task activities from task_updates
    const [updates] = await pool.query(
      `SELECT tu.*, t.title, t.remarks as task_remarks, t.started_at, t.completed_at
       FROM task_updates tu 
       JOIN tasks t ON tu.task_id = t.id 
       WHERE tu.user_id = ? AND DATE(tu.created_at) = CURDATE() 
       ORDER BY tu.created_at ASC`,
      [userId]
    );

    updates.forEach(u => {
      let actionTitle = '';
      if (u.new_status === 'In Progress') {
        actionTitle = `Started: ${u.title}`;
      } else if (u.new_status === 'Completed') {
        actionTitle = `Completed: ${u.title}`;
      } else {
        actionTitle = `Process update: ${u.title} (${u.new_status})`;
      }

      timeline.push({
        id: `tu-${u.id}`,
        time: u.created_at,
        text: actionTitle,
        type: 'task',
        title: u.title,
        status: u.new_status,
        note: u.note || u.task_remarks || null,
        completed_at: u.new_status === 'Completed' ? u.created_at : null
      });
    });

    // Also include tasks that were started or completed TODAY even if task_updates wasn't recorded
    const [todayTasks] = await pool.query(
      `SELECT id, title, status, started_at, completed_at, remarks,
              (started_at IS NOT NULL AND DATE(started_at) = CURDATE()) AS started_today,
              (completed_at IS NOT NULL AND DATE(completed_at) = CURDATE()) AS completed_today
       FROM tasks 
       WHERE assigned_to = ?
         AND (
           (started_at IS NOT NULL AND DATE(started_at) = CURDATE())
           OR (completed_at IS NOT NULL AND DATE(completed_at) = CURDATE())
         )`,
      [userId]
    );

    todayTasks.forEach(t => {
      if (t.started_today && !updates.some(u => u.task_id === t.id && u.new_status === 'In Progress')) {
        timeline.push({
          id: `t-start-${t.id}`,
          time: t.started_at,
          text: `Started: ${t.title}`,
          type: 'task',
          title: t.title,
          status: 'In Progress',
          note: t.remarks || 'Work started on task'
        });
      }
      if (t.completed_today && !updates.some(u => u.task_id === t.id && u.new_status === 'Completed')) {
        timeline.push({
          id: `t-comp-${t.id}`,
          time: t.completed_at,
          text: `Completed: ${t.title}`,
          type: 'task',
          title: t.title,
          status: 'Completed',
          note: t.remarks || 'Work completed successfully',
          completed_at: t.completed_at
        });
      }
    });

    // Add break activities
    if (session) {
      const [breaks] = await pool.query(
        'SELECT * FROM breaks WHERE session_id = ? ORDER BY start_time ASC',
        [session.id]
      );
      breaks.forEach(b => {
        timeline.push({
          id: `break-start-${b.id}`,
          time: b.start_time,
          text: 'Took official break',
          type: 'break',
          status: 'On break',
          note: 'Work paused for break'
        });
        if (b.end_time) {
          timeline.push({
            id: `break-end-${b.id}`,
            time: b.end_time,
            text: `Resumed work (Break: ${b.duration_minutes || 0} min)`,
            type: 'break_end',
            status: 'Working',
            note: `Break duration: ${b.duration_minutes || 0} minutes`
          });
        }
      });
    }

    timeline.sort((a, b) => new Date(a.time) - new Date(b.time));

    // Active or latest relevant WFH request strictly for this employee
    const wfh = await getEmployeeActiveWfh(userId);

    res.json({
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        module: sessionInfo.module
      },
      session: sessionInfo,
      stats: {
        assignedToday,
        inProgress,
        completed,
        overdue
      },
      tasks,
      timeline,
      wfh
    });
  } catch (err) {
    console.error('getDashboardData error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 3. START BREAK (Transaction + FOR UPDATE lock prevents duplicate open break rows)
exports.startBreak = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const headerSessionId = req.headers['x-session-id'];
    const [sessions] = headerSessionId
      ? await conn.query(
          'SELECT * FROM sessions WHERE id = ? AND user_id = ? FOR UPDATE',
          [headerSessionId, req.user.id]
        )
      : await conn.query(
          'SELECT * FROM sessions WHERE user_id = ? AND status != "LoggedOut" ORDER BY id DESC LIMIT 1 FOR UPDATE',
          [req.user.id]
        );

    const session = sessions[0];
    if (!session || session.status === 'LoggedOut') {
      await conn.rollback();
      return res.status(404).json({ message: 'Active session not found' });
    }

    if (session.status === 'Break') {
      await conn.commit();
      return res.json({ message: 'Break already active', status: 'Break' });
    }

    await conn.query('INSERT INTO breaks (session_id, start_time) VALUES (?, NOW())', [session.id]);
    await conn.query('UPDATE sessions SET status = "Break" WHERE id = ?', [session.id]);

    await conn.commit();
    res.json({ message: 'Break started', status: 'Break' });
  } catch (err) {
    await conn.rollback();
    console.error('startBreak error:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
};

// 4. END BREAK (Transaction + FOR UPDATE lock ensures accurate break_minutes)
exports.endBreak = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const headerSessionId = req.headers['x-session-id'];
    const [sessions] = headerSessionId
      ? await conn.query(
          'SELECT * FROM sessions WHERE id = ? AND user_id = ? FOR UPDATE',
          [headerSessionId, req.user.id]
        )
      : await conn.query(
          'SELECT * FROM sessions WHERE user_id = ? AND status != "LoggedOut" ORDER BY id DESC LIMIT 1 FOR UPDATE',
          [req.user.id]
        );

    const session = sessions[0];
    if (!session || session.status === 'LoggedOut') {
      await conn.rollback();
      return res.status(404).json({ message: 'Active session not found' });
    }

    const [breaks] = await conn.query(
      'SELECT id, start_time FROM breaks WHERE session_id = ? AND end_time IS NULL ORDER BY id DESC LIMIT 1 FOR UPDATE',
      [session.id]
    );

    if (breaks.length > 0) {
      await conn.query(
        `UPDATE breaks
         SET end_time = NOW(),
             duration_minutes = TIMESTAMPDIFF(MINUTE, start_time, NOW())
         WHERE id = ?`,
        [breaks[0].id]
      );

      const [sumRes] = await conn.query(
        'SELECT IFNULL(SUM(duration_minutes), 0) AS total_break FROM breaks WHERE session_id = ?',
        [session.id]
      );
      await conn.query(
        'UPDATE sessions SET status = "Working", break_minutes = ? WHERE id = ?',
        [sumRes[0].total_break, session.id]
      );
    } else {
      await conn.query('UPDATE sessions SET status = "Working" WHERE id = ?', [session.id]);
    }

    await conn.commit();
    res.json({ message: 'Resumed work', status: 'Working' });
  } catch (err) {
    await conn.rollback();
    console.error('endBreak error:', err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
};

// 5. UPDATE TASK STATUS
exports.updateTaskStatus = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const taskId = req.params.id;
    const userId = req.user.id;

    if (!['Assigned', 'In Progress', 'Completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid task status value' });
    }

    // 1. Get current task and verify assignment ownership (or Admin)
    const [tasks] = await pool.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
    if (!tasks || tasks.length === 0) {
      return res.status(404).json({ message: 'Task not found' });
    }
    const currentTask = tasks[0];
    if (currentTask.assigned_to !== userId && req.user.role?.toLowerCase() !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update another employee task' });
    }
    const oldStatus = currentTask.status;

    // 2. Update task
    await pool.query(
      `UPDATE tasks 
       SET status = ?, 
           remarks = COALESCE(?, remarks), 
           started_at = IF(? = 'In Progress' AND started_at IS NULL, NOW(), started_at),
           completed_at = IF(? = 'Completed', NOW(), completed_at) 
       WHERE id = ?`,
      [status, remarks, status, status, taskId]
    );

    // 3. Record task update into task_updates table
    await pool.query(
      `INSERT INTO task_updates (task_id, user_id, old_status, new_status, note, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [taskId, userId, oldStatus, status, remarks || null]
    );

    broadcastEvent('TASK_UPDATED', { taskId, status });

    res.json({ message: 'Task updated successfully' });
  } catch (err) {
    console.error('updateTaskStatus error:', err);
    res.status(500).json({ message: 'Server error updating task' });
  }
};
// 6. SUBMIT DAILY REPORT AND LOGOUT
exports.submitDailyReport = async (req, res) => {
  try {
    const { summary, pendingReason } = req.body;
    const userId = req.user.id;
    const session = await getActiveSession(userId, req.headers['x-session-id']);

    if (!summary || summary.trim().length === 0) {
      return res.status(400).json({ message: 'Daily work summary is required before logging out' });
    }

    if (session) {
      // Save report
      await pool.query(
        'INSERT INTO daily_reports (session_id, user_id, summary, pending_reason) VALUES (?, ?, ?, ?)',
        [session.id, userId, summary.trim(), pendingReason ? pendingReason.trim() : null]
      );

      // Close session
      await pool.query(
        `UPDATE sessions 
         SET logout_time = NOW(), 
             total_minutes = TIMESTAMPDIFF(MINUTE, login_time, NOW()), 
             status = 'LoggedOut' 
         WHERE id = ?`,
        [session.id]
      );
    }

    res.json({ message: 'Daily report submitted and logged out successfully' });
  } catch (err) {
    console.error('submitDailyReport error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 7. GET WORK LOG (Attendance History)
exports.getWorkLog = async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch user sessions
    const [sessions] = await pool.query(
      `SELECT s.*, 
              (SELECT COUNT(*) FROM tasks WHERE assigned_to = ? AND DATE(created_at) = DATE(s.login_time)) as tasks_total,
              (SELECT COUNT(*) FROM tasks WHERE assigned_to = ? AND status = 'Completed' AND DATE(completed_at) = DATE(s.login_time)) as tasks_done
       FROM sessions s 
       WHERE s.user_id = ? 
       ORDER BY s.login_time DESC LIMIT 10`,
      [userId, userId, userId]
    );

    // Calculate weekly metrics
    let totalMins = 0;
    sessions.forEach(s => {
      totalMins += (s.total_minutes || 0);
    });

    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;

    res.json({
      weeklyHours: `${hours}h ${mins}m`,
      daysPresent: sessions.length,
      tasksCompleted: sessions.reduce((acc, curr) => acc + (curr.tasks_done || 0), 0),
      sessions
    });
  } catch (err) {
    console.error('getWorkLog error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 8. GET LATEST WFH STATUS FOR LOGGED-IN EMPLOYEE
exports.getMyWfhStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const wfh = await getEmployeeActiveWfh(userId);

    res.json({
      user_id: userId,
      status: wfh ? wfh.status : null,
      is_wfh_today: wfh ? wfh.is_wfh_today : false,
      details: wfh,
      start_date: wfh ? wfh.start_date : null,
      end_date: wfh ? wfh.end_date : null,
      days_count: wfh ? wfh.days_count : 0,
      reason: wfh ? wfh.reason : null,
      admin_remarks: wfh ? wfh.admin_remarks : null
    });
  } catch (err) {
    console.error('getMyWfhStatus error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 9. APPLY FOR WFH (EMPLOYEE INITIATED)
exports.applyWfh = async (req, res) => {
  try {
    const userId = req.user.id;
    const { start_date, end_date, reason } = req.body;
    if (!start_date || !end_date || !reason) {
      return res.status(400).json({ message: 'Start date, end date, and reason are required' });
    }

    const [existingWfh] = await pool.query(
      `SELECT id FROM wfh_requests
       WHERE user_id = ? AND start_date = ? AND end_date = ?
         AND status IN ('Pending', 'Approved')
       LIMIT 1`,
      [userId, start_date, end_date]
    );
    if (existingWfh.length > 0) {
      return res.status(409).json({ message: 'WFH request already exists for these dates' });
    }

    const days = Math.max(1, Math.round((new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24)) + 1);
    const [result] = await pool.query(
      `INSERT INTO wfh_requests (user_id, start_date, end_date, days_count, reason, status) VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [userId, start_date, end_date, days, reason]
    );

    try {
      broadcastEvent('WFH_APPLIED', { id: result.insertId, userId, start_date, end_date, days, reason });
    } catch (e) {
      console.warn('Realtime broadcast warning:', e.message);
    }

    res.status(201).json({ message: 'WFH application submitted to Admin', id: result.insertId });
  } catch (err) {
    console.error('applyWfh error:', err);
    res.status(500).json({ message: 'Server error applying for WFH' });
  }
};

// 10. GET MY IN-APP NOTIFICATIONS
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const [notifications] = await pool.query(
      `SELECT id, user_id, title, message, type, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`,
      [userId]
    );
    const [[unreadRow]] = await pool.query(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    );

    res.json({
      unreadCount: unreadRow.count || 0,
      notifications,
    });
  } catch (err) {
    console.error('getNotifications error:', err);
    res.status(500).json({ message: 'Server error fetching notifications' });
  }
};

// 11. MARK SINGLE NOTIFICATION AS READ
exports.markNotificationRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const [result] = await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    console.error('markNotificationRead error:', err);
    res.status(500).json({ message: 'Server error updating notification' });
  }
};

// 12. MARK ALL NOTIFICATIONS AS READ
exports.markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const [result] = await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    res.json({
      message: 'All notifications marked as read',
      updated: result.affectedRows,
    });
  } catch (err) {
    console.error('markAllNotificationsRead error:', err);
    res.status(500).json({ message: 'Server error updating notifications' });
  }
};

