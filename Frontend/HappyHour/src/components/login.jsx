import React, { useState } from 'react';
import { Store } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [staffId, setStaffId] = useState('staff');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password === 'adminshop@123') {
      setError('');
      onLoginSuccess();
    } else {
      setError('Incorrect staff password! Please try again.');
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
            <label>LOGIN ID</label>
            <input
              type="text"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              placeholder="Enter Staff ID"
              className="input-field"
            />
          </div>

          <div className="form-group">
            <label>PASSWORD</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input-field"
            />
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