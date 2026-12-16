const express = require('express');
const router = express.Router();

// POST /api/auth/verify
router.post('/verify', (req, res) => {
  const { role, password } = req.body;

  if (role === 'staff' && password === process.env.STAFF_PASSWORD) {
    return res.json({ success: true, message: 'Staff login verified' });
  }

  if (role === 'owner' && password === process.env.OWNER_PASSWORD) {
    return res.json({ success: true, message: 'Owner access verified' });
  }

  return res.status(401).json({ success: false, message: 'Incorrect password!' });
});

module.exports = router;