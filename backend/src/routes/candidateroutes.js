const express = require('express');
const router = express.Router();
const { 
  createCandidate, 
  getCandidates, 
  updateCandidateStatus, 
  getRecruitmentStats,
  uploadCandidateResume,
  updateCandidate,
  deleteCandidate,
  restoreCandidate,
  getCandidateById
} = require('../controllers/candidatecontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');
const upload = require('../middleware/uploadmiddleware');

router.use(protect, staffOnly);

// Recruitment Stats
router.get('/stats', getRecruitmentStats);

// Candidates
router.get('/', getCandidates);
router.post('/', upload.handleSingle('resume'), createCandidate);
router.post('/:id/resume', upload.handleSingle('resume'), uploadCandidateResume);
router.put('/:id/status', updateCandidateStatus);
router.put('/:id/restore', restoreCandidate);
router.put('/:id', updateCandidate);
router.delete('/:id', deleteCandidate);
router.get('/:id', getCandidateById);

module.exports = router;
