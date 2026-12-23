import { useState } from 'react';
import Message from '../components/Message.jsx';
import { authApi } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';

const ResetPasswordPage = ({ token, t }) => {
  const [form, setForm] = useState({
    password: '',
    confirmPassword: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const submitNewPassword = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!token) {
      setError(t('auth.missingResetToken'));
      return;
    }

    if (form.password.length < 8) {
      setError(t('auth.passwordMin'));
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword({ token, ...form });
      setMessage(t('auth.passwordResetSuccess'));
      setForm({ password: '', confirmPassword: '' });
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-panel">
        <h1>{t('auth.resetPasswordTitle')}</h1>
        <p>{t('auth.resetPasswordSubtitle')}</p>
        <Message type="success" text={message} />
        <Message type="error" text={error} />
        <form className="form-stack" onSubmit={submitNewPassword}>
          <label>
            {t('profile.newPassword')}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength="8"
              value={form.password}
              onChange={updateField}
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
              value={form.confirmPassword}
              onChange={updateField}
              required
            />
          </label>
          <button className="button primary wide" type="submit" disabled={loading}>
            {loading ? t('auth.resettingPassword') : t('auth.saveNewPassword')}
          </button>
        </form>
        <p className="auth-note">
          <a href="#/login">{t('auth.goToLogin')}</a>
        </p>
      </div>
    </section>
  );
};

export default ResetPasswordPage;
