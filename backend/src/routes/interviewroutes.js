const express = require('express');
const router = express.Router();
const { scheduleInterview, getInterviews, updateInterviewStatus } = require('../controllers/interviewcontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');

router.use(protect, staffOnly);

router.post('/', scheduleInterview);
router.get('/', getInterviews);
router.put('/:id/status', updateInterviewStatus);

module.exports = router;

