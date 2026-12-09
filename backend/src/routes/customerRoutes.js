const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { protect, customerOnly } = require('../middleware/authmiddleware');
const { idempotencyGuard } = require('../middleware/idempotencyMiddleware');
const upload = require('../middleware/uploadmiddleware');
const {
  validateCustomerRegister,
  validateCustomerLogin
} = require('../middleware/validationMiddleware');

// 1. Public Routes
router.post('/register', validateCustomerRegister, customerController.register);
router.post('/login', validateCustomerLogin, customerController.login);
router.get('/track/:id', customerController.trackApplication);

// 2. Protected Routes (Customer JWT Required)
router.post('/apply-loan', protect, customerOnly, idempotencyGuard(), upload.handleSingle('document'), customerController.applyLoan);
router.post('/apply-card', protect, customerOnly, idempotencyGuard(), upload.handleSingle('document'), customerController.applyCreditCard);
router.get('/my-applications', protect, customerOnly, customerController.getMyApplications);

module.exports = router;
