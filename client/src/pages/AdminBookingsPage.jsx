import { useEffect, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import Message from '../components/Message.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { bookingsApi } from '../services/api.js';
import { formatDateTime } from '../utils/date.js';
import { getErrorText } from '../utils/i18n.js';

const statuses = ['pending', 'approved', 'cancelled', 'rejected'];

const AdminBookingsPage = ({ t, language }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadBookings = async () => {
    try {
      const data = await bookingsApi.all();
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

  const changeStatus = async (bookingId, status) => {
    setError('');
    setMessage('');

    try {
      await bookingsApi.updateStatus(bookingId, status);
      setMessage(t('bookings.updated'));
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
          <h1>{t('bookings.adminTitle')}</h1>
          <p>{t('bookings.adminSubtitle')}</p>
        </div>
      </div>

      <Message type="success" text={message} />
      <Message type="error" text={error} />

      {loading ? (
        <LoadingState text={t('bookings.loading')} />
      ) : bookings.length === 0 ? (
        <EmptyState title={t('bookings.adminEmptyTitle')} text={t('bookings.adminEmptyText')} />
      ) : (
        <div className="table-wrap">
          <table className="admin-bookings-table">
            <thead>
              <tr>
                <th>{t('common.user')}</th>
                <th>{t('bookings.room')}</th>
                <th>{t('common.comment')}</th>
                <th className="booking-date-cell">{t('common.start')}</th>
                <th className="booking-date-cell">{t('common.end')}</th>
                <th>{t('common.status')}</th>
                <th>{t('bookings.changeStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking._id}>
                  <td>{booking.userId?.name || t('common.deletedUser')}</td>
                  <td>{getBookingRoomName(booking)}</td>
                  <td className="booking-comment">
                    {booking.comment || t('common.notSpecified')}
                  </td>
                  <td className="booking-date-cell">{formatDateTime(booking.startTime, language)}</td>
                  <td className="booking-date-cell">{formatDateTime(booking.endTime, language)}</td>
                  <td>
                    <StatusBadge status={booking.status} t={t} />
                    {booking.cancellationReason === 'room_deleted' && (
                      <p className="booking-status-note">{t('bookings.cancelledByRoomDeletion')}</p>
                    )}
                  </td>
                  <td className="booking-status-cell">
                    <select
                      className="booking-status-select"
                      disabled={booking.cancellationReason === 'room_deleted' || !booking.roomId}
                      value={booking.status}
                      onChange={(event) => changeStatus(booking._id, event.target.value)}
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {t(`status.${status}`)}
                        </option>
                      ))}
                    </select>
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

export default AdminBookingsPage;
