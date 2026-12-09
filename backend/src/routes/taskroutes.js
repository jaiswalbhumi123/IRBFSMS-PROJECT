const express = require('express');
const router = express.Router();
const { createTask, getMyTasks, updateTaskStatus } = require('../controllers/taskcontroller');
const { protect, staffOnly, adminOnly } = require('../middleware/authmiddleware');
const { idempotencyGuard } = require('../middleware/idempotencyMiddleware');

router.use(protect, staffOnly);

router.post('/', adminOnly, idempotencyGuard(), createTask);
router.get('/my', getMyTasks);
router.put('/:id/status', updateTaskStatus);

module.exports = router;

