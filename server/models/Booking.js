import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true,
  },
  roomNameSnapshot: {
    type: String,
    default: '',
    trim: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'cancelled', 'rejected'],
    default: 'pending',
  },
  comment: {
    type: String,
    default: '',
    trim: true,
  },
  cancellationReason: {
    type: String,
    enum: ['', 'user_cancelled', 'manager_cancelled', 'room_deleted'],
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

bookingSchema.index({ roomId: 1, startTime: 1, endTime: 1, status: 1 });

bookingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
