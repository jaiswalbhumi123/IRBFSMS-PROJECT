const express = require('express');
const router = express.Router();
const { protect, staffOnly } = require('../middleware/authmiddleware');
const { validateJob } = require('../middleware/validationMiddleware');
const { getAllJobs, createJob, updateJobStatus, updateJob, deleteJob, restoreJob } = require('../controllers/jobcontroller');

router.use(protect, staffOnly);

router.get('/', getAllJobs);
router.post('/', validateJob, createJob);
router.put('/:id/status', updateJobStatus);
router.put('/:id/restore', restoreJob);
router.put('/:id', updateJob);
router.delete('/:id', deleteJob);

module.exports = router;