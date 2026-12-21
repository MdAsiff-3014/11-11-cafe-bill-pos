import React, { useState } from 'react';
import { Coffee, Eye, EyeOff, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';

const CAFE_LOGO_URL = '/1111-logo.png';

export default function Login({ onLoginSuccess, apiBase }) {
  const RAW_API = (
    apiBase || 'https://happy-hour-backend-tzhy.onrender.com/api'
  ).replace(/\/+$/, '');
  const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Forgot Password / Owner OTP Reset States
  const [forgotMode, setForgotMode] = useState(false);
  const [otpStep, setOtpStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [newMenuPass, setNewMenuPass] = useState('');
  const [newOwnerPass, setNewOwnerPass] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanId = staffId.trim().toLowerCase();

    if (!cleanId) {
      setError('Please enter Counter Login ID.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'staff',
          staffId: cleanId,
          password,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        onLoginSuccess();
      } else {
        setError(data.message || 'Incorrect Counter ID or Password.');
      }
    } catch (err) {
      setError(
        'Server connection error. Please check your internet or backend server.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Send OTP to Owner Email / Phone
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');

    if (!identifier.trim()) {
      setError('Please enter Owner Email ID or Phone Number.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStatusMsg(data.message || 'OTP sent to registered Owner contact.');
        setOtpStep(2);
      } else {
        setError(
          data.message || 'Email ID or Phone Number does not match Owner records.'
        );
      }
    } catch (err) {
      setError('Server connection failed. Please check the backend server.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP & Update Passwords / Contact Details On-the-Spot
  const handleResetPasswords = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');

    if (!otpCode.trim()) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    if (
      !newStaffPass.trim() &&
      !newMenuPass.trim() &&
      !newOwnerPass.trim() &&
      !newOwnerEmail.trim() &&
      !newOwnerPhone.trim()
    ) {
      setError('Enter at least one new password or contact detail to update.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/reset-passwords`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp: otpCode.trim(),
          staffPassword: newStaffPass.trim() || undefined,
          menuPassword: newMenuPass.trim() || undefined,
          ownerPassword: newOwnerPass.trim() || undefined,
          ownerEmail: newOwnerEmail.trim() || undefined,
          ownerPhone: newOwnerPhone.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert('Success! Passwords and Owner details updated.');
        setForgotMode(false);
        setOtpStep(1);
        setOtpCode('');
        setNewStaffPass('');
        setNewMenuPass('');
        setNewOwnerPass('');
        setNewOwnerEmail('');
        setNewOwnerPhone('');
        setStatusMsg('');
      } else {
        setError(data.message || 'Invalid or expired OTP.');
      }
    } catch (err) {
      setError('Failed to update passwords. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-header">
          <div className="brand-icon-lg">
            {forgotMode ? (
              <KeyRound size={30} />
            ) : !logoError ? (
              <img
                src={CAFE_LOGO_URL}
                alt="11:11 Cafe Logo"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={() => setLogoError(true)}
              />
            ) : (
              <Coffee size={32} />
            )}
          </div>
          <h1 style={{ color: '#0f172a' }}>11:11 Cafe</h1>
          <p style={{ color: '#475569', fontWeight: 600 }}>
            {forgotMode
              ? 'Owner Verification & Password Reset'
              : 'Staff POS Billing Desk Login'}
          </p>
        </div>

        {!forgotMode ? (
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

            <button
              type="submit"
              disabled={loading}
              className="btn-primary full-width"
            >
              {loading ? 'Checking...' : 'Log in to Billing Desk'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setOtpStep(1);
                  setError('');
                  setStatusMsg('');
                }}
                className="forgot-link-btn"
              >
                Forgot / Change Passwords? (Owner OTP)
              </button>
            </div>
          </form>
        ) : otpStep === 1 ? (
          <form onSubmit={handleSendOtp} className="form-stack">
            <div className="form-group">
              <label>REGISTERED OWNER EMAIL ID OR PHONE NUMBER</label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter Owner Email or Phone"
                className="input-field"
                required
              />
              {error && <p className="error-text">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary full-width"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError('');
              }}
              className="btn-secondary full-width"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <ArrowLeft size={15} /> Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPasswords} className="form-stack">
            {statusMsg && (
              <div className="otp-info-banner">
                <CheckCircle2 size={16} />
                <span>{statusMsg}</span>
              </div>
            )}

            <div className="form-group">
              <label>ENTER 6-DIGIT OTP *</label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-digit OTP"
                className="input-field"
                required
              />
            </div>

            <div className="form-group">
              <label>NEW COUNTER LOGIN PASSWORD (Optional)</label>
              <input
                type="text"
                value={newStaffPass}
                onChange={(e) => setNewStaffPass(e.target.value)}
                placeholder="Leave blank to keep current"
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label>NEW ADD MENU PASSWORD (Optional)</label>
              <input
                type="text"
                value={newMenuPass}
                onChange={(e) => setNewMenuPass(e.target.value)}
                placeholder="Leave blank to keep current"
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label>NEW OWNER (SALES &amp; P&amp;L) PASSWORD (Optional)</label>
              <input
                type="text"
                value={newOwnerPass}
                onChange={(e) => setNewOwnerPass(e.target.value)}
                placeholder="Leave blank to keep current"
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label>UPDATE OWNER EMAIL ID (Optional)</label>
              <input
                type="email"
                value={newOwnerEmail}
                onChange={(e) => setNewOwnerEmail(e.target.value)}
                placeholder="New Owner Email (optional)"
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label>UPDATE OWNER PHONE NUMBER (Optional)</label>
              <input
                type="tel"
                value={newOwnerPhone}
                onChange={(e) => setNewOwnerPhone(e.target.value)}
                placeholder="New Owner Phone (optional)"
                className="input-field"
              />
            </div>

            {error && <p className="error-text">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary full-width"
            >
              {loading ? 'Updating...' : 'Verify OTP & Save Changes'}
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpStep(1);
                setError('');
              }}
              className="btn-secondary full-width"
            >
              Resend OTP / Change Contact
            </button>
          </form>
        )}
      </div>
    </div>
  );
}