const express = require('express');
const router = express.Router();
const { 
  createClient, 
  getClients, 
  updateClientStatus, 
  uploadClientDocument, 
  getClientDocuments 
} = require('../controllers/clientcontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');
const upload = require('../middleware/uploadmiddleware');

router.use(protect, staffOnly);

router.post('/', createClient);
router.get('/', getClients);
router.put('/:id/status', updateClientStatus);

// Client Documents
router.get('/:id/documents', getClientDocuments);
router.post('/:id/documents', upload.handleSingle('document'), uploadClientDocument);

module.exports = router;
