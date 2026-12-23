import { useState } from 'react';
import Message from '../components/Message.jsx';
import { authApi } from '../services/api.js';
import { getErrorText } from '../utils/i18n.js';

const RegisterPage = ({ t }) => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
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
      await authApi.register(form);
      setMessage(t('auth.registrationEmailSent'));
      setForm({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
      });
    } catch (apiError) {
      setError(getErrorText(apiError.message, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-panel">
        <h1>{t('auth.registerTitle')}</h1>
        <p>{t('auth.registerSubtitle')}</p>
        <Message type="success" text={message} />
        <Message type="error" text={error} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            {t('common.name')}
            <input name="name" value={form.name} onChange={updateField} required />
          </label>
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
              autoComplete="new-password"
              minLength="8"
              value={form.password}
              onChange={updateField}
              required
            />
          </label>
          <label>
            {t('auth.repeatPassword')}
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
            {loading ? t('auth.creatingAccount') : t('common.register')}
          </button>
        </form>
        <p className="auth-note">
          <a href="#/login">{t('auth.goToLogin')}</a>
        </p>
      </div>
    </section>
  );
};

export default RegisterPage;
