import { useEffect, useState } from 'react';
import LoadingState from '../components/LoadingState.jsx';
import Message from '../components/Message.jsx';
import { usersApi } from '../services/api.js';
import { formatDateTime } from '../utils/date.js';
import { getErrorText } from '../utils/i18n.js';

const AdminUsersPage = ({ t, language }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const data = await usersApi.list();
        setUsers(data.users);
      } catch (apiError) {
        setError(getErrorText(apiError.message, t));
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  return (
    <section className="page-section">
      <div className="page-title">
        <div>
          <h1>{t('usersPage.title')}</h1>
          <p>{t('usersPage.subtitle')}</p>
        </div>
      </div>

      <Message type="error" text={error} />

      {loading ? (
        <LoadingState text={t('usersPage.loading')} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('common.name')}</th>
                <th>{t('common.email')}</th>
                <th>{t('usersPage.role')}</th>
                <th>{t('usersPage.created')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{t(`role.${user.role}`)}</td>
                  <td>{formatDateTime(user.createdAt, language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default AdminUsersPage;
