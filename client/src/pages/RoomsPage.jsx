import { useEffect, useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import Message from '../components/Message.jsx';
import { roomsApi } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';
import { getRoomImages } from '../utils/roomImages.js';

const RoomsPage = ({ t }) => {
  const [rooms, setRooms] = useState([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    type: 'all',
    location: 'all',
    availability: 'all',
    minCapacity: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadRooms = async () => {
      try {
        const data = await roomsApi.list();
        setRooms(data.rooms);
      } catch (apiError) {
        setError(getErrorText(apiError.message, t));
      } finally {
        setLoading(false);
      }
    };

    loadRooms();
  }, []);

  const filterOptions = useMemo(() => {
    const types = [...new Set(rooms.map((room) => room.type).filter(Boolean))].sort();
    const locations = [...new Set(rooms.map((room) => room.location).filter(Boolean))].sort();

    return { types, locations };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const value = search.trim().toLowerCase();
    const minCapacity = Number(filters.minCapacity) || 0;

    return rooms.filter((room) => {
      const matchesSearch =
        !value ||
        [room.name, room.type, room.location, room.description, room.equipment?.join(' ')].some((field) =>
          String(field || '')
            .toLowerCase()
            .includes(value),
        );
      const matchesType = filters.type === 'all' || room.type === filters.type;
      const matchesLocation = filters.location === 'all' || room.location === filters.location;
      const matchesAvailability =
        filters.availability === 'all' ||
        (filters.availability === 'available' ? room.isAvailable : !room.isAvailable);
      const matchesCapacity = !minCapacity || Number(room.capacity) >= minCapacity;

      return (
        matchesSearch &&
        matchesType &&
        matchesLocation &&
        matchesAvailability &&
        matchesCapacity
      );
    });
  }, [rooms, search, filters]);

  const updateFilter = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const resetFilters = () => {
    setSearch('');
    setFilters({
      type: 'all',
      location: 'all',
      availability: 'all',
      minCapacity: '',
    });
  };

  return (
    <section className="page-section">
      <div className="page-title">
        <div>
          <h1>{t('roomsPage.title')}</h1>
          <p>{t('roomsPage.subtitle')}</p>
        </div>
      </div>

      <Message type="error" text={error} />

      {loading ? (
        <LoadingState text={t('roomsPage.loading')} />
      ) : (
        <>
          <div className="filters-panel">
            <label className="search-box">
              {t('common.search')}
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('roomsPage.searchPlaceholder')}
              />
            </label>
            <label>
              {t('common.type')}
              <select name="type" value={filters.type} onChange={updateFilter}>
                <option value="all">{t('roomsPage.allTypes')}</option>
                {filterOptions.types.map((type) => (
                  <option value={type} key={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('common.location')}
              <select name="location" value={filters.location} onChange={updateFilter}>
                <option value="all">{t('roomsPage.allLocations')}</option>
                {filterOptions.locations.map((location) => (
                  <option value={location} key={location}>
                    {location}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('roomsPage.minSeats')}
              <input
                name="minCapacity"
                type="number"
                min="1"
                value={filters.minCapacity}
                onChange={updateFilter}
                placeholder={t('roomsPage.any')}
              />
            </label>
            <label>
              {t('common.status')}
              <select name="availability" value={filters.availability} onChange={updateFilter}>
                <option value="all">{t('roomsPage.anyStatus')}</option>
                <option value="available">{t('status.available')}</option>
                <option value="unavailable">{t('status.unavailable')}</option>
              </select>
            </label>
            <div className="filters-summary">
              <strong>{filteredRooms.length}</strong>
              <span>{filteredRooms.length === 1 ? t('roomsPage.roomFound') : t('roomsPage.roomsFound')}</span>
              <button className="button ghost small" type="button" onClick={resetFilters}>
                {t('common.reset')}
              </button>
            </div>
          </div>

          {filteredRooms.length === 0 ? (
            <EmptyState title={t('roomsPage.noRoomsTitle')} text={t('roomsPage.noRoomsText')} />
          ) : (
            <div className="room-grid compact-room-grid">
              {filteredRooms.map((room) => {
                const roomImages = getRoomImages(room);

                return (
                  <article className="room-card compact-room-card" key={room._id}>
                    <div className="room-card-media">
                      {roomImages[0] ? (
                        <img className="room-card-image" src={roomImages[0]} alt={room.name} />
                      ) : (
                        <div className="room-card-image placeholder">{t('common.noPhoto')}</div>
                      )}
                      {roomImages.length > 1 && (
                        <span className="photo-count">{roomImages.length} {t('common.photos')}</span>
                      )}
                    </div>
                    <div className="room-card-header">
                      <div>
                        <h2>{room.name}</h2>
                        <p>{room.type}</p>
                      </div>
                      <span className={room.isAvailable ? 'availability on' : 'availability off'}>
                        {room.isAvailable ? t('status.available') : t('status.unavailable')}
                      </span>
                    </div>
                    <dl className="room-meta">
                      <div>
                        <dt>{t('common.seats')}</dt>
                        <dd>{room.capacity}</dd>
                      </div>
                      <div>
                        <dt>{t('common.location')}</dt>
                        <dd>{room.location}</dd>
                      </div>
                    </dl>
                    <p className="room-description">
                      {room.description || t('common.noDescription')}
                    </p>
                    <a className="button primary wide" href={`#/rooms/${room._id}`}>
                      {t('roomsPage.viewAndBook')}
                    </a>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default RoomsPage;
