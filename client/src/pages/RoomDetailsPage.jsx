import { useEffect, useMemo, useState } from 'react';
import AvailabilityCalendar from '../components/AvailabilityCalendar.jsx';
import LoadingState from '../components/LoadingState.jsx';
import Message from '../components/Message.jsx';
import { bookingsApi, roomsApi } from '../services/api.js';
import { formatDateTime, toApiDate } from '../utils/date.js';
import { getErrorText } from '../utils/i18n.js';
import { getRoomImages } from '../utils/roomImages.js';

const pad = (value) => String(value).padStart(2, '0');

const toDateKey = (date) => {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const toMonthKey = (date) => {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
};

const buildTimeOptions = () => {
  const options = [];

  for (let hour = 7; hour <= 21; hour += 1) {
    for (let minute = 0; minute < 60; minute += 30) {
      if (hour === 21 && minute > 0) {
        continue;
      }

      options.push(`${pad(hour)}:${pad(minute)}`);
    }
  }

  return options;
};

const timeOptions = buildTimeOptions();

const formatDateLabel = (dateKey, language) => {
  return new Intl.DateTimeFormat(language === 'uk' ? 'uk-UA' : 'en-US', {
    dateStyle: 'medium',
  }).format(new Date(`${dateKey}T00:00:00`));
};

const isSlotInRange = (slot, startDate, endDate) => {
  const rangeStart = new Date(`${startDate}T00:00:00`);
  const rangeEnd = new Date(`${endDate}T23:59:59`);
  const slotStart = new Date(slot.startTime);
  const slotEnd = new Date(slot.endTime);

  return slotStart < rangeEnd && slotEnd > rangeStart;
};

const RoomDetailsPage = ({ roomId, user, navigate, t, language }) => {
  const [room, setRoom] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [form, setForm] = useState({
    startDate: toDateKey(new Date()),
    endDate: toDateKey(new Date()),
    startTime: '09:00',
    endTime: '10:00',
    comment: '',
  });
  const [awaitingEndDate, setAwaitingEndDate] = useState(false);
  const [monthDate, setMonthDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [availability, setAvailability] = useState({ busyDates: [], busySlots: [] });
  const [loading, setLoading] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadRoom = async () => {
      try {
        const data = await roomsApi.get(roomId);
        setRoom(data.room);
      } catch (apiError) {
        setError(getErrorText(apiError.message, t));
      } finally {
        setLoading(false);
      }
    };

    loadRoom();
  }, [roomId]);

  useEffect(() => {
    const loadAvailability = async () => {
      setAvailabilityLoading(true);

      try {
        const data = await bookingsApi.availability(roomId, toMonthKey(monthDate));
        setAvailability({
          busyDates: data.busyDates || [],
          busySlots: data.busySlots || [],
        });
      } catch (apiError) {
        setError(getErrorText(apiError.message, t));
      } finally {
        setAvailabilityLoading(false);
      }
    };

    loadAvailability();
  }, [roomId, monthDate]);

  const selectedRangeSlots = useMemo(() => {
    return availability.busySlots.filter((slot) =>
      isSlotInRange(slot, form.startDate, form.endDate),
    );
  }, [availability.busySlots, form.startDate, form.endDate]);

  const roomImages = useMemo(() => getRoomImages(room), [room]);

  useEffect(() => {
    setSelectedImage(roomImages[0] || '');
  }, [roomImages]);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const selectDate = (dateKey) => {
    setForm((current) => {
      if (!awaitingEndDate) {
        setAwaitingEndDate(true);
        return {
          ...current,
          startDate: dateKey,
          endDate: dateKey,
        };
      }

      if (dateKey < current.startDate) {
        return {
          ...current,
          startDate: dateKey,
          endDate: current.startDate,
        };
      }

      setAwaitingEndDate(false);
      return {
        ...current,
        endDate: dateKey,
      };
    });
    setSuccess('');
    setError('');
  };

  const changeMonth = (newMonthDate) => {
    const today = new Date();
    const monthStart = new Date(newMonthDate.getFullYear(), newMonthDate.getMonth(), 1);
    const selectedDate = monthStart < today ? today : monthStart;

    setMonthDate(newMonthDate);
    if (!awaitingEndDate) {
      setForm((current) => ({
        ...current,
        startDate: toDateKey(selectedDate),
        endDate: toDateKey(selectedDate),
      }));
      setAwaitingEndDate(true);
    }
    setSuccess('');
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user) {
      navigate('/login');
      return;
    }

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const startDateTime = `${form.startDate}T${form.startTime}`;
      const endDateTime = `${form.endDate}T${form.endTime}`;

      await bookingsApi.create({
        roomId,
        startTime: toApiDate(startDateTime),
        endTime: toApiDate(endDateTime),
        comment: form.comment,
      });
      setSuccess(t('roomDetails.created'));
      setForm((current) => ({ ...current, comment: '' }));

      const data = await bookingsApi.availability(roomId, toMonthKey(monthDate));
      setAvailability({
        busyDates: data.busyDates || [],
        busySlots: data.busySlots || [],
      });
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState text={t('roomDetails.loading')} />;
  }

  if (!room) {
    return (
      <section className="page-section">
        <Message type="error" text={error || t('roomDetails.notFound')} />
      </section>
    );
  }

  return (
    <section className="page-section two-column">
      <div className="detail-panel">
        <a className="back-link" href="#/rooms">
          {t('roomDetails.back')}
        </a>
        <h1>{room.name}</h1>
        <p>{room.description || t('common.noDescription')}</p>
        {selectedImage && (
          <div className="room-detail-gallery">
            <img className="room-detail-image" src={selectedImage} alt={room.name} />
            {roomImages.length > 1 && (
              <div className="room-detail-thumbs" aria-label={t('roomDetails.photosLabel')}>
                {roomImages.map((imageUrl, index) => (
                  <button
                    className={imageUrl === selectedImage ? 'room-thumb active' : 'room-thumb'}
                    type="button"
                    onClick={() => setSelectedImage(imageUrl)}
                    key={imageUrl}
                  >
                    <img src={imageUrl} alt={t('roomDetails.photoAlt', { room: room.name, index: index + 1 })} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <dl className="detail-list">
          <div>
            <dt>{t('common.type')}</dt>
            <dd>{room.type}</dd>
          </div>
          <div>
            <dt>{t('common.capacity')}</dt>
            <dd>{room.capacity}</dd>
          </div>
          <div>
            <dt>{t('common.location')}</dt>
            <dd>{room.location}</dd>
          </div>
          <div>
            <dt>{t('common.status')}</dt>
            <dd>{room.isAvailable ? t('status.available') : t('status.unavailable')}</dd>
          </div>
          <div>
            <dt>{t('common.equipment')}</dt>
            <dd>{room.equipment?.length ? room.equipment.join(', ') : t('common.notSpecified')}</dd>
          </div>
        </dl>
      </div>

      <div className="form-panel">
        <h2>{t('roomDetails.bookRoom')}</h2>
        <Message type="success" text={success} />
        <Message type="error" text={error} />
        <form className="form-stack" onSubmit={handleSubmit}>
          <AvailabilityCalendar
            monthDate={monthDate}
            startDate={form.startDate}
            endDate={form.endDate}
            awaitingEndDate={awaitingEndDate}
            busyDates={availability.busyDates}
            loading={availabilityLoading}
            onMonthChange={changeMonth}
            onSelectDate={selectDate}
            t={t}
            language={language}
          />

          <div className="selected-date-panel">
            <div>
              <span>{t('roomDetails.selectedRange')}</span>
              <strong>
                {formatDateLabel(form.startDate, language)} - {formatDateLabel(form.endDate, language)}
              </strong>
            </div>
            <p className="range-hint">
              {awaitingEndDate
                ? t('roomDetails.selectEndHint')
                : t('roomDetails.newRangeHint')}
            </p>
            {selectedRangeSlots.length > 0 ? (
              <ul>
                {selectedRangeSlots.map((slot) => (
                  <li key={slot.id}>
                    {formatDateTime(slot.startTime, language)} - {formatDateTime(slot.endTime, language)}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{t('roomDetails.noActiveBookings')}</p>
            )}
          </div>

          <div className="time-row">
            <label>
              {t('roomDetails.startTime')}
              <select
                className="time-select"
                name="startTime"
                value={form.startTime}
                onChange={updateField}
                required
              >
                {timeOptions.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('roomDetails.endTime')}
              <select
                className="time-select"
                name="endTime"
                value={form.endTime}
                onChange={updateField}
                required
              >
                {timeOptions.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            {t('common.comment')}
            <textarea
              name="comment"
              rows="4"
              value={form.comment}
              onChange={updateField}
              placeholder={t('roomDetails.purposePlaceholder')}
            />
          </label>
          <button className="button primary wide" type="submit" disabled={saving || !room.isAvailable}>
            {saving ? t('roomDetails.creating') : user ? t('roomDetails.createRequest') : t('roomDetails.loginToBook')}
          </button>
        </form>
      </div>
    </section>
  );
};

export default RoomDetailsPage;
