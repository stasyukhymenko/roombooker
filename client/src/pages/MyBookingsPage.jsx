import { useEffect, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import Message from '../components/Message.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { bookingsApi } from '../services/api.js';
import { formatDateTime } from '../utils/date.js';
import { getErrorText } from '../utils/i18n.js';

const MyBookingsPage = ({ t, language }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadBookings = async () => {
    try {
      const data = await bookingsApi.mine();
      setBookings(data.bookings);
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const cancelBooking = async (bookingId) => {
    setError('');
    setMessage('');

    try {
      await bookingsApi.cancel(bookingId);
      setMessage(t('bookings.cancelled'));
      await loadBookings();
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    }
  };

  const getBookingRoomName = (booking) => {
    return booking.roomId?.name || booking.roomNameSnapshot || t('common.deletedRoom');
  };

  return (
    <section className="page-section">
      <div className="page-title">
        <div>
          <h1>{t('bookings.mineTitle')}</h1>
          <p>{t('bookings.mineSubtitle')}</p>
        </div>
      </div>

      <Message type="success" text={message} />
      <Message type="error" text={error} />

      {loading ? (
        <LoadingState text={t('bookings.loading')} />
      ) : bookings.length === 0 ? (
        <EmptyState title={t('bookings.emptyTitle')} text={t('bookings.emptyText')} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('bookings.room')}</th>
                <th>{t('common.start')}</th>
                <th>{t('common.end')}</th>
                <th>{t('common.status')}</th>
                <th>{t('bookings.contactInfo')}</th>
                <th>{t('common.action')}</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking._id}>
                  <td>{getBookingRoomName(booking)}</td>
                  <td>{formatDateTime(booking.startTime, language)}</td>
                  <td>{formatDateTime(booking.endTime, language)}</td>
                  <td>
                    <StatusBadge status={booking.status} t={t} />
                    {booking.cancellationReason === 'room_deleted' && (
                      <p className="booking-status-note">{t('bookings.cancelledByRoomDeletion')}</p>
                    )}
                  </td>
                  <td className="booking-contact-info">
                    {booking.status === 'approved'
                      ? booking.roomContactInfo || t('common.notSpecified')
                      : t('bookings.contactInfoLocked')}
                  </td>
                  <td>
                    <button
                      className="button danger small"
                      type="button"
                      disabled={booking.status === 'cancelled' || booking.status === 'rejected'}
                      onClick={() => cancelBooking(booking._id)}
                    >
                      {t('common.cancel')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default MyBookingsPage;
