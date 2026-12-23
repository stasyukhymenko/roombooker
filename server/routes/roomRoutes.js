import express from 'express';
import {
  createRoom,
  deleteRoom,
  getManageableRooms,
  getRoomById,
  getRooms,
  updateRoom,
} from '../controllers/roomsController.js';
import { protect } from '../middleware/authMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', asyncHandler(getRooms));
router.get('/manageable', protect, asyncHandler(getManageableRooms));
router.get('/:id', asyncHandler(getRoomById));
router.post('/', protect, asyncHandler(createRoom));
router.put('/:id', protect, asyncHandler(updateRoom));
router.delete('/:id', protect, asyncHandler(deleteRoom));

export default router;
