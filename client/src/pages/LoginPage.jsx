import { useState } from 'react';
import Message from '../components/Message.jsx';
import { authApi, storeAuth } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';

const LoginPage = ({ onAuth, navigate, t }) => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [canResendVerification, setCanResendVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setCanResendVerification(false);
    setLoading(true);

    try {
      const data = await authApi.login(form);
      storeAuth(data);
      onAuth(data.user);
      navigate('/');
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
      setCanResendVerification(apiError.message === 'Email is not verified');
    } finally {
      setLoading(false);
    }
  };

  const resendVerificationEmail = async () => {
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await authApi.resendVerification({ email: form.email });
      setMessage(t('auth.verificationEmailSent'));
      setCanResendVerification(false);
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-panel">
        <h1>{t('auth.loginTitle')}</h1>
        <p>{t('auth.loginSubtitle')}</p>
        <Message type="success" text={message} />
        <Message type="error" text={error} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            {t('common.email')}
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={updateField}
              required
            />
          </label>
          <label>
            {t('common.password')}
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={updateField}
              required
            />
          </label>
          <button className="button primary wide" type="submit" disabled={loading}>
            {loading ? t('auth.signingIn') : t('common.login')}
          </button>
        </form>
        {canResendVerification && (
          <button className="button ghost wide auth-secondary-action" type="button" onClick={resendVerificationEmail} disabled={loading}>
            {t('auth.resendVerification')}
          </button>
        )}
        <p className="auth-note">
          <a href="#/forgot-password">{t('auth.forgotPassword')}</a>
        </p>
      </div>
    </section>
  );
};

export default LoginPage;
