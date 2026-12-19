import React, { useState } from 'react';
import {
  ShieldCheck,
  UtensilsCrossed,
  Eye,
  EyeOff,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

export default function OwnerModal({ target, apiBase, onSuccess, onClose }) {
  const RAW_API = (
    apiBase ||
    import.meta.env.VITE_API_URL ||
    'http://localhost:5000'
  ).replace(/\/+$/, '');
  const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot Password OTP states
  const [forgotMode, setForgotMode] = useState(false);
  const [otpStep, setOtpStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newOwnerPass, setNewOwnerPass] = useState('');
  const [newMenuPass, setNewMenuPass] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  if (!target) return null;

  // Fallback passwords (Backend offline-ஆ இருந்தா மட்டும்)
  const FALLBACK_MENU_PASS = 'HH@menu26';
  const FALLBACK_OWNER_PASS = 'HH@owner99';

  const isMenuTarget = target === 'dishes';

  const getTargetMeta = () => {
    if (target === 'dishes') {
      return {
        title: 'Menu Manager Access',
        desc: 'Enter Worker/Menu password (or Owner password) to add or edit dishes.',
        placeholder: 'Enter Menu password',
      };
    }
    if (target === 'profit-loss') {
      return {
        title: 'Owner Access Required',
        desc: 'Enter Owner password to view Profit & Loss and Expenses.',
        placeholder: 'Enter Owner password',
      };
    }
    if (target === 'admin') {
      return {
        title: 'Admin Settings Access',
        desc: 'Enter Owner password to manage Profile, Passwords & OTP contacts.',
        placeholder: 'Enter Owner password',
      };
    }
    return {
      title: 'Owner Access Required',
      desc: 'Enter Owner password to view Sales History & Revenue.',
      placeholder: 'Enter Owner password',
    };
  };

  const meta = getTargetMeta();

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const roleToVerify = isMenuTarget ? 'menu' : 'owner';

    try {
      const res = await fetch(`${API_BASE}/auth/verify-role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: roleToVerify, password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const verifiedPass = password;
        resetAllStates();
        onSuccess(target, verifiedPass);
      } else {
        setError(
          data.message ||
            (isMenuTarget
              ? 'Incorrect Menu Access Password!'
              : 'Incorrect Owner Password! Only shop owner can access this page.')
        );
      }
    } catch (err) {
      // Offline fallback check
      const validOffline = isMenuTarget
        ? password === FALLBACK_MENU_PASS || password === FALLBACK_OWNER_PASS
        : password === FALLBACK_OWNER_PASS;

      if (validOffline) {
        const verifiedPass = password;
        resetAllStates();
        onSuccess(target, verifiedPass);
      } else {
        setError('Incorrect Password! Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');

    if (!identifier.trim()) {
      setError('Please enter registered Owner Email ID or Phone Number.');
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
        setStatusMsg(data.message || 'OTP sent to registered Owner contact!');
        setOtpStep(2);
      } else {
        setError(data.message || 'Email or Phone does not match Owner records.');
      }
    } catch (err) {
      setError('Server connection failed! Check backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpCode.trim()) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    if (!newOwnerPass.trim() && !newMenuPass.trim()) {
      setError('Enter a new Owner password or Menu password.');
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
          ownerPassword: newOwnerPass.trim() || undefined,
          menuPassword: newMenuPass.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('Password updated successfully! You can now unlock using the new password.');
        setForgotMode(false);
        setOtpStep(1);
        setOtpCode('');
        setNewOwnerPass('');
        setNewMenuPass('');
        setStatusMsg('');
      } else {
        setError(data.message || 'Invalid or expired OTP.');
      }
    } catch (err) {
      setError('Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const resetAllStates = () => {
    setPassword('');
    setShowPassword(false);
    setError('');
    setForgotMode(false);
    setOtpStep(1);
    setIdentifier('');
    setOtpCode('');
    setNewOwnerPass('');
    setNewMenuPass('');
    setStatusMsg('');
  };

  const handleClose = () => {
    resetAllStates();
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-box sm-modal">
        <div className="shield-icon-box">
          {forgotMode ? (
            <KeyRound size={24} />
          ) : isMenuTarget ? (
            <UtensilsCrossed size={24} />
          ) : (
            <ShieldCheck size={24} />
          )}
        </div>

        <h3>{forgotMode ? 'Reset Password via OTP' : meta.title}</h3>
        <p className="muted-text" style={{ marginBottom: '12px' }}>
          {forgotMode
            ? 'Verify with Owner Email ID or Phone Number to reset passwords.'
            : meta.desc}
        </p>

        {!forgotMode ? (
          <form onSubmit={handleVerify} className="form-stack">
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={meta.placeholder}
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

            <div className="modal-actions">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1"
              >
                {loading ? 'Verifying...' : 'Unlock'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>

            <div style={{ textAlign: 'center', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setOtpStep(1);
                  setError('');
                }}
                className="forgot-link-btn"
              >
                Forgot Password? (Owner OTP)
              </button>
            </div>
          </form>
        ) : otpStep === 1 ? (
          <form onSubmit={handleSendOtp} className="form-stack">
            <input
              type="text"
              autoFocus
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter Owner Email ID or Phone"
              className="input-field"
              required
            />
            {error && <p className="error-text">{error}</p>}

            <div className="modal-actions">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1"
              >
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError('');
                }}
                className="btn-secondary"
              >
                <ArrowLeft size={15} />
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="form-stack">
            {statusMsg && (
              <div className="otp-info-banner">
                <CheckCircle2 size={15} />
                <span>{statusMsg}</span>
              </div>
            )}

            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="input-field"
              required
            />
            <input
              type="text"
              value={newOwnerPass}
              onChange={(e) => setNewOwnerPass(e.target.value)}
              placeholder="New Owner Password (optional)"
              className="input-field"
            />
            <input
              type="text"
              value={newMenuPass}
              onChange={(e) => setNewMenuPass(e.target.value)}
              placeholder="New Menu Password (optional)"
              className="input-field"
            />

            {error && <p className="error-text">{error}</p>}

            <div className="modal-actions">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1"
              >
                {loading ? 'Saving...' : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}