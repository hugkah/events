const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe, changePassword, requestPasswordReset, verifyPasswordResetCode, resetPassword } = require('../controllers/authController'); // Import resetPassword
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.put('/change_password/:id', protect, changePassword);
router.post('/request-password-reset', requestPasswordReset);
router.post('/verify-password-reset-code', verifyPasswordResetCode); // New route for verifying password reset code
router.post('/reset-password', resetPassword); // New route for resetting password

module.exports = router;