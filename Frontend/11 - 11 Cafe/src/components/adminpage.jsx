import React, { useState, useEffect } from 'react';
import {
  User,
  Camera,
  Mail,
  Phone,
  KeyRound,
  ShieldCheck,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  Store,
  UtensilsCrossed,
} from 'lucide-react';

export default function AdminPage({
  apiBase,
  accessPassword,
  ownerProfile,
  onProfileUpdated,
}) {
  const RAW_API = (
    apiBase ||
    import.meta.env.VITE_API_URL ||
    'https://happy-hour-backend-tzhy.onrender.com/api'
  ).replace(/\/+$/, '');
  const API_BASE = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

  // Owner Profile States
  const [ownerName, setOwnerName] = useState(
    ownerProfile?.name || 'Cafe Owner'
  );
  const [ownerEmail, setOwnerEmail] = useState(ownerProfile?.email || '');
  const [ownerPhone, setOwnerPhone] = useState(ownerProfile?.phone || '');
  const [ownerPhoto, setOwnerPhoto] = useState(ownerProfile?.photo || '');

  // 3 Pages Credentials States
  const [staffId, setStaffId] = useState('happycounter');
  const [staffPassword, setStaffPassword] = useState('');
  const [menuPassword, setMenuPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');

  // Show/Hide Password toggles
  const [showStaffPass, setShowStaffPass] = useState(false);
  const [showMenuPass, setShowMenuPass] = useState(false);
  const [showOwnerPass, setShowOwnerPass] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');
  const [error, setError] = useState('');

  // Fetch current Admin Settings from backend
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const headers = accessPassword
          ? { 'x-access-password': accessPassword }
          : {};
        const res = await fetch(`${API_BASE}/auth/settings`, { headers });
        if (res.ok) {
          const data = await res.json();
          setOwnerName(data.ownerName || 'Cafe Owner');
          setOwnerEmail(data.ownerEmail || '');
          setOwnerPhone(data.ownerPhone || '');
          setOwnerPhoto(data.ownerPhoto || '');
          setStaffId(data.staffId || 'happycounter');
          setStaffPassword(data.staffPassword || 'HH@counter26');
          setMenuPassword(data.menuPassword || 'HH@menu26');
          setOwnerPassword(data.ownerPassword || 'HH@owner99');
        }
      } catch (err) {
        console.error('Settings fetch fallback:', err);
        const cached =
          localStorage.getItem('cafe1111OwnerProfile') ||
          localStorage.getItem('happyHourOwnerProfile');
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            setOwnerName(parsed.name || 'Cafe Owner');
            setOwnerEmail(parsed.email || '');
            setOwnerPhone(parsed.phone || '');
            setOwnerPhoto(parsed.photo || '');
          } catch {
            // ignore
          }
        }
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [API_BASE, accessPassword]);

  // Owner Photo Upload (Base64 image compression)
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 240;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
        setOwnerPhoto(compressedBase64);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Save All Settings (Profile + 3 Page Credentials)
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError('');
    setSavedBanner('');

    if (!ownerEmail.trim() && !ownerPhone.trim()) {
      setError(
        'Please enter at least an Owner Email ID or Phone Number for OTP verification.'
      );
      return;
    }

    if (
      !staffId.trim() ||
      !staffPassword.trim() ||
      !menuPassword.trim() ||
      !ownerPassword.trim()
    ) {
      setError('Username and passwords for all 3 sections cannot be empty.');
      return;
    }

    const updatedProfile = {
      name: ownerName.trim() || 'Cafe Owner',
      email: ownerEmail.trim(),
      phone: ownerPhone.trim(),
      photo: ownerPhoto,
    };

    setSaving(true);
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(accessPassword ? { 'x-access-password': accessPassword } : {}),
      };

      const res = await fetch(`${API_BASE}/auth/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          ownerName: updatedProfile.name,
          ownerEmail: updatedProfile.email,
          ownerPhone: updatedProfile.phone,
          ownerPhoto: updatedProfile.photo,
          staffId: staffId.trim().toLowerCase(),
          staffPassword: staffPassword.trim(),
          menuPassword: menuPassword.trim(),
          ownerPassword: ownerPassword.trim(),
        }),
      });

      localStorage.setItem(
        'cafe1111OwnerProfile',
        JSON.stringify(updatedProfile)
      );
      if (onProfileUpdated) {
        onProfileUpdated(updatedProfile, ownerPassword.trim());
      }

      if (res.ok) {
        setSavedBanner(
          'Admin Profile & All 3 Page Passwords Saved Successfully!'
        );
      } else {
        setSavedBanner(
          'Saved locally! (Connect backend route to sync across devices)'
        );
      }
    } catch {
      localStorage.setItem(
        'cafe1111OwnerProfile',
        JSON.stringify(updatedProfile)
      );
      if (onProfileUpdated) {
        onProfileUpdated(updatedProfile, ownerPassword.trim());
      }
      setSavedBanner('Saved locally! (Backend offline)');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="main-container narrow-container">
        <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
          Loading Admin Settings...
        </div>
      </main>
    );
  }

  return (
    <main className="main-container narrow-container">
      {/* HEADER CARD */}
      <section className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="kpi-icon-wrap indigo-bg">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2 className="card-heading">11:11 Cafe · Admin Control Panel</h2>
            <p className="card-subtext">
              Manage Owner Profile, OTP Contact (Email/Phone) &amp; Passwords for
              all 3 pages.
            </p>
          </div>
        </div>
      </section>

      {savedBanner && (
        <div className="otp-info-banner">
          <CheckCircle2 size={18} />
          <span>{savedBanner}</span>
        </div>
      )}

      {error && (
        <div
          className="card"
          style={{
            background: '#fff1f2',
            borderColor: '#fecdd3',
            color: '#e11d48',
            fontWeight: '700',
            fontSize: '14px',
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="admin-grid">
        {/* LEFT COLUMN: OWNER PROFILE & OTP CONTACTS */}
        <div className="card form-stack">
          <h3 className="card-heading">1. Owner Profile &amp; OTP Contact</h3>
          <p className="muted-text">
            Forgot Password OTP will be sent to this Email ID / Phone Number.
          </p>

          {/* Photo Preview & Upload */}
          <div style={{ textAlign: 'center', margin: '8px 0' }}>
            <div className="admin-avatar-preview">
              {ownerPhoto ? (
                <img src={ownerPhoto} alt="Owner" />
              ) : (
                <User size={42} />
              )}
            </div>

            <label className="upload-pill-btn">
              <Camera size={16} />
              <span>
                {ownerPhoto ? 'Change Owner Photo' : 'Upload Owner Photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <div className="form-group">
            <label>OWNER NAME</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Enter Owner Name"
              className="input-field"
              required
            />
          </div>

          <div className="form-group">
            <label>
              <Mail size={13} style={{ display: 'inline', marginRight: '4px' }} />
              OWNER EMAIL ID (FOR OTP RESET)
            </label>
            <input
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@gmail.com"
              className="input-field"
            />
          </div>

          <div className="form-group">
            <label>
              <Phone
                size={13}
                style={{ display: 'inline', marginRight: '4px' }}
              />
              OWNER PHONE NUMBER (FOR OTP RESET)
            </label>
            <input
              type="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className="input-field"
            />
          </div>
        </div>

        {/* RIGHT COLUMN: 3 PAGES USERNAME & PASSWORDS */}
        <div className="card form-stack">
          <h3 className="card-heading">2. Page Passwords &amp; Access Control</h3>
          <p className="muted-text">
            Set or change login credentials for each section anytime.
          </p>

          {/* PAGE 1: COUNTER STAFF LOGIN */}
          <div className="order-type-box form-stack">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Store size={16} className="indigo-icon" />
              <span className="bold-text" style={{ fontSize: '14px' }}>
                Page 1: Billing Desk (Counter Staff Login)
              </span>
            </div>

            <div className="form-group">
              <label>STAFF COUNTER LOGIN ID (USERNAME)</label>
              <input
                type="text"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                placeholder="e.g. happycounter"
                className="input-field"
                required
              />
            </div>

            <div className="form-group">
              <label>STAFF LOGIN PASSWORD</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showStaffPass ? 'text' : 'password'}
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Enter Staff Password"
                  className="input-field"
                  style={{ paddingRight: '42px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowStaffPass(!showStaffPass)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {showStaffPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          {/* PAGE 2: ADD MENU ITEMS */}
          <div className="order-type-box form-stack">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UtensilsCrossed size={16} style={{ color: '#d97706' }} />
              <span className="bold-text" style={{ fontSize: '14px' }}>
                Page 2: Add Menu / Menu Manager Password
              </span>
            </div>

            <div className="form-group">
              <label>MENU ACCESS PASSWORD</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showMenuPass ? 'text' : 'password'}
                  value={menuPassword}
                  onChange={(e) => setMenuPassword(e.target.value)}
                  placeholder="Enter Menu Password"
                  className="input-field"
                  style={{ paddingRight: '42px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowMenuPass(!showMenuPass)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {showMenuPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          {/* PAGE 3: OWNER MASTER PASSWORD */}
          <div className="order-type-box form-stack">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <KeyRound size={16} className="emerald-icon" />
              <span className="bold-text" style={{ fontSize: '14px' }}>
                Page 3: Owner Master Password (Sales, P&amp;L &amp; Admin)
              </span>
            </div>

            <div className="form-group">
              <label>OWNER MASTER PASSWORD</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showOwnerPass ? 'text' : 'password'}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Enter Owner Password"
                  className="input-field"
                  style={{ paddingRight: '42px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowOwnerPass(!showOwnerPass)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {showOwnerPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary full-width"
          >
            <Save size={18} />
            {saving ? 'Saving Settings...' : 'Save Admin Profile & Passwords'}
          </button>
        </div>
      </form>
    </main>
  );
}