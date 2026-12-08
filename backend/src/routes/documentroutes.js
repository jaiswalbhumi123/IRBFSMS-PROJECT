const express = require('express');
const router = express.Router();
const { 
  uploadDocument, 
  getDocuments, 
  deleteDocument,
  restoreDocument
} = require('../controllers/documentcontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');
const upload = require('../middleware/uploadmiddleware');

router.use(protect, staffOnly);

// Routes
router.get('/', getDocuments);
router.post('/upload', upload.handleSingle('file'), uploadDocument);
router.put('/:id/restore', restoreDocument);
router.delete('/:id', deleteDocument);

module.exports = router;

