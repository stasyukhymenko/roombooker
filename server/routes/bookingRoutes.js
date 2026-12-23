import express from 'express';
import {
  cancelMyBooking,
  createBooking,
  getAllBookings,
  getMyBookings,
  getRoomAvailability,
  updateBookingStatus,
} from '../controllers/bookingsController.js';
import { protect } from '../middleware/authMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/my', protect, asyncHandler(getMyBookings));
router.get('/room/:roomId/availability', asyncHandler(getRoomAvailability));
router.get('/', protect, asyncHandler(getAllBookings));
router.post('/', protect, asyncHandler(createBooking));
router.put('/:id/cancel', protect, asyncHandler(cancelMyBooking));
router.put('/:id/status', protect, asyncHandler(updateBookingStatus));

export default router;
