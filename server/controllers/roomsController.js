import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import { sendBookingStatusEmail } from '../utils/emailService.js';
import { removeStorageFiles } from '../utils/supabaseStorage.js';

const parseEquipment = (equipment) => {
  if (Array.isArray(equipment)) {
    return equipment.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof equipment === 'string') {
    return equipment
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const parseImageUrls = ({ imageUrl, imageUrls }) => {
  const urls = [];

  if (Array.isArray(imageUrls)) {
    urls.push(...imageUrls);
  } else if (typeof imageUrls === 'string') {
    urls.push(...imageUrls.split(/\n|,/));
  }

  if (imageUrl) {
    urls.unshift(imageUrl);
  }

  return [...new Set(urls.map((url) => String(url).trim()).filter(Boolean))];
};

const validateRoomInput = ({ name, type, capacity, location, description }) => {
  if (!name || !type || !capacity || !location || !description) {
    return 'Name, type, capacity, location, and description are required';
  }

  if (Number(capacity) < 1) {
    return 'Capacity must be at least 1';
  }

  return null;
};

const roomPublicFields = '-bookingContactInfo -managerIds';

const canManageRoom = (user, room) => {
  if (user?.role === 'admin') {
    return true;
  }

  return room.managerIds?.some((managerId) => managerId.toString() === user._id.toString());
};

export const getRooms = async (_req, res) => {
  const rooms = await Room.find().select(roomPublicFields).sort({ createdAt: -1 });
  return res.json({ rooms });
};

export const getManageableRooms = async (req, res) => {
  const query = req.user.role === 'admin' ? {} : { managerIds: req.user._id };
  const rooms = await Room.find(query).sort({ createdAt: -1 });

  return res.json({ rooms });
};

export const getRoomById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid room id' });
  }

  const room = await Room.findById(req.params.id).select(roomPublicFields);

  if (!room) {
    return res.status(404).json({ message: 'Room was not found' });
  }

  return res.json({ room });
};

export const createRoom = async (req, res) => {
  const validationError = validateRoomInput(req.body);

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const imageUrls = parseImageUrls(req.body);

  const room = await Room.create({
    name: req.body.name,
    type: req.body.type,
    capacity: Number(req.body.capacity),
    location: req.body.location,
    description: req.body.description || '',
    imageUrl: imageUrls[0] || '',
    imageUrls,
    equipment: parseEquipment(req.body.equipment),
    bookingContactInfo: req.body.bookingContactInfo || '',
    managerIds: [req.user._id],
    isAvailable: req.body.isAvailable ?? true,
  });

  return res.status(201).json({ room });
};

export const updateRoom = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid room id' });
  }

  const validationError = validateRoomInput(req.body);

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const room = await Room.findById(req.params.id);

  if (!room) {
    return res.status(404).json({ message: 'Room was not found' });
  }

  if (!canManageRoom(req.user, room)) {
    return res.status(403).json({ message: 'You can manage only your own rooms' });
  }

  const imageUrls = parseImageUrls(req.body);

  room.name = req.body.name;
  room.type = req.body.type;
  room.capacity = Number(req.body.capacity);
  room.location = req.body.location;
  room.description = req.body.description || '';
  room.imageUrl = imageUrls[0] || '';
  room.imageUrls = imageUrls;
  room.equipment = parseEquipment(req.body.equipment);
  room.bookingContactInfo = req.body.bookingContactInfo || '';
  room.isAvailable = req.body.isAvailable ?? true;

  await room.save();

  return res.json({ room });
};

export const deleteRoom = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid room id' });
  }

  const room = await Room.findById(req.params.id);

  if (!room) {
    return res.status(404).json({ message: 'Room was not found' });
  }

  if (!canManageRoom(req.user, room)) {
    return res.status(403).json({ message: 'You can manage only your own rooms' });
  }

  const deletedImageUrls = [
    ...new Set([room.imageUrl, ...(room.imageUrls || [])].map((url) => String(url || '').trim()).filter(Boolean)),
  ];

  const roomBookings = await Booking.find({ roomId: room._id }).populate('userId', 'name email');

  const bookingsUpdate = await Booking.updateMany(
    { roomId: room._id },
    {
      $set: {
        status: 'cancelled',
        cancellationReason: 'room_deleted',
        roomNameSnapshot: room.name,
      },
    },
  );

  await Promise.all(
    roomBookings.map((booking) => {
      if (!booking.userId) {
        return Promise.resolve();
      }

      booking.status = 'cancelled';
      booking.cancellationReason = 'room_deleted';
      booking.roomNameSnapshot = room.name;

      return sendBookingStatusEmail({
        user: booking.userId,
        booking,
        room,
      });
    }),
  );

  room.imageUrl = '';
  room.imageUrls = [];
  await room.save();
  await room.deleteOne();

  let storageCleanup = { configured: false, removed: 0 };
  let clientCleanupImageUrls = deletedImageUrls;

  try {
    storageCleanup = await removeStorageFiles(deletedImageUrls);

    if (storageCleanup.configured) {
      clientCleanupImageUrls = [];
    }
  } catch (error) {
    console.warn('Failed to delete Supabase room images:', error.message);
  }

  return res.json({
    message: 'Room deleted successfully',
    deletedImageUrls: clientCleanupImageUrls,
    cancelledBookingsCount: bookingsUpdate.modifiedCount || 0,
    deletedImageFilesCount: storageCleanup.removed,
  });
};
