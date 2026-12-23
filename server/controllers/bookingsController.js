import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import { findBookingConflict, parseBookingTimes } from '../utils/bookingAvailability.js';
import {
  sendBookingCreated,
  sendBookingStatusEmail,
  sendManagerBookingRequest,
} from '../utils/emailService.js';

const populateBooking = (query, roomFields = 'name type location capacity') => {
  return query
    .populate('roomId', roomFields)
    .populate('userId', 'name email role');
};

const canManageRoom = (user, room) => {
  if (user?.role === 'admin') {
    return true;
  }

  return room?.managerIds?.some((managerId) => managerId.toString() === user._id.toString());
};

const serializeMyBooking = (booking) => {
  const data = booking.toJSON();
  const bookingContactInfo = data.roomId?.bookingContactInfo || '';

  if (data.roomId) {
    delete data.roomId.bookingContactInfo;
  }

  data.roomContactInfo = data.status === 'approved' ? bookingContactInfo : '';

  return data;
};

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getDateKeysForRange = (startTime, endTime) => {
  const keys = [];
  const cursor = new Date(startTime);
  cursor.setHours(0, 0, 0, 0);

  const lastDay = new Date(endTime);
  lastDay.setHours(0, 0, 0, 0);

  while (cursor <= lastDay) {
    keys.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return keys;
};

export const getMyBookings = async (req, res) => {
  const bookings = await populateBooking(
    Booking.find({ userId: req.user._id }).sort({ createdAt: -1 }),
    'name type location capacity bookingContactInfo',
  );

  return res.json({ bookings: bookings.map(serializeMyBooking) });
};

export const getAllBookings = async (req, res) => {
  const query = {};

  if (req.user.role !== 'admin') {
    const managedRooms = await Room.find({ managerIds: req.user._id }).select('_id');
    query.roomId = { $in: managedRooms.map((room) => room._id) };
  }

  const bookings = await populateBooking(Booking.find(query).sort({ createdAt: -1 }));

  return res.json({ bookings });
};

export const getRoomAvailability = async (req, res) => {
  const { roomId } = req.params;
  const { month } = req.query;

  if (!mongoose.isValidObjectId(roomId)) {
    return res.status(400).json({ message: 'Invalid room id' });
  }

  if (!/^\d{4}-\d{2}$/.test(month || '')) {
    return res.status(400).json({ message: 'Month must be provided in YYYY-MM format' });
  }

  const room = await Room.findById(roomId);

  if (!room) {
    return res.status(404).json({ message: 'Room was not found' });
  }

  const [year, monthIndex] = month.split('-').map(Number);
  const monthStart = new Date(year, monthIndex - 1, 1, 0, 0, 0, 0);
  const monthEnd = new Date(year, monthIndex, 1, 0, 0, 0, 0);

  const bookings = await Booking.find({
    roomId,
    status: { $in: ['pending', 'approved'] },
    startTime: { $lt: monthEnd },
    endTime: { $gt: monthStart },
  })
    .select('startTime endTime status')
    .sort({ startTime: 1 });

  const busyDateCounts = new Map();

  bookings.forEach((booking) => {
    getDateKeysForRange(booking.startTime, booking.endTime).forEach((dateKey) => {
      busyDateCounts.set(dateKey, (busyDateCounts.get(dateKey) || 0) + 1);
    });
  });

  return res.json({
    month,
    busyDates: Array.from(busyDateCounts.entries()).map(([date, count]) => ({ date, count })),
    busySlots: bookings.map((booking) => ({
      id: booking._id,
      date: toDateKey(booking.startTime),
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
    })),
  });
};

export const createBooking = async (req, res) => {
  const { roomId, startTime, endTime, comment } = req.body;

  if (!roomId || !startTime || !endTime) {
    return res.status(400).json({ message: 'Room, start time, and end time are required' });
  }

  if (!mongoose.isValidObjectId(roomId)) {
    return res.status(400).json({ message: 'Invalid room id' });
  }

  const { start, end, error } = parseBookingTimes(startTime, endTime);

  if (error) {
    return res.status(400).json({ message: error });
  }

  const room = await Room.findById(roomId);

  if (!room) {
    return res.status(404).json({ message: 'Room was not found' });
  }

  if (!room.isAvailable) {
    return res.status(409).json({ message: 'This room is currently marked as unavailable' });
  }

  const conflict = await findBookingConflict({
    roomId,
    startTime: start,
    endTime: end,
  });

  if (conflict) {
    return res.status(409).json({
      message: 'This room is already booked for the selected time',
    });
  }

  const booking = await Booking.create({
    userId: req.user._id,
    roomId,
    roomNameSnapshot: room.name,
    startTime: start,
    endTime: end,
    comment: comment || '',
  });

  await sendBookingCreated({ user: req.user, booking, room });

  const managers = await User.find({ _id: { $in: room.managerIds || [] } });
  await Promise.all(
    managers.map((manager) =>
      sendManagerBookingRequest({
        manager,
        requester: req.user,
        booking,
        room,
      }),
    ),
  );

  const populatedBooking = await populateBooking(Booking.findById(booking._id));

  return res.status(201).json({ booking: populatedBooking });
};

export const cancelMyBooking = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid booking id' });
  }

  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({ message: 'Booking was not found' });
  }

  if (booking.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'You can cancel only your own bookings' });
  }

  if (booking.status === 'cancelled' || booking.status === 'rejected') {
    return res.status(400).json({ message: 'Only active bookings can be cancelled' });
  }

  booking.status = 'cancelled';
  booking.cancellationReason = 'user_cancelled';
  await booking.save();

  const room = await Room.findById(booking.roomId).select('name bookingContactInfo');
  await sendBookingStatusEmail({ user: req.user, booking, room });

  const populatedBooking = await populateBooking(Booking.findById(booking._id));

  return res.json({
    message: 'Booking cancelled successfully',
    booking: populatedBooking,
  });
};

export const updateBookingStatus = async (req, res) => {
  const allowedStatuses = ['pending', 'approved', 'cancelled', 'rejected'];
  const { status } = req.body;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid booking id' });
  }

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid booking status' });
  }

  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({ message: 'Booking was not found' });
  }

  const room = await Room.findById(booking.roomId).select('name bookingContactInfo managerIds');

  if (!room) {
    return res.status(404).json({ message: 'Room was not found' });
  }

  if (!canManageRoom(req.user, room)) {
    return res.status(403).json({ message: 'You can manage only bookings for your rooms' });
  }

  if (status === 'pending' || status === 'approved') {
    const conflict = await findBookingConflict({
      roomId: booking.roomId,
      startTime: booking.startTime,
      endTime: booking.endTime,
      excludeBookingId: booking._id,
    });

    if (conflict) {
      return res.status(409).json({
        message: 'Cannot set this status because another active booking overlaps this time',
      });
    }
  }

  const previousStatus = booking.status;

  booking.status = status;
  booking.cancellationReason = status === 'cancelled' ? 'manager_cancelled' : '';
  await booking.save();

  if (previousStatus !== status) {
    const bookingUser = await User.findById(booking.userId);

    if (bookingUser) {
      await sendBookingStatusEmail({ user: bookingUser, booking, room });
    }
  }

  const populatedBooking = await populateBooking(Booking.findById(booking._id));

  return res.json({
    message: 'Booking status updated successfully',
    booking: populatedBooking,
  });
};
