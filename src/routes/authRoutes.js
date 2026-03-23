const express = require('express');
const { loginController, logoutController, meController } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', loginController);
router.post('/logout', logoutController);
router.get('/me', requireAuth, meController);

module.exports = router;
