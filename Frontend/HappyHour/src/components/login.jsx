import React, { useState } from 'react';
import { Store, Eye, EyeOff } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Counter Staff Credentials (Create Bill Access)
  const VALID_STAFF_ID = 'happycounter';
  const VALID_STAFF_PASS = 'HH@counter26';

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = staffId.trim().toLowerCase();

    if (cleanId === VALID_STAFF_ID && password === VALID_STAFF_PASS) {
      setError('');
      onLoginSuccess();
    } else if (cleanId !== VALID_STAFF_ID) {
      setError('Incorrect Login ID! Please enter valid Counter ID.');
    } else {
      setError('Incorrect Password! Please try again.');
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-header">
          <div className="brand-icon-lg">
            <Store size={32} />
          </div>
          <h1>Happy Hour</h1>
          <p>Staff POS Billing Desk Login</p>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label>COUNTER LOGIN ID</label>
            <input
              type="text"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              placeholder="Enter Counter ID"
              className="input-field"
              required
            />
          </div>

          <div className="form-group">
            <label>PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="input-field"
                style={{ paddingRight: '42px' }}
                required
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
          </div>

          <button type="submit" className="btn-primary full-width">
            Log in to Billing Desk
          </button>
        </form>
      </div>
    </div>
  );
}