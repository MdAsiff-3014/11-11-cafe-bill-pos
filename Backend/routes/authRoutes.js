const express = require('express');
const router = express.Router();

// POST /api/auth/verify -> 3-Tier Role Password Verification
router.post('/verify', (req, res) => {
  const { role, staffId, password } = req.body;

  const VALID_STAFF_ID = (process.env.STAFF_ID || 'happycounter').toLowerCase();
  const STAFF_PASS = process.env.STAFF_PASSWORD || 'HH@counter26';
  const WORKER_PASS = process.env.WORKER_MENU_PASS || 'HH@menu26';
  const OWNER_PASS = process.env.OWNER_HISTORY_PASS || 'HH@owner99';

  // 1. Counter Staff Login (Create Bill Access)
  if (role === 'staff') {
    const cleanId = (staffId || 'happycounter').trim().toLowerCase();
    if (cleanId === VALID_STAFF_ID && password === STAFF_PASS) {
      return res.json({ success: true, role: 'staff', message: 'Staff login verified' });
    }
    return res.status(401).json({ success: false, message: 'Incorrect Counter ID or Password!' });
  }

  // 2. Worker / Menu Manager Access (Add/Edit Dishes Only)
  if (role === 'worker' || role === 'dishes') {
    if (password === WORKER_PASS || password === OWNER_PASS) {
      return res.json({ success: true, role: 'worker', message: 'Menu Manager access verified' });
    }
    return res.status(401).json({ success: false, message: 'Incorrect Menu Manager Password!' });
  }

  // 3. Shop Owner Access (Sales History + Full Access)
  if (role === 'owner' || role === 'history') {
    if (password === OWNER_PASS) {
      return res.json({ success: true, role: 'owner', message: 'Owner access verified' });
    }
    return res.status(401).json({ success: false, message: 'Incorrect Owner Password!' });
  }

  return res.status(401).json({ success: false, message: 'Invalid role or password!' });
});

module.exports = router;