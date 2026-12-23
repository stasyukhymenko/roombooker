import Booking from '../models/Booking.js';

const activeStatuses = ['pending', 'approved'];

export const findBookingConflict = ({ roomId, startTime, endTime, excludeBookingId }) => {
  const query = {
    roomId,
    status: { $in: activeStatuses },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  return Booking.findOne(query);
};

export const parseBookingTimes = (startTime, endTime) => {
  const start = new Date(startTime);
  const end = new Date(endTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      error: 'Start time and end time must be valid dates',
    };
  }

  if (start >= end) {
    return {
      error: 'Start time must be earlier than end time',
    };
  }

  return { start, end };
};
