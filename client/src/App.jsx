import { useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import { authApi, bookingsApi, clearAuth, getStoredAuth, roomsApi, storeAuth, usersApi } from './services/api.js';
import { createTranslator, getStoredLanguage, storeLanguage } from './utils/i18n.js';
import { useHashRoute } from './utils/useHashRoute.js';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';
import AdminRoomsPage from './pages/AdminRoomsPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import RoomDetailsPage from './pages/RoomDetailsPage.jsx';
import RoomsPage from './pages/RoomsPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';

const getRoutePath = (route) => route.split('?')[0];

const getRouteToken = (route) => {
  const query = route.split('?')[1] || '';
  return new URLSearchParams(query).get('token') || '';
};

const App = () => {
  const storedAuth = useMemo(() => getStoredAuth(), []);
  const [language, setLanguage] = useState(() => getStoredLanguage());
  const [user, setUser] = useState(storedAuth.user);
  const [checkingAuth, setCheckingAuth] = useState(Boolean(storedAuth.token));
  const { route, navigate } = useHashRoute();
  const t = useMemo(() => createTranslator(language), [language]);

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    storeLanguage(nextLanguage);
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const loadProfile = async () => {
      if (!storedAuth.token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const data = await authApi.me();
        setUser(data.user);
        storeAuth({ token: storedAuth.token, user: data.user });
      } catch (_error) {
        clearAuth();
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    loadProfile();
  }, [storedAuth.token]);

  useEffect(() => {
    if (!user) {
      return;
    }

    roomsApi.list().catch(() => {});
    roomsApi.manageable().catch(() => {});
    bookingsApi.mine().catch(() => {});

    if (user.role === 'admin') {
      bookingsApi.all().catch(() => {});
      usersApi.list().catch(() => {});
    }
  }, [user?.id, user?.role]);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    navigate('/login');
  };

  const requireAuth = (content) => {
    if (checkingAuth) {
      return <main className="page-shell">{t('auth.checkingSession')}</main>;
    }

    if (!user) {
      return (
        <main className="page-shell">
          <section className="access-panel">
            <h1>{t('auth.loginRequired')}</h1>
            <p>{t('auth.loginRequiredText')}</p>
            <a className="button primary" href="#/login">
              {t('common.login')}
            </a>
          </section>
        </main>
      );
    }

    return content;
  };

  const requireAdmin = (content) => {
    return requireAuth(
      user?.role === 'admin' ? (
        content
      ) : (
        <main className="page-shell">
          <section className="access-panel">
            <h1>{t('auth.adminRequired')}</h1>
            <p>{t('auth.adminRequiredText')}</p>
            <a className="button primary" href="#/">
              {t('common.backToDashboard')}
            </a>
          </section>
        </main>
      ),
    );
  };

  const renderPage = () => {
    const routePath = getRoutePath(route);

    if (routePath === '/login') {
      return <LoginPage onAuth={setUser} navigate={navigate} t={t} />;
    }

    if (routePath === '/register') {
      return <RegisterPage onAuth={setUser} navigate={navigate} t={t} />;
    }

    if (routePath === '/verify-email') {
      return <VerifyEmailPage token={getRouteToken(route)} t={t} />;
    }

    if (routePath === '/forgot-password') {
      return <ForgotPasswordPage t={t} />;
    }

    if (routePath === '/reset-password') {
      return <ResetPasswordPage token={getRouteToken(route)} t={t} />;
    }

    if (routePath === '/rooms') {
      return <RoomsPage t={t} />;
    }

    if (routePath.startsWith('/rooms/')) {
      const roomId = routePath.replace('/rooms/', '');
      return <RoomDetailsPage roomId={roomId} user={user} navigate={navigate} t={t} language={language} />;
    }

    if (routePath === '/my-bookings') {
      return requireAuth(<MyBookingsPage t={t} language={language} />);
    }

    if (routePath === '/profile') {
      return requireAuth(<ProfilePage user={user} onAuth={setUser} navigate={navigate} t={t} />);
    }

    if (routePath === '/dashboard') {
      return requireAuth(<DashboardPage user={user} t={t} mode="panel" />);
    }

    if (routePath === '/admin/rooms') {
      return requireAuth(<AdminRoomsPage t={t} />);
    }

    if (routePath === '/admin/bookings') {
      return requireAuth(<AdminBookingsPage t={t} language={language} />);
    }

    if (routePath === '/admin/users') {
      return requireAdmin(<AdminUsersPage t={t} language={language} />);
    }

    return <DashboardPage user={user} t={t} />;
  };

  return (
    <div className="app">
      <Navbar
        user={user}
        route={route}
        language={language}
        onLanguageChange={handleLanguageChange}
        onLogout={handleLogout}
        t={t}
      />
      <main className="page-shell">{renderPage()}</main>
    </div>
  );
};

export default App;
