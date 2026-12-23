import { useEffect, useState } from 'react';
import { roomsApi } from '../services/api.js';

const actionIcons = {
  rooms: (
    <>
      <path d="M4 6.5h16" />
      <path d="M6 6.5v13" />
      <path d="M18 6.5v13" />
      <path d="M9 10h6" />
      <path d="M9 14h6" />
    </>
  ),
  bookings: (
    <>
      <path d="M7 4v3" />
      <path d="M17 4v3" />
      <path d="M4 9h20" />
      <rect x="5" y="6" width="18" height="17" rx="3" />
      <path d="M9 14h1" />
      <path d="M14 14h1" />
      <path d="M19 14h1" />
    </>
  ),
  manageRooms: (
    <>
      <path d="M4 20V6.5L14 3l10 3.5V20" />
      <path d="M8 20v-7h6v7" />
      <path d="M17 12h4" />
      <path d="M17 16h4" />
    </>
  ),
  requests: (
    <>
      <path d="M5 5h12l4 4v15H5z" />
      <path d="M17 5v5h5" />
      <path d="M9 15l2.2 2.2L16 12.5" />
    </>
  ),
  users: (
    <>
      <circle cx="10" cy="8" r="4" />
      <path d="M3 22c1.2-4 4-6 7-6s5.8 2 7 6" />
      <path d="M18 10c1.8.2 3 1.5 3 3.2" />
      <path d="M20 22c-.4-1.8-1.3-3.2-2.8-4.1" />
    </>
  ),
};

const DashboardActionIcon = ({ name }) => (
  <span className="action-icon" aria-hidden="true">
    <svg viewBox="0 0 28 28">
      {actionIcons[name]}
    </svg>
  </span>
);

const DashboardActionCard = ({ action }) => (
  <a className="action-card" href={action.href}>
    <div className="action-card-title">
      <DashboardActionIcon name={action.icon} />
      <h2>{action.title}</h2>
    </div>
    <p>{action.text}</p>
  </a>
);

const DashboardPage = ({ user, t, mode = 'home' }) => {
  const [hasManageableRooms, setHasManageableRooms] = useState(user?.role === 'admin');

  useEffect(() => {
    let isCurrent = true;

    if (mode !== 'panel' || !user) {
      return undefined;
    }

    if (user.role === 'admin') {
      setHasManageableRooms(true);
      return undefined;
    }

    setHasManageableRooms(false);

    const loadManageableRooms = async () => {
      try {
        const data = await roomsApi.manageable();

        if (isCurrent) {
          setHasManageableRooms((data.rooms || []).length > 0);
        }
      } catch (_error) {
        if (isCurrent) {
          setHasManageableRooms(false);
        }
      }
    };

    loadManageableRooms();

    return () => {
      isCurrent = false;
    };
  }, [mode, user?.id, user?.role]);

  const landingFeatures = [
    {
      title: t('landing.roomPhotosTitle'),
      text: t('landing.roomPhotosText'),
      type: 'photos',
    },
    {
      title: t('landing.availabilityTitle'),
      text: t('landing.availabilityText'),
      type: 'calendar',
    },
    {
      title: t('landing.approvalsTitle'),
      text: t('landing.approvalsText'),
      type: 'approvalFlow',
    },
  ];

  const bookingSteps = [
    t('landing.stepRoom'),
    t('landing.stepTime'),
    t('landing.stepRequest'),
    t('landing.stepApproval'),
  ];

  const managerActions = [
    { title: t('dashboard.manageRooms'), href: '#/admin/rooms', text: t('dashboard.manageRoomsText'), icon: 'manageRooms' },
  ];

  if (hasManageableRooms) {
    managerActions.push({
      title: t('common.allBookings'),
      href: '#/admin/bookings',
      text: t('dashboard.allBookingsText'),
      icon: 'requests',
    });
  }

  const adminOnlyActions =
    user?.role === 'admin'
      ? [{ title: t('common.users'), href: '#/admin/users', text: t('dashboard.usersText'), icon: 'users' }]
      : [];

  const userActions = [
    { title: t('landing.browseRooms'), href: '#/rooms', text: t('dashboard.browseText'), icon: 'rooms' },
    { title: t('common.myBookings'), href: '#/my-bookings', text: t('dashboard.myBookingsText'), icon: 'bookings' },
  ];

  if (mode === 'home') {
    return (
      <section className="landing-page hype-landing">
        <div className="landing-hero">
          <div className="landing-hero-content">
            <h1>{t('landing.heroTitle')}</h1>
            <p>{t('landing.heroText')}</p>
            <div className="landing-actions">
              <a className="button primary" href="#/rooms">
                {t('landing.browseRooms')}
              </a>
              <a className="button ghost light" href={user ? '#/dashboard' : '#/login'}>
                {user ? t('common.panel') : t('common.login')}
              </a>
            </div>
          </div>
          <div className="availability-preview" aria-label={t('landing.liveAvailability')}>
            <div className="preview-header">
              <strong>{t('landing.liveAvailability')}</strong>
              <span>{t('landing.thisWeek')}</span>
            </div>
            <div className="preview-grid">
              {t('calendar.days').slice(0, 6).map((day) => (
                <span key={day}>{day}</span>
              ))}
              {['free', 'free', 'busy', 'free', 'free', 'busy'].map((status, index) => (
                <i className={status} key={`main-${index}`} />
              ))}
              {['free', 'busy', 'free', 'free', 'off', 'free'].map((status, index) => (
                <i className={status} key={`project-${index}`} />
              ))}
              {['free', 'free', 'free', 'busy', 'free', 'off'].map((status, index) => (
                <i className={status} key={`study-${index}`} />
              ))}
            </div>
            <div className="preview-legend">
              <span><i className="free" />{t('landing.available')}</span>
              <span><i className="busy" />{t('landing.busy')}</span>
              <span><i className="off" />{t('landing.closed')}</span>
            </div>
          </div>
        </div>

        <section className="landing-section">
          <div className="section-heading">
            <h2>{t('landing.sectionTitle')}</h2>
            <p>{t('landing.sectionText')}</p>
          </div>
          <div className="landing-feature-grid">
            {landingFeatures.map((feature) => (
              <article className={`landing-feature-card feature-${feature.type}`} key={feature.title}>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
                <div className="feature-visual" aria-hidden="true">
                  {feature.type === 'photos' && <img src="/landing-room-card.png" alt="" />}
                  {feature.type === 'calendar' && (
                    <div className="mini-calendar">
                      {Array.from({ length: 14 }, (_item, index) => (
                        <span className={index === 5 || index === 10 ? 'busy' : index > 3 && index < 8 ? 'free' : ''} key={index} />
                      ))}
                    </div>
                  )}
                  {feature.type === 'approvalFlow' && (
                    <div className="approval-flow-board">
                      <div className="status-stack">
                        <span>{t('status.pending')}</span>
                        <span>{t('status.approved')}</span>
                        <span>{t('status.rejected')}</span>
                      </div>
                      <div className="approval-board">
                        <div>
                          <strong>{t('landing.conferenceA')}</strong>
                          <span className="approved">{t('status.approved')}</span>
                        </div>
                        <div>
                          <strong>{t('landing.projectRoom')}</strong>
                          <span className="pending">{t('status.pending')}</span>
                        </div>
                        <div>
                          <strong>{t('landing.studyRoom')}</strong>
                          <span className="rejected">{t('status.rejected')}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section landing-flow-section">
          <div className="section-heading">
            <h2>{t('landing.flowTitle')}</h2>
            <p>{t('landing.flowText')}</p>
          </div>
          <ol className="booking-flow">
            {bookingSteps.map((step, index) => (
              <li key={step}>
                <span>{index + 1}</span>
                <strong>{step}</strong>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-section role-section">
          <article>
            <h2>{t('landing.forUsers')}</h2>
            <p>{t('landing.forUsersText')}</p>
            <a className="button ghost" href={user ? '#/rooms' : '#/register'}>
              {user ? t('landing.browseRooms') : t('landing.createAccount')}
            </a>
          </article>
          <article>
            <h2>{t('landing.forAdmins')}</h2>
            <p>{t('landing.forAdminsText')}</p>
            <a className="button ghost" href={user?.role === 'admin' ? '#/admin/bookings' : '#/login'}>
              {user?.role === 'admin' ? t('common.allBookings') : t('landing.adminLogin')}
            </a>
          </article>
        </section>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="page-title">
        <div>
          <h1>{t('dashboard.title')}</h1>
          <p>{t('dashboard.signedIn', { name: user.name, role: t(`role.${user.role}`) })}</p>
        </div>
      </div>

      <div className="dashboard-grid">
        {userActions.map((action) => (
          <DashboardActionCard action={action} key={action.title} />
        ))}
        {managerActions.map((action) => (
          <DashboardActionCard action={action} key={action.title} />
        ))}
        {adminOnlyActions.map((action) => (
          <DashboardActionCard action={action} key={action.title} />
        ))}
      </div>
    </section>
  );
};

export default DashboardPage;
