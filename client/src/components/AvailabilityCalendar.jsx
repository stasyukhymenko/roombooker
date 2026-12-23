const pad = (value) => String(value).padStart(2, '0');

const toDateKey = (date) => {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const isBeforeToday = (date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  return day < today;
};

const isDateBetween = (dateKey, startDate, endDate) => {
  if (!startDate || !endDate) {
    return false;
  }

  const rangeStart = startDate <= endDate ? startDate : endDate;
  const rangeEnd = startDate <= endDate ? endDate : startDate;

  return dateKey >= rangeStart && dateKey <= rangeEnd;
};

const buildMonthDays = (monthDate) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const days = Array.from({ length: mondayOffset }, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push(new Date(year, month, day));
  }

  return days;
};

const formatMonthLabel = (date, language) => {
  return new Intl.DateTimeFormat(language === 'uk' ? 'uk-UA' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
};

const AvailabilityCalendar = ({
  monthDate,
  startDate,
  endDate,
  awaitingEndDate,
  busyDates,
  loading,
  onMonthChange,
  onSelectDate,
  t,
  language,
}) => {
  const days = buildMonthDays(monthDate);
  const dayNames = t('calendar.days');
  const todayKey = toDateKey(new Date());
  const busyDateMap = new Map(busyDates.map((item) => [item.date, item.count]));
  const today = new Date();
  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const isCurrentMonth = monthDate <= currentMonthStart;

  const changeMonth = (direction) => {
    onMonthChange(new Date(monthDate.getFullYear(), monthDate.getMonth() + direction, 1));
  };

  return (
    <div className="availability-calendar">
      <div className="calendar-header">
        <button
          className="calendar-nav"
          type="button"
          onClick={() => changeMonth(-1)}
          disabled={isCurrentMonth}
          aria-label={t('calendar.previousMonth')}
        >
          ‹
        </button>
        <div>
          <h3>{formatMonthLabel(monthDate, language)}</h3>
          <p>
            {loading
              ? t('calendar.checking')
              : awaitingEndDate
                ? t('calendar.selectEnd')
                : t('calendar.selectRange')}
          </p>
        </div>
        <button
          className="calendar-nav"
          type="button"
          onClick={() => changeMonth(1)}
          aria-label={t('calendar.nextMonth')}
        >
          ›
        </button>
      </div>

      <div className="calendar-legend" aria-label={t('calendar.legend')}>
        <span>
          <i className="legend-dot free" /> {t('calendar.freeDate')}
        </span>
        <span>
          <i className="legend-dot busy" /> {t('calendar.hasBookings')}
        </span>
        <span>
          <i className="legend-dot past" /> {t('calendar.pastDate')}
        </span>
      </div>

      <div className="calendar-grid">
        {dayNames.map((dayName) => (
          <div className="calendar-weekday" key={dayName}>
            {dayName}
          </div>
        ))}

        {days.map((day, index) => {
          if (!day) {
            return <div className="calendar-empty" key={`empty-${index}`} />;
          }

          const dateKey = toDateKey(day);
          const isPast = isBeforeToday(day);
          const isBusy = busyDateMap.has(dateKey);
          const isRangeStart = startDate === dateKey;
          const isRangeEnd = endDate === dateKey && endDate !== startDate;
          const isInRange = isDateBetween(dateKey, startDate, endDate);
          const classNames = [
            'calendar-day',
            isPast ? 'past' : isBusy ? 'busy' : 'free',
            isInRange ? 'in-range' : '',
            isRangeStart ? 'range-start selected' : '',
            isRangeEnd ? 'range-end selected' : '',
            todayKey === dateKey ? 'today' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              className={classNames}
              type="button"
              key={dateKey}
              disabled={isPast}
              onClick={() => onSelectDate(dateKey)}
            >
              <span>{day.getDate()}</span>
              {isBusy && <small>{busyDateMap.get(dateKey)}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AvailabilityCalendar;
