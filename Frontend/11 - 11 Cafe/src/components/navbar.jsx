import React, { useState, useEffect } from 'react';
import {
  Coffee,
  ShoppingBag,
  PlusCircle,
  BarChart3,
  TrendingUp,
  User,
  Lock,
  Unlock,
  LogOut,
  Clock,
} from 'lucide-react';

const CAFE_LOGO_URL = '/1111-logo.png';

export default function Navbar({
  page,
  setPage,
  onProtectedNav,
  onLock,
  ownerProfile,
}) {
  const [now, setNow] = useState(() => new Date());
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const todayStr = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const timeStr = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const isAdminActive = page === 'admin';

  const adminBtnStyle = isAdminActive
    ? {
        backgroundColor: '#ecfdf5',
        color: '#065f46',
        border: '1.5px solid #10b981',
        boxShadow: '0 0 0 3px rgba(16, 185, 129, 0.18)',
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      }
    : {
        transition: 'background-color 0.2s ease, border-color 0.2s ease',
      };

  const adminIconStyle = isAdminActive
    ? {
        backgroundColor: '#10b981',
        color: '#ffffff',
        transition: 'background-color 0.2s ease',
      }
    : {
        transition: 'background-color 0.2s ease',
      };

  return (
    <>
      <header className="top-navbar">
        <div className="navbar-container">
          <div className="brand-box">
            <div className="brand-icon">
              {!logoError ? (
                <img
                  src={CAFE_LOGO_URL}
                  alt="11:11 Cafe"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <Coffee size={20} />
              )}
            </div>
            <div>
              <h1 className="brand-title">11:11 Cafe</h1>
              <span className="brand-subtitle">CAFE POS SYSTEM</span>
            </div>
          </div>

          <nav className="desktop-nav">
            <button
              type="button"
              onClick={() => setPage('billing')}
              className={`nav-btn ${page === 'billing' ? 'active' : ''}`}
            >
              <ShoppingBag size={16} />
              Create Bill
            </button>
            <button
              type="button"
              onClick={() => onProtectedNav('dishes')}
              className={`nav-btn ${page === 'dishes' ? 'active' : ''}`}
            >
              <PlusCircle size={16} />
              Add Menu
              <Lock size={12} className="lock-icon" />
            </button>
            <button
              type="button"
              onClick={() => onProtectedNav('history')}
              className={`nav-btn ${page === 'history' ? 'active' : ''}`}
            >
              <BarChart3 size={16} />
              Sales History
              <Lock size={12} className="lock-icon" />
            </button>
            <button
              type="button"
              onClick={() => onProtectedNav('profit-loss')}
              className={`nav-btn ${page === 'profit-loss' ? 'active' : ''}`}
            >
              <TrendingUp size={16} />
              Profit &amp; Loss
              <Lock size={12} className="lock-icon" />
            </button>
          </nav>

          <div className="nav-right">
            <div className="datetime-badge" title="Current Date & Live Time">
              <span className="date-part">{todayStr}</span>
              <span className="datetime-sep">|</span>
              <span className="time-part">
                <Clock size={13} />
                {timeStr}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onProtectedNav('admin')}
              className={`owner-avatar-btn ${isAdminActive ? 'active' : ''}`}
              style={adminBtnStyle}
              title={
                isAdminActive
                  ? 'Admin Panel Active'
                  : 'Open Owner Admin Settings'
              }
            >
              <div className="owner-avatar-circle" style={adminIconStyle}>
                {ownerProfile?.photo ? (
                  <img
                    src={ownerProfile.photo}
                    alt="Owner"
                    className="owner-avatar-img"
                  />
                ) : (
                  <User size={16} />
                )}
              </div>
              <span className="hide-mobile">
                {ownerProfile?.name || 'Admin'}
              </span>
              {isAdminActive ? (
                <Unlock size={12} style={{ color: '#059669' }} />
              ) : (
                <Lock size={11} className="lock-icon" />
              )}
            </button>

            <button
              type="button"
              onClick={onLock}
              className="btn-lock"
              title="Lock / Logout"
            >
              <LogOut size={16} />
              <span className="hide-mobile">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <button
          type="button"
          onClick={() => setPage('billing')}
          className={`mobile-nav-btn ${page === 'billing' ? 'active' : ''}`}
        >
          <ShoppingBag size={20} />
          <span>Bill</span>
        </button>
        <button
          type="button"
          onClick={() => onProtectedNav('dishes')}
          className={`mobile-nav-btn ${page === 'dishes' ? 'active' : ''}`}
        >
          <PlusCircle size={20} />
          <span>Menu</span>
        </button>
        <button
          type="button"
          onClick={() => onProtectedNav('history')}
          className={`mobile-nav-btn ${page === 'history' ? 'active' : ''}`}
        >
          <BarChart3 size={20} />
          <span>Sales</span>
        </button>
        <button
          type="button"
          onClick={() => onProtectedNav('profit-loss')}
          className={`mobile-nav-btn ${page === 'profit-loss' ? 'active' : ''}`}
        >
          <TrendingUp size={20} />
          <span>P&amp;L</span>
        </button>
        <button
          type="button"
          onClick={() => onProtectedNav('admin')}
          className={`mobile-nav-btn ${isAdminActive ? 'active' : ''}`}
          style={
            isAdminActive
              ? {
                  backgroundColor: '#ecfdf5',
                  color: '#065f46',
                  borderRadius: '10px',
                }
              : {}
          }
        >
          <User
            size={20}
            style={isAdminActive ? { color: '#10b981' } : {}}
          />
          <span>Admin</span>
        </button>
      </nav>
    </>
  );
}


