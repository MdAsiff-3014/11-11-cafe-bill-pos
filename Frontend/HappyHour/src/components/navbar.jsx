import React, { useState, useEffect } from 'react';
import {
  Store,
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

export default function Navbar({
  page,
  setPage,
  onProtectedNav,
  onLock,
  ownerProfile,
}) {
  const [now, setNow] = useState(() => new Date());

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

  // Admin பேஜுக்கு உள்ளே இருக்கும்போது மட்டும் true; வெளியே போனால் உடனே false (Normal)
  const isAdminActive = page === 'admin';

  // Admin உள்ளே இருக்கும்போது பச்சை நிறம், வெளியே வந்தால் நார்மல்
  const adminBtnStyle = isAdminActive
    ? {
        backgroundColor: '#ecfdf5',
        border: '1.5px solid #10b981',
        boxShadow: '0 0 0 3px rgba(16, 185, 129, 0.14)',
        transition: 'all 0.25s ease',
      }
    : {
        transition: 'all 0.25s ease',
      };

  const adminIconStyle = isAdminActive
    ? {
        backgroundColor: '#10b981',
        color: '#ffffff',
        transition: 'all 0.25s ease',
      }
    : {
        transition: 'all 0.25s ease',
      };

  return (
    <>
      <header className="top-navbar">
        <div className="navbar-container">
          <div className="brand-box">
            <div className="brand-icon">
              <Store size={20} />
            </div>
            <div>
              <h1 className="brand-title">Happy Hour</h1>
              <span className="brand-subtitle">POS BILLING SYSTEM</span>
            </div>
          </div>

          <nav className="desktop-nav">
            <button
              onClick={() => setPage('billing')}
              className={`nav-btn ${page === 'billing' ? 'active' : ''}`}
            >
              <ShoppingBag size={16} />
              Create Bill
            </button>
            <button
              onClick={() => onProtectedNav('dishes')}
              className={`nav-btn ${page === 'dishes' ? 'active' : ''}`}
            >
              <PlusCircle size={16} />
              Add Dishes
              <Lock size={12} className="lock-icon" />
            </button>
            <button
              onClick={() => onProtectedNav('history')}
              className={`nav-btn ${page === 'history' ? 'active' : ''}`}
            >
              <BarChart3 size={16} />
              History of Sale
              <Lock size={12} className="lock-icon" />
            </button>
            <button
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

            {/* Owner Admin Toggle Button: Left-to-Right Icon Swap & Green Active Mode */}
            <button
              onClick={() => onProtectedNav('admin')}
              className={`owner-avatar-btn ${isAdminActive ? 'active' : ''}`}
              style={adminBtnStyle}
              title={
                isAdminActive
                  ? 'Admin Panel Active'
                  : 'Open Owner Admin Settings'
              }
            >
              {!isAdminActive ? (
                <>
                  {/* 1. வெளியே இருக்கும்போது (Normal): [User Icon] [Name] [Lock] */}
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
                  <Lock size={11} className="lock-icon" />
                </>
              ) : (
                <>
                  {/* 2. உள்ளே இருக்கும்போது (Green Active): [Unlock] [Name] [User Icon Right Side] */}
                  <Unlock size={12} style={{ color: '#059669' }} />
                  <span className="hide-mobile">
                    {ownerProfile?.name || 'Admin'}
                  </span>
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
                </>
              )}
            </button>

            <button onClick={onLock} className="btn-lock" title="Lock / Logout">
              <LogOut size={16} />
              <span className="hide-mobile">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <button
          onClick={() => setPage('billing')}
          className={`mobile-nav-btn ${page === 'billing' ? 'active' : ''}`}
        >
          <ShoppingBag size={20} />
          <span>Bill</span>
        </button>
        <button
          onClick={() => onProtectedNav('dishes')}
          className={`mobile-nav-btn ${page === 'dishes' ? 'active' : ''}`}
        >
          <PlusCircle size={20} />
          <span>Menu</span>
        </button>
        <button
          onClick={() => onProtectedNav('history')}
          className={`mobile-nav-btn ${page === 'history' ? 'active' : ''}`}
        >
          <BarChart3 size={20} />
          <span>Sales</span>
        </button>
        <button
          onClick={() => onProtectedNav('profit-loss')}
          className={`mobile-nav-btn ${page === 'profit-loss' ? 'active' : ''}`}
        >
          <TrendingUp size={20} />
          <span>P&amp;L</span>
        </button>
        <button
          onClick={() => onProtectedNav('admin')}
          className={`mobile-nav-btn ${isAdminActive ? 'active' : ''}`}
          style={
            isAdminActive
              ? {
                  backgroundColor: '#ecfdf5',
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