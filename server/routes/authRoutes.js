const express = require('express');
const router = express.Router();
const { login, verifyToken } = require('../controllers/authController');
const { authenticateAdmin } = require('../middleware/auth');

// Public routes
router.post('/login', login);

// Protected routes
router.get('/verify', authenticateAdmin, verifyToken);

module.exports = router;
