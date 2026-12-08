const express = require('express');
const router = express.Router();
const { 
  createLead, 
  getLeads, 
  updateLeadStatus, 
  updateFollowUp, 
  getCrmStats 
} = require('../controllers/leadcontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');

router.use(protect, staffOnly);

router.get('/stats', getCrmStats);
router.get('/dashboard-stats', getCrmStats);
router.get('/', getLeads);
router.post('/', createLead);
router.put('/:id/status', updateLeadStatus);
router.put('/:id/follow-up', updateFollowUp);

module.exports = router;