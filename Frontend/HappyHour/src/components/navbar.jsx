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
  isOwnerUnlocked = false,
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

  // Admin உள்ளே இருக்கும்போது காட்டும் பச்சை நிற ஸ்டைல்
  const adminGreenBtnStyle = isOwnerUnlocked
    ? {
        backgroundColor: '#ecfdf5',
        border: '1.5px solid #10b981',
        boxShadow: '0 0 0 3px rgba(16, 185, 129, 0.12)',
      }
    : {};

  const adminGreenIconStyle = isOwnerUnlocked
    ? {
        backgroundColor: '#10b981',
        color: '#ffffff',
      }
    : {};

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

            {/* Owner Admin Profile Avatar Button */}
            <button
              onClick={() => onProtectedNav('admin')}
              className={`owner-avatar-btn ${page === 'admin' ? 'active' : ''}`}
              style={adminGreenBtnStyle}
              title={
                isOwnerUnlocked
                  ? 'Owner Mode Active (Unlocked)'
                  : 'Owner Admin Settings'
              }
            >
              <div className="owner-avatar-circle" style={adminGreenIconStyle}>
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
              {isOwnerUnlocked ? (
                <Unlock size={12} style={{ color: '#059669' }} />
              ) : (
                <Lock size={11} className="lock-icon" />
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
          className={`mobile-nav-btn ${page === 'admin' ? 'active' : ''}`}
          style={
            isOwnerUnlocked
              ? {
                  backgroundColor: '#ecfdf5',
                  borderRadius: '10px',
                }
              : {}
          }
        >
          <User
            size={20}
            style={isOwnerUnlocked ? { color: '#10b981' } : {}}
          />
          <span>Admin</span>
        </button>
      </nav>
    </>
  );
}