const express = require('express');
const router = express.Router();
const { login, logout, me } = require('../controllers/authcontroller');
const { protect, staffOnly } = require('../middleware/authmiddleware');
const { validateLogin } = require('../middleware/validationMiddleware');

//add validateLogin add
router.post('/login', validateLogin, login);

router.post('/logout', protect, staffOnly, logout);
router.get('/me', protect, staffOnly, me);

module.exports = router;