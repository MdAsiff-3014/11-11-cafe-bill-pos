const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const Settings = require('../models/Settings');

// Owner பாஸ்வேர்ட் சரிபார்ப்பு
const verifyOwnerAccess = async (req, res, next) => {
  try {
    const pass = req.headers['x-access-password'] || req.query.ownerPassword;
    if (!pass) return next();

    const settings = await Settings.findOne({ key: 'main_shop_settings' });
    const currentOwnerPass =
      settings?.ownerPassword || process.env.OWNER_HISTORY_PASS || 'HH@owner99';

    if (pass !== currentOwnerPass) {
      return res
        .status(403)
        .json({ error: 'Unauthorized: Invalid Owner Password' });
    }
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/expenses -> எல்லா செலவுகளையும் எடுக்க
router.get('/', verifyOwnerAccess, async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ isoDate: -1, createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/expenses -> புது செலவு சேர்க்க
router.post('/', verifyOwnerAccess, async (req, res) => {
  try {
    const { item, qty, amount, isoDate, time } = req.body;
    if (!item || amount === undefined || !isoDate) {
      return res
        .status(400)
        .json({ error: 'Item name, amount, and date are required.' });
    }

    const newExpense = new Expense({
      item: item.trim(),
      qty: qty ? String(qty).trim() : '1',
      amount: Number(amount),
      isoDate,
      time: time || '',
    });

    const saved = await newExpense.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/expenses/:id -> செலவை நீக்க
router.delete('/:id', verifyOwnerAccess, async (req, res) => {
  try {
    const { id } = req.params;
    if (id.startsWith('local-')) {
      return res.json({ success: true });
    }
    await Expense.findByIdAndDelete(id);
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;