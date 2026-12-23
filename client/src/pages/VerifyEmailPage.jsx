import { useEffect, useState } from 'react';
import Message from '../components/Message.jsx';
import { authApi } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';

const VerifyEmailPage = ({ token, t }) => {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setError(t('auth.missingEmailToken'));
        setLoading(false);
        return;
      }

      try {
        await authApi.verifyEmail(token);
        setMessage(t('auth.emailVerified'));
      } catch (apiError) {
        setError(getErrorText(apiError.message, t));
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [token, t]);

  return (
    <section className="auth-layout">
      <div className="auth-panel">
        <h1>{t('auth.verifyEmailTitle')}</h1>
        <p>{loading ? t('auth.verifyingEmail') : t('auth.verifyEmailSubtitle')}</p>
        <Message type="success" text={message} />
        <Message type="error" text={error} />
        <a className="button primary wide" href="#/login">
          {t('auth.goToLogin')}
        </a>
      </div>
    </section>
  );
};

export default VerifyEmailPage;
