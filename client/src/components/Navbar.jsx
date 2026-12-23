import { useEffect, useRef, useState } from 'react';

const NavLink = ({ href, children, route }) => {
  const target = href.replace('#', '');
  const isActive = target === '/' ? route === '/' : route.startsWith(target);

  return (
    <a className={isActive ? 'active' : ''} href={href}>
      {children}
    </a>
  );
};

const GlobeIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.2 2.4 3.3 5.4 3.3 9s-1.1 6.6-3.3 9" />
    <path d="M12 3c-2.2 2.4-3.3 5.4-3.3 9s1.1 6.6 3.3 9" />
  </svg>
);

const languageOptions = [
  { code: 'uk', flag: '🇺🇦', labelKey: 'common.ukrainian' },
  { code: 'en', flag: '🇬🇧', labelKey: 'common.english' },
];

const Navbar = ({ user, route, language, onLanguageChange, onLogout, t }) => {
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const languageRef = useRef(null);
  const selectedLanguage =
    languageOptions.find((option) => option.code === language) || languageOptions[0];

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (languageRef.current && !languageRef.current.contains(event.target)) {
        setIsLanguageOpen(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setIsLanguageOpen(false);
      }
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const selectLanguage = (nextLanguage) => {
    onLanguageChange(nextLanguage);
    setIsLanguageOpen(false);
  };

  return (
    <header className="app-header">
      <a className="brand" href="#/">
        <span className="brand-mark">R</span>
        <span>{t('common.appName')}</span>
      </a>

      <nav className="main-nav" aria-label={t('common.appName')}>
        {user && (
          <NavLink href="#/dashboard" route={route}>
            {t('common.panel')}
          </NavLink>
        )}
        <NavLink href="#/rooms" route={route}>
          {t('common.rooms')}
        </NavLink>
        {user && (
          <NavLink href="#/my-bookings" route={route}>
            {t('common.myBookings')}
          </NavLink>
        )}
        {user && (
          <>
            <NavLink href="#/admin/rooms" route={route}>
              {t('common.adminRooms')}
            </NavLink>
            <NavLink href="#/admin/bookings" route={route}>
              {t('common.allBookings')}
            </NavLink>
          </>
        )}
        {user?.role === 'admin' && (
          <>
            <NavLink href="#/admin/users" route={route}>
              {t('common.users')}
            </NavLink>
          </>
        )}
      </nav>

      <div className="header-actions">
        <div className="language-switcher" ref={languageRef}>
          <span className="sr-only">{t('common.language')}</span>
          <button
            className="language-button"
            aria-label={t('common.selectLanguage')}
            aria-expanded={isLanguageOpen}
            aria-haspopup="listbox"
            type="button"
            onClick={() => setIsLanguageOpen((current) => !current)}
          >
            <GlobeIcon />
            <span className="language-flag" aria-hidden="true">
              {selectedLanguage.flag}
            </span>
            <span>{t(selectedLanguage.labelKey)}</span>
            <span className="language-chevron" aria-hidden="true">
              ▾
            </span>
          </button>
          {isLanguageOpen && (
            <div className="language-menu" role="listbox" aria-label={t('common.selectLanguage')}>
              {languageOptions.map((option) => (
                <button
                  className={option.code === language ? 'active' : ''}
                  type="button"
                  role="option"
                  aria-selected={option.code === language}
                  onClick={() => selectLanguage(option.code)}
                  key={option.code}
                >
                  <span aria-hidden="true">{option.flag}</span>
                  <span>{t(option.labelKey)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {user ? (
          <>
            <span className="user-chip">{user.name}</span>
            <a
              className={route.startsWith('/profile') ? 'button primary' : 'button ghost'}
              href="#/profile"
            >
              {t('common.profile')}
            </a>
            <button className="button ghost" type="button" onClick={onLogout}>
              {t('common.logout')}
            </button>
          </>
        ) : (
          <>
            <a className="button ghost" href="#/login">
              {t('common.login')}
            </a>
            <a className="button primary" href="#/register">
              {t('common.register')}
            </a>
          </>
        )}
      </div>
    </header>
  );
};

export default Navbar;
