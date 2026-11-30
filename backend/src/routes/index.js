const express = require('express');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const pool = require('../config/db');

const authRoutes = require('./authroutes');
const adminRoutes = require('./adminroutes');
const employeeRoutes = require('./employeeroutes');
const taskRoutes = require('./taskroutes');
const candidateRoutes = require('./candidateroutes');
const interviewRoutes = require('./interviewroutes');
const jobRoutes = require('./jobroutes');
const clientRoutes = require('./clientroutes');
const leadRoutes = require('./leadroutes');
const financialRoutes = require('./financialRoutes');
const documentRoutes = require('./documentroutes');
const customerRoutes = require('./customerRoutes');

const router = express.Router();

// Rate limiter for auth login endpoints
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProduction ? 50 : 200,
  message: { message: 'Too many login attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * API Health check (verifies server + MySQL connectivity).
 */
router.get('/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      success: true,
      status: 'healthy',
      environment: env.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
});

router.use('/auth/login', loginLimiter);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/employee', employeeRoutes);
router.use('/tasks', taskRoutes);
router.use('/candidates', candidateRoutes);
router.use('/interviews', interviewRoutes);
router.use('/jobs', jobRoutes);
router.use('/clients', clientRoutes);
router.use('/leads', leadRoutes);
router.use('/financial', financialRoutes);
router.use('/documents', documentRoutes);
router.use('/customer', customerRoutes);

module.exports = router;
