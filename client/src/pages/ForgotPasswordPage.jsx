import { useState } from 'react';
import Message from '../components/Message.jsx';
import { authApi } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';

const ForgotPasswordPage = ({ t }) => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitResetRequest = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      await authApi.forgotPassword({ email });
      setMessage(t('auth.passwordResetEmailSent'));
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-panel">
        <h1>{t('auth.forgotPasswordTitle')}</h1>
        <p>{t('auth.forgotPasswordSubtitle')}</p>
        <Message type="success" text={message} />
        <Message type="error" text={error} />
        <form className="form-stack" onSubmit={submitResetRequest}>
          <label>
            {t('common.email')}
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <button className="button primary wide" type="submit" disabled={loading}>
            {loading ? t('auth.sendingEmail') : t('auth.sendResetLink')}
          </button>
        </form>
        <p className="auth-note">
          <a href="#/login">{t('auth.goToLogin')}</a>
        </p>
      </div>
    </section>
  );
};

export default ForgotPasswordPage;
