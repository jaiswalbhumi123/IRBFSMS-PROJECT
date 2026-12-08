const express = require('express');
const router = express.Router();
const { 
  createLoanApp, 
  getLoanApps, 
  getLoanAppById,
  updateLoanStatus, 
  createCreditCardApp, 
  getCreditCardApps, 
  getCreditCardAppById,
  updateCreditCardStatus,
  getFinancialStats, 
  uploadDocument,
  getFinancialDocuments,
  getCustomerHistory
} = require('../controllers/financialcontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');
const upload = require('../middleware/uploadmiddleware');

router.use(protect, staffOnly);

// 1. Stats & KPIs
router.get('/stats', getFinancialStats);
router.get('/dashboard-stats', getFinancialStats);

// 2. Loans
router.post('/loans', createLoanApp);
router.get('/loans', getLoanApps);
router.get('/loans/:id', getLoanAppById);
router.put('/loans/:id/status', updateLoanStatus);

// 3. Credit Cards
router.post('/credit-cards', createCreditCardApp);
router.get('/credit-cards', getCreditCardApps);
router.get('/credit-cards/:id', getCreditCardAppById);
router.put('/credit-cards/:id/status', updateCreditCardStatus);

// 4. KYC Documents
router.get('/documents', getFinancialDocuments);
router.post('/documents', upload.handleSingle('document'), uploadDocument);

// 5. Customer History
router.get('/customer-history/:email', getCustomerHistory);

module.exports = router;