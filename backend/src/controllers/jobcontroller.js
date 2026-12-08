const pool = require('../config/db');
const { logAudit } = require('../utils/auditLogger');

// 1. Saari jobs fetch karne ka controller (With creator details)
exports.getAllJobs = async (req, res) => {
  try {
    const [jobs] = await pool.query(
      `SELECT j.*, u.name as posted_by_name 
       FROM jobs j 
       LEFT JOIN users u ON j.created_by = u.id 
       WHERE j.deleted_at IS NULL
       ORDER BY j.id DESC`
    );
    res.json(jobs);
  } catch (err) {
    console.error('Fetch jobs error:', err);
    res.status(500).json({ message: 'Failed to fetch jobs' });
  }
};

// 2. Nayi job create karne ka controller (Full Case Study Specifications)
exports.createJob = async (req, res) => {
  try {
    const { 
      title, 
      description, 
      department, 
      location, 
      openings, 
      qualification, 
      experience_required, 
      salary_range,
      status 
    } = req.body;
    
    if (!title || !department) {
      return res.status(400).json({ message: 'Job title and department are mandatory.' });
    }

    const [result] = await pool.query(
      `INSERT INTO jobs 
       (title, description, department, location, openings, qualification, experience_required, salary_range, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, 
        description || 'Standard corporate job role requirements apply.',
        department, 
        location || 'Pune', 
        parseInt(openings) || 1, 
        qualification || 'Graduate / Professional Degree',
        experience_required || '1-3 Years', 
        salary_range || 'Competitive / Not Disclosed',
        status || 'Active',
        req.user.id
      ]
    );

    res.status(201).json({ message: 'Job vacancy created successfully!', id: result.insertId, jobId: result.insertId });
  } catch (err) {
    console.error('Create job error:', err);
    res.status(500).json({ message: 'Failed to create job in database' });
  }
};

// 3. Job status update controller (Toggle Active/Closed)
exports.updateJobStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Active', 'Closed', 'Draft'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const [result] = await pool.query(
      'UPDATE jobs SET status = ? WHERE id = ? AND deleted_at IS NULL',
      [status, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Job not found' });
    }
    res.json({ message: `Job status updated to ${status}` });
  } catch (err) {
    console.error('Update job status error:', err);
    res.status(500).json({ message: 'Failed to update job status' });
  }
};
// 1. Job Update karne ke liye
exports.updateJob = async (req, res) => {
  try {
    const { title, department, description, qualification, experience_required, salary_range, location, openings, status } = req.body;
    const [result] = await pool.query(
      `UPDATE jobs SET title=?, department=?, description=?, qualification=?, experience_required=?, salary_range=?, location=?, openings=?, status=? WHERE id=? AND deleted_at IS NULL`,
      [title, department, description, qualification, experience_required, salary_range, location, openings, status, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Job not found' });
    }
    res.json({ message: 'Job updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 2. Job Delete karne ke liye (Soft delete)
exports.deleteJob = async (req, res) => {
  try {
    const [existing] = await pool.query(
      'SELECT id, title FROM jobs WHERE id = ? AND deleted_at IS NULL',
      [req.params.id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Job not found' });
    }

    await pool.query('UPDATE jobs SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL', [req.params.id]);
    await logAudit({
      userId: req.user?.id,
      action: 'JOB_SOFT_DELETED',
      entityType: 'job',
      entityId: req.params.id,
      oldValue: 'active',
      newValue: 'deleted',
      details: `Soft-deleted job: ${existing[0].title}`,
    });

    res.json({ message: 'Job deleted successfully' });
  } catch (err) {
    console.error('Delete job error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// 3. Soft-deleted Job restore karne ke liye
exports.restoreJob = async (req, res) => {
  try {
    const [existing] = await pool.query(
      'SELECT id, title, deleted_at FROM jobs WHERE id = ?',
      [req.params.id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Job not found' });
    }
    if (!existing[0].deleted_at) {
      return res.status(400).json({ message: 'Job is already active' });
    }

    await pool.query('UPDATE jobs SET deleted_at = NULL WHERE id = ?', [req.params.id]);
    await logAudit({
      userId: req.user?.id,
      action: 'JOB_RESTORED',
      entityType: 'job',
      entityId: req.params.id,
      oldValue: 'deleted',
      newValue: 'active',
      details: `Restored job: ${existing[0].title}`,
    });

    res.json({ message: 'Job restored successfully' });
  } catch (err) {
    console.error('Restore job error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};