import React, { useState } from 'react';
import { ShieldCheck, UtensilsCrossed, Eye, EyeOff } from 'lucide-react';

export default function OwnerModal({ target, onSuccess, onClose }) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (!target) return null;

  // தனித்தனி Role Passwords
  const WORKER_MENU_PASS = 'HH@menu26'; // Add Dish (Worker Access)
  const OWNER_HISTORY_PASS = 'HH@owner99'; // Sales History (Owner Only Access)

  const isHistory = target === 'history';

  const handleVerify = (e) => {
    e.preventDefault();

    if (isHistory) {
      // Sales History-ஐ Owner பாஸ்வேர்ட் மூலம் மட்டுமே திறக்க முடியும்
      if (password === OWNER_HISTORY_PASS) {
        setPassword('');
        setShowPassword(false);
        setError('');
        onSuccess(target);
      } else {
        setError('Incorrect Owner Password! Only shop owner can view Sales History.');
      }
    } else {
      // Add Dish பக்கத்தை Worker பாஸ்வேர்ட் (அல்லது Owner பாஸ்வேர்ட்) மூலம் திறக்கலாம்
      if (password === WORKER_MENU_PASS || password === OWNER_HISTORY_PASS) {
        setPassword('');
        setShowPassword(false);
        setError('');
        onSuccess(target);
      } else {
        setError('Incorrect Menu Access Password! Please ask kitchen/shop manager.');
      }
    }
  };

  const handleClose = () => {
    setPassword('');
    setShowPassword(false);
    setError('');
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-box sm-modal">
        <div className="shield-icon-box">
          {isHistory ? <ShieldCheck size={24} /> : <UtensilsCrossed size={24} />}
        </div>

        <h3>{isHistory ? 'Owner Access Required' : 'Menu Manager Access'}</h3>
        <p className="muted-text" style={{ marginBottom: '12px' }}>
          {isHistory
            ? 'Enter Owner password to view Sales History & Revenue.'
            : 'Enter Worker/Menu password to add or edit dishes.'}
        </p>

        <form onSubmit={handleVerify} className="form-stack">
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isHistory ? 'Enter Owner password' : 'Enter Menu password'}
              className="input-field"
              style={{ paddingRight: '42px' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="modal-actions">
            <button type="submit" className="btn-primary flex-1">
              Unlock
            </button>
            <button type="button" onClick={handleClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}