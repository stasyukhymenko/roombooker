import express from 'express';
import {
  changePassword,
  deleteProfile,
  forgotPassword,
  login,
  me,
  register,
  resendVerification,
  resetPassword,
  updateProfile,
  verifyEmail,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/verify-email', asyncHandler(verifyEmail));
router.post('/resend-verification', asyncHandler(resendVerification));
router.post('/forgot-password', asyncHandler(forgotPassword));
router.post('/reset-password', asyncHandler(resetPassword));
router.get('/me', protect, asyncHandler(me));
router.put('/me', protect, asyncHandler(updateProfile));
router.put('/me/password', protect, asyncHandler(changePassword));
router.delete('/me', protect, asyncHandler(deleteProfile));

export default router;
