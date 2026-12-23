import { useState } from 'react';
import Message from '../components/Message.jsx';
import { authApi, clearAuth, updateStoredUser } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';

const ProfilePage = ({ user, onAuth, navigate, t }) => {
  const [profileForm, setProfileForm] = useState({
    name: user.name,
    email: user.email,
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletingProfile, setDeletingProfile] = useState(false);

  const updateProfileField = (event) => {
    setProfileForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const updatePasswordField = (event) => {
    setPasswordForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const submitProfile = async (event) => {
    event.preventDefault();
    setProfileMessage('');
    setProfileError('');
    setSavingProfile(true);

    try {
      const emailChanged = profileForm.email.trim().toLowerCase() !== user.email.toLowerCase();
      const data = await authApi.updateProfile(profileForm);
      updateStoredUser(data.user);
      onAuth(data.user);
      setProfileMessage(emailChanged ? t('profile.emailVerificationSent') : t('profile.updated'));
    } catch (apiError) {
      setProfileError(getErrorText(apiError.message, t));
    } finally {
      setSavingProfile(false);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    if (passwordForm.newPassword.length < 8) {
      setPasswordError(t('profile.newPasswordMin'));
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError(t('auth.passwordMismatch'));
      return;
    }

    setSavingPassword(true);

    try {
      await authApi.changePassword(passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordMessage(t('profile.changed'));
    } catch (apiError) {
      setPasswordError(getErrorText(apiError.message, t));
    } finally {
      setSavingPassword(false);
    }
  };

  const deleteProfile = async () => {
    setProfileMessage('');
    setProfileError('');

    if (!window.confirm(t('profile.deleteConfirm'))) {
      return;
    }

    setDeletingProfile(true);

    try {
      await authApi.deleteProfile();
      clearAuth();
      onAuth(null);
      navigate('/');
    } catch (apiError) {
      setProfileError(getErrorText(apiError.message, t));
      setDeletingProfile(false);
    }
  };

  return (
    <section className="page-section profile-grid">
      <div className="form-panel">
        <h1>{t('profile.title')}</h1>
        <p>{t('profile.subtitle')}</p>
        <Message type="success" text={profileMessage} />
        <Message type="error" text={profileError} />

        <form className="form-stack" onSubmit={submitProfile}>
          <label>
            {t('common.name')}
            <input name="name" value={profileForm.name} onChange={updateProfileField} required />
          </label>
          <label>
            {t('common.email')}
            <input
              name="email"
              type="email"
              value={profileForm.email}
              onChange={updateProfileField}
              required
            />
          </label>
          <button className="button primary wide" type="submit" disabled={savingProfile}>
            {savingProfile ? t('profile.saving') : t('profile.saveProfile')}
          </button>
        </form>
      </div>

      <div className="form-panel">
        <h2>{t('profile.changePassword')}</h2>
        <p>{t('profile.passwordHint')}</p>
        <Message type="success" text={passwordMessage} />
        <Message type="error" text={passwordError} />

        <form className="form-stack" onSubmit={submitPassword}>
          <label>
            {t('profile.currentPassword')}
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={updatePasswordField}
              required
            />
          </label>
          <label>
            {t('profile.newPassword')}
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength="8"
              value={passwordForm.newPassword}
              onChange={updatePasswordField}
              required
            />
          </label>
          <label>
            {t('profile.repeatNewPassword')}
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength="8"
              value={passwordForm.confirmPassword}
              onChange={updatePasswordField}
              required
            />
          </label>
          <button className="button primary wide" type="submit" disabled={savingPassword}>
            {savingPassword ? t('profile.changing') : t('profile.changePassword')}
          </button>
        </form>
      </div>

      <div className="form-panel danger-panel">
        <h2>{t('profile.deleteProfile')}</h2>
        <p>{user.isPrimaryAdmin ? t('profile.primaryAdminDeleteText') : t('profile.deleteProfileText')}</p>
        {user.isPrimaryAdmin ? (
          <Message type="info" text={t('profile.primaryAdminProtected')} />
        ) : (
          <button
            className="button danger wide"
            type="button"
            disabled={deletingProfile}
            onClick={deleteProfile}
          >
            {deletingProfile ? t('profile.deletingProfile') : t('profile.deleteProfile')}
          </button>
        )}
      </div>
    </section>
  );
};

export default ProfilePage;
