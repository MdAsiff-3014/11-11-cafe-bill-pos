import React from 'react';
import { Store, ShoppingBag, PlusCircle, BarChart3, Lock, LogOut } from 'lucide-react';

export default function Navbar({ page, setPage, onProtectedNav, onLock }) {
  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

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
          </nav>

          <div className="nav-right">
            <span className="date-badge">{todayStr}</span>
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
      </nav>
    </>
  );
}


