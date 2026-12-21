const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const Settings = require('../models/Settings');

// Fetch settings from database (or create with default values if missing)
async function getOrCreateSettings() {
  let settings = await Settings.findOne({ key: 'main_shop_settings' });
  if (!settings) {
    settings = await Settings.create({
      key: 'main_shop_settings',
      ownerName: 'Cafe Owner',
      ownerEmail: process.env.OWNER_EMAIL || '',
      ownerPhone: process.env.OWNER_PHONE || '',
      ownerPhoto: '',
      staffId: (process.env.STAFF_ID || 'happycounter').toLowerCase(),
      staffPassword: process.env.STAFF_PASSWORD || 'HH@counter26',
      menuPassword: process.env.WORKER_MENU_PASS || 'HH@menu26',
      ownerPassword: process.env.OWNER_HISTORY_PASS || 'HH@owner99',
    });
  }
  return settings;
}

// Common Role Verification Helper
async function verifyRoleCredentials(role, staffId, password) {
  const settings = await getOrCreateSettings();

  if (role === 'staff') {
    const cleanId = (staffId || 'happycounter').trim().toLowerCase();
    if (cleanId === settings.staffId && password === settings.staffPassword) {
      return { ok: true, role: 'staff', message: 'Staff login verified' };
    }
    return { ok: false, message: 'Incorrect Counter ID or Password!' };
  }

  if (role === 'worker' || role === 'menu' || role === 'dishes') {
    if (
      password === settings.menuPassword ||
      password === settings.ownerPassword
    ) {
      return { ok: true, role: 'menu', message: 'Menu Manager access verified' };
    }
    return { ok: false, message: 'Incorrect Menu Manager Password!' };
  }

  if (
    role === 'owner' ||
    role === 'history' ||
    role === 'profit-loss' ||
    role === 'admin'
  ) {
    if (password === settings.ownerPassword) {
      return { ok: true, role: 'owner', message: 'Owner access verified' };
    }
    return { ok: false, message: 'Incorrect Owner Password!' };
  }

  return { ok: false, message: 'Invalid role or password!' };
}

// POST /api/auth/login (Used by Login.jsx)
router.post('/login', async (req, res) => {
  try {
    const { role = 'staff', staffId, password } = req.body;
    const result = await verifyRoleCredentials(role, staffId, password);
    if (result.ok) {
      return res.json({ success: true, ...result });
    }
    return res.status(401).json({ success: false, message: result.message });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/verify-role & /api/auth/verify (Used by OwnerModal.jsx)
router.post(['/verify-role', '/verify'], async (req, res) => {
  try {
    const { role, staffId, password } = req.body;
    const result = await verifyRoleCredentials(role, staffId, password);
    if (result.ok) {
      return res.json({ success: true, ...result });
    }
    return res.status(401).json({ success: false, message: result.message });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/owner-profile -> For Navbar Avatar (without passwords)
router.get('/owner-profile', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({
      ownerName: settings.ownerName,
      ownerPhoto: settings.ownerPhoto,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/settings -> Full settings for Admin Page
router.get('/settings', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const providedPass = req.headers['x-access-password'];
    if (providedPass && providedPass !== settings.ownerPassword) {
      return res.status(401).json({ message: 'Unauthorized Owner Password' });
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/settings -> Update Profile & 3 Passwords from Admin Page
router.put('/settings', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      ownerName,
      ownerEmail,
      ownerPhone,
      ownerPhoto,
      staffId,
      staffPassword,
      menuPassword,
      ownerPassword,
    } = req.body;

    if (ownerName !== undefined) settings.ownerName = ownerName;
    if (ownerEmail !== undefined)
      settings.ownerEmail = ownerEmail.trim().toLowerCase();
    if (ownerPhone !== undefined) settings.ownerPhone = ownerPhone.trim();
    if (ownerPhoto !== undefined) settings.ownerPhoto = ownerPhoto;
    if (staffId) settings.staffId = staffId.trim().toLowerCase();
    if (staffPassword) settings.staffPassword = staffPassword.trim();
    if (menuPassword) settings.menuPassword = menuPassword.trim();
    if (ownerPassword) settings.ownerPassword = ownerPassword.trim();

    await settings.save();
    res.json({
      success: true,
      message: 'Settings saved successfully!',
      settings,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/forgot-password -> Send 6-Digit OTP to Owner Email or Phone
router.post('/forgot-password', async (req, res) => {
  try {
    const { identifier } = req.body;
    const cleanInput = (identifier || '').trim().toLowerCase();
    const settings = await getOrCreateSettings();

    const savedEmail = (settings.ownerEmail || '').trim().toLowerCase();
    const savedPhone = (settings.ownerPhone || '').trim();

    if (!savedEmail && !savedPhone) {
      return res.status(400).json({
        success: false,
        message:
          'Owner Email/Phone not set yet! Please set them in the Admin Page first.',
      });
    }

    const isEmailMatch = savedEmail && cleanInput === savedEmail;
    const isPhoneMatch =
      savedPhone &&
      cleanInput.replace(/\D/g, '') === savedPhone.replace(/\D/g, '');

    if (!isEmailMatch && !isPhoneMatch) {
      return res.status(404).json({
        success: false,
        message:
          'Email ID or Phone Number does not match registered Owner records!',
      });
    }

    // Generate 6-digit OTP (valid for 10 minutes)
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    settings.resetOtp = otp;
    settings.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await settings.save();

    // Send Email (when SMTP / Gmail is configured in .env)
    if (savedEmail && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      await transporter.sendMail({
        from: `"11:11 Cafe POS" <${process.env.EMAIL_USER}>`,
        to: savedEmail,
        subject: '11:11 Cafe POS - Owner Password Reset OTP',
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #0f172a;">11:11 Cafe POS - Password Reset</h2>
            <p>Hello <b>${settings.ownerName}</b>,</p>
            <p>Your 6-digit verification OTP to reset POS passwords is:</p>
            <h1 style="letter-spacing: 6px; color: #1e3a8a;">${otp}</h1>
            <p>This OTP is valid for 10 minutes.</p>
          </div>
        `,
      });

      return res.json({
        success: true,
        message: `6-digit OTP sent to registered Email (${savedEmail})!`,
      });
    }

    // Fallback when Email SMTP is not configured
    console.log(`🔐 11:11 Cafe Owner OTP (${cleanInput}): ${otp}`);
    return res.json({
      success: true,
      message: `Verified! Your OTP is: ${otp} (Configure EMAIL_USER in .env for email delivery)`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/reset-passwords -> Verify OTP & Update Passwords On-the-Spot
router.post('/reset-passwords', async (req, res) => {
  try {
    const {
      otp,
      staffPassword,
      menuPassword,
      ownerPassword,
      ownerEmail,
      ownerPhone,
    } = req.body;

    const settings = await getOrCreateSettings();

    if (
      !settings.resetOtp ||
      settings.resetOtp !== String(otp || '').trim() ||
      !settings.resetOtpExpires ||
      new Date() > new Date(settings.resetOtpExpires)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP! Please request a new OTP.',
      });
    }

    if (staffPassword) settings.staffPassword = staffPassword.trim();
    if (menuPassword) settings.menuPassword = menuPassword.trim();
    if (ownerPassword) settings.ownerPassword = ownerPassword.trim();
    if (ownerEmail) settings.ownerEmail = ownerEmail.trim().toLowerCase();
    if (ownerPhone) settings.ownerPhone = ownerPhone.trim();

    // Clear OTP after use
    settings.resetOtp = '';
    settings.resetOtpExpires = null;
    await settings.save();

    res.json({
      success: true,
      message: 'All selected passwords & contact details updated successfully!',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/reset-default -> Clear old Admin Data and set default passwords
router.get('/reset-default', async (req, res) => {
  try {
    await Settings.deleteMany({});
    const fresh = await getOrCreateSettings();
    res.send(`
      <h2>✅ 11:11 Cafe Admin Settings Reset to Default!</h2>
      <p><b>1. Login Page (Create Bill):</b> ID: <code>${fresh.staffId}</code> | Pass: <code>${fresh.staffPassword}</code></p>
      <p><b>2. Add Menu Page:</b> Pass: <code>${fresh.menuPassword}</code></p>
      <p><b>3. Sales History, Profit & Loss & Admin Page:</b> Pass: <code>${fresh.ownerPassword}</code></p>
    `);
  } catch (err) {
    res.status(500).send('Reset Error: ' + err.message);
  }
});

module.exports = router;