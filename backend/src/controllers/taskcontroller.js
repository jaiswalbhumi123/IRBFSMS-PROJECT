const pool = require('../config/db');
const { broadcastEvent } = require('../utils/realtime');
const { logAudit, createNotification } = require('../utils/auditLogger');

// 1. Admin naya task assign karega
exports.createTask = async (req, res) => {
  try {
    const { title, description, module, assigned_to, priority, due_date } = req.body;
    const assigned_by = req.user.id; // Admin ki ID token se aayegi

    if (!title || !module || !assigned_to) {
      return res.status(400).json({ message: 'Title, module and assigned employee are required' });
    }

    const [recentTask] = await pool.query(
      `SELECT id FROM tasks
       WHERE assigned_to = ? AND title = ? AND module = ?
         AND created_at >= DATE_SUB(NOW(), INTERVAL 30 SECOND)
       ORDER BY id DESC LIMIT 1`,
      [assigned_to, title, module]
    );
    if (recentTask.length > 0) {
      return res.status(200).json({
        message: 'Task already assigned',
        taskId: recentTask[0].id,
        deduplicated: true,
      });
    }

    const [result] = await pool.query(
      `INSERT INTO tasks (title, description, module, assigned_by, assigned_to, priority, due_at, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Assigned')`,
      [title, description || null, module, assigned_by, assigned_to, priority || 'Medium', due_date || null]
    );

    // Also log in task_updates
    await pool.query(
      'INSERT INTO task_updates (task_id, user_id, old_status, new_status, note) VALUES (?, ?, ?, ?, ?)',
      [result.insertId, assigned_to, null, 'Assigned', 'Task assigned by Admin']
    );

    await createNotification({
      userId: assigned_to,
      title: 'New Task Assigned',
      message: `You have been assigned "${title}" (${module}, Priority: ${priority || 'Medium'}).`,
      type: 'task',
    });

    await logAudit({
      userId: assigned_by,
      action: 'TASK_CREATED',
      entityType: 'task',
      entityId: result.insertId,
      oldValue: null,
      newValue: 'Assigned',
      details: `Assigned "${title}" (${module}) to user #${assigned_to}`,
    });

    try {
      broadcastEvent('TASK_CREATED', { taskId: result.insertId, assigned_to, module, title });
      broadcastEvent('TASK_UPDATED', { taskId: result.insertId, status: 'Assigned' });
    } catch (e) {
      console.warn('Realtime broadcast warning:', e.message);
    }

    res.status(201).json({ message: 'Task assigned successfully', taskId: result.insertId });
  } catch (err) {
    console.error('createTask error:', err);
    res.status(500).json({ message: 'Server error creating task' });
  }
};

// 2. Employee apne tasks dekhega
exports.getMyTasks = async (req, res) => {
  try {
    const userId = req.user.id;
    const [tasks] = await pool.query(
      `SELECT t.*, u.name AS assigned_by_name 
       FROM tasks t 
       JOIN users u ON t.assigned_by = u.id 
       WHERE t.assigned_to = ? 
       ORDER BY t.created_at DESC`,
      [userId]
    );
    res.json(tasks);
  } catch (err) {
    console.error('getMyTasks error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 3. Employee task ka status update karega (Start/Complete)
exports.updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const taskId = req.params.id;
    const userId = req.user.id;

    const [task] = await pool.query('SELECT * FROM tasks WHERE id = ? AND assigned_to = ?', [taskId, userId]);
    if (task.length === 0) return res.status(403).json({ message: 'Not authorized' });

    let query = 'UPDATE tasks SET status = ?';
    if (status === 'In Progress') query += ', started_at = NOW()';
    if (status === 'Completed') query += ', completed_at = NOW()';
    query += ' WHERE id = ?';

    await pool.query(query, [status, taskId]);

    await pool.query(
      'INSERT INTO task_updates (task_id, user_id, old_status, new_status, note) VALUES (?, ?, ?, ?, ?)',
      [taskId, userId, task[0].status, status, null]
    );

    try {
      broadcastEvent('TASK_UPDATED', { taskId, status });
    } catch (e) {
      console.warn('Realtime broadcast warning:', e.message);
    }

    res.json({ message: `Task marked as ${status}` });
  } catch (err) {
    console.error('updateTaskStatus error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};