const express = require('express');
const router = express.Router();
const {
  selectModule,
  getDashboardData,
  startBreak,
  endBreak,
  updateTaskStatus,
  submitDailyReport,
  getWorkLog,
  getMyWfhStatus,
  applyWfh,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
} = require('../controllers/employeecontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');
const { idempotencyGuard } = require('../middleware/idempotencyMiddleware');
const { addClient } = require('../utils/realtime');

router.use(protect, staffOnly); // All employee routes require authenticated staff JWT login

// Real-Time SSE Stream for millisecond updates
router.get('/live-stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });
  res.write('data: {"type":"CONNECTED"}\n\n');
  addClient(res);
});

router.put('/select-module', selectModule);
router.get('/dashboard-data', getDashboardData);
router.post('/break/start', idempotencyGuard(30000), startBreak);
router.post('/break/end', endBreak);
router.put('/tasks/:id/status', updateTaskStatus);
router.post('/daily-report', submitDailyReport);
router.get('/work-log', getWorkLog);
router.get('/my-wfh-status', getMyWfhStatus);
router.post('/apply-wfh', idempotencyGuard(), applyWfh);
router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', markNotificationRead);


module.exports = router;
