import { useEffect, useRef, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import Message from '../components/Message.jsx';
import { roomsApi } from '../services/api.js';
import { isSupabaseConfigured, removeRoomImages, uploadRoomImage } from '../services/supabase.js';
import { getErrorText } from '../utils/i18n.js';
import { getRoomImages } from '../utils/roomImages.js';

const emptyRoom = {
  name: '',
  type: '',
  capacity: 1,
  location: '',
  description: '',
  bookingContactInfo: '',
  imageUrls: '',
  equipment: '',
  isAvailable: true,
};

const toFormRoom = (room) => ({
  ...room,
  imageUrls: getRoomImages(room).join('\n'),
  equipment: room.equipment?.join(', ') || '',
});

const parseImageUrlsText = (value) => {
  return value
    .split(/\n|,/)
    .map((url) => url.trim())
    .filter(Boolean);
};

const AdminRoomsPage = ({ t }) => {
  const fileInputRef = useRef(null);
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(emptyRoom);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);
  const [imageInputKey, setImageInputKey] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadRooms = async () => {
    try {
      const data = await roomsApi.manageable();
      setRooms(data.rooms);
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (imageFiles.length === 0) {
      setImagePreviewUrls([]);
      return undefined;
    }

    const previewUrls = imageFiles.map((file) => URL.createObjectURL(file));
    setImagePreviewUrls(previewUrls);

    return () => {
      previewUrls.forEach((previewUrl) => URL.revokeObjectURL(previewUrl));
    };
  }, [imageFiles]);

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const resetForm = () => {
    setForm({ ...emptyRoom });
    setEditingId(null);
    setImageFiles([]);
    setImagePreviewUrls([]);
    setUploadingImage(false);
    setImageInputKey((current) => current + 1);
  };

  const updateImageFile = (event) => {
    setImageFiles(Array.from(event.target.files || []));
  };

  const openImageFilePicker = () => {
    fileInputRef.current?.click();
  };

  const submitRoom = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      if (imageFiles.length > 0 && !isSupabaseConfigured) {
        setError(t('adminRooms.supabaseHint'));
        return;
      }

      setUploadingImage(true);

      const existingImageUrls = parseImageUrlsText(form.imageUrls);
      const uploadedImageUrls =
        imageFiles.length > 0 ? await Promise.all(imageFiles.map((file) => uploadRoomImage(file))) : [];

      const imageUrls = [...new Set([...existingImageUrls, ...uploadedImageUrls])];

      const payload = {
        ...form,
        capacity: Number(form.capacity),
        imageUrl: imageUrls[0] || '',
        imageUrls,
      };

      if (editingId) {
        await roomsApi.update(editingId, payload);
        setMessage(t('adminRooms.updated'));
      } else {
        await roomsApi.create(payload);
        setMessage(t('adminRooms.created'));
      }

      resetForm();
      await loadRooms();
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setUploadingImage(false);
    }
  };

  const editRoom = (room) => {
    setEditingId(room._id);
    setForm(toFormRoom(room));
    setImageFiles([]);
    setImagePreviewUrls([]);
    setImageInputKey((current) => current + 1);
    setMessage('');
    setError('');
  };

  const deleteRoom = async (room) => {
    setError('');
    setMessage('');

    if (!window.confirm(t('adminRooms.deleteConfirm'))) {
      return;
    }

    try {
      const data = await roomsApi.remove(room._id);
      const roomImages =
        data.deletedImageUrls?.length > 0 ? data.deletedImageUrls : getRoomImages(room);

      if (roomImages.length > 0) {
        try {
          await removeRoomImages(roomImages);
        } catch (_storageError) {
          setError(t('adminRooms.storageCleanupWarning'));
        }
      }

      setMessage(t('adminRooms.deleted'));
      await loadRooms();
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    }
  };

  return (
    <section className="page-section two-column admin-layout">
      <div className="form-panel room-form-panel">
        <h1>{editingId ? t('adminRooms.editRoom') : t('adminRooms.createRoom')}</h1>
        <Message type="success" text={message} />
        <Message type="error" text={error} />
        <form className="form-stack" onSubmit={submitRoom}>
          <label>
            <span className="field-label">
              {t('common.name')}
              <span className="required-mark">*</span>
            </span>
            <input name="name" value={form.name} onChange={updateField} required />
          </label>
          <label>
            <span className="field-label">
              {t('common.type')}
              <span className="required-mark">*</span>
            </span>
            <input name="type" value={form.type} onChange={updateField} required />
          </label>
          <label>
            <span className="field-label">
              {t('common.capacity')}
              <span className="required-mark">*</span>
            </span>
            <input
              name="capacity"
              type="number"
              min="1"
              value={form.capacity}
              onChange={updateField}
              required
            />
          </label>
          <label>
            <span className="field-label">
              {t('common.location')}
              <span className="required-mark">*</span>
            </span>
            <input name="location" value={form.location} onChange={updateField} required />
          </label>
          <label>
            <span className="field-label">
              {t('common.description')}
              <span className="required-mark">*</span>
            </span>
            <textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={updateField}
              required
            />
          </label>
          <label>
            {t('adminRooms.bookingContactInfo')}
            <textarea
              name="bookingContactInfo"
              rows="4"
              value={form.bookingContactInfo}
              onChange={updateField}
              placeholder={t('adminRooms.bookingContactInfoPlaceholder')}
            />
            <span className="helper-text">{t('adminRooms.bookingContactInfoHint')}</span>
          </label>
          <label>
            {t('adminRooms.imageUrls')}
            <textarea
              name="imageUrls"
              rows="3"
              value={form.imageUrls}
              onChange={updateField}
              placeholder={t('adminRooms.imageUrlsPlaceholder')}
            />
          </label>
          <div className="file-upload-field">
            <span>{t('adminRooms.uploadImages')}</span>
            <input
              className="file-upload-input"
              key={imageInputKey}
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={updateImageFile}
            />
            <button className="button ghost file-upload-button" type="button" onClick={openImageFilePicker}>
              {t('adminRooms.addPhoto')}
            </button>
            <span className="helper-text">
              {imageFiles.length > 0
                ? t('adminRooms.selectedPhotoCount', { count: imageFiles.length })
                : t('adminRooms.addPhotoHint')}
            </span>
          </div>
          {!isSupabaseConfigured && (
            <p className="helper-text">
              {t('adminRooms.supabaseHint')}
            </p>
          )}
          {(form.imageUrls || imagePreviewUrls.length > 0) && (
            <div className="room-image-preview-box">
              <div className="room-image-preview-grid">
                {[...parseImageUrlsText(form.imageUrls), ...imagePreviewUrls].map((imageUrl) => (
                  <img className="room-image-preview" src={imageUrl} alt={t('adminRooms.previewAlt')} key={imageUrl} />
                ))}
              </div>
              {imageFiles.length > 0 && (
                <p className="helper-text">
                  {t('adminRooms.selectedFiles', { files: imageFiles.map((file) => file.name).join(', ') })}
                </p>
              )}
            </div>
          )}
          <label>
            {t('common.equipment')}
            <input
              name="equipment"
              value={form.equipment}
              onChange={updateField}
              placeholder={t('adminRooms.equipmentPlaceholder')}
            />
          </label>
          <label className="checkbox-line">
            <input
              name="isAvailable"
              type="checkbox"
              checked={form.isAvailable}
              onChange={updateField}
            />
            {t('adminRooms.availableForBooking')}
          </label>
          <div className="button-row">
            <button className="button primary" type="submit" disabled={uploadingImage}>
              {uploadingImage ? t('adminRooms.uploading') : editingId ? t('adminRooms.saveRoom') : t('adminRooms.createRoom')}
            </button>
            {editingId && (
              <button className="button ghost" type="button" onClick={resetForm}>
                {t('adminRooms.cancelEdit')}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="list-panel">
        <h2>{t('common.rooms')}</h2>
        {loading ? (
          <LoadingState text={t('roomsPage.loading')} />
        ) : rooms.length === 0 ? (
          <EmptyState title={t('adminRooms.emptyTitle')} text={t('adminRooms.emptyText')} />
        ) : (
          <div className="admin-list">
            {rooms.map((room) => {
              const roomImages = getRoomImages(room);

              return (
                <article className="admin-row" key={room._id}>
                  {roomImages[0] ? (
                    <img className="admin-room-thumb" src={roomImages[0]} alt={room.name} />
                  ) : (
                    <div className="admin-room-thumb placeholder">{t('common.noPhoto')}</div>
                  )}
                  <div>
                    <h3>{room.name}</h3>
                    <p>
                      {t('adminRooms.roomSummary', {
                        type: room.type,
                        location: room.location,
                        capacity: room.capacity,
                      })}
                      {roomImages.length > 1 ? t('adminRooms.photosSummary', { count: roomImages.length }) : ''}
                    </p>
                  </div>
                  <div className="button-row compact">
                    <button className="button ghost small" type="button" onClick={() => editRoom(room)}>
                      {t('common.edit')}
                    </button>
                    <button
                      className="button danger small"
                      type="button"
                      onClick={() => deleteRoom(room)}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default AdminRoomsPage;
