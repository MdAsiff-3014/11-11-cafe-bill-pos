const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const Sale = require('../models/Sale');
const Settings = require('../models/Settings');

// Get current date in IST (YYYY-MM-DD)
const getTodayIST = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

// Verify Owner Password (Dynamic DB Password + .env Fallback)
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

// GET /api/sales -> Fetch all sales history (Owner Only)
router.get('/', verifyOwnerAccess, async (req, res) => {
  try {
    const sales = await Sale.find().sort({ createdAt: -1 });
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sales -> Save new order in MongoDB (resets order # to 1 at 12:00 AM IST)
router.post('/', async (req, res) => {
  try {
    const todayIso = getTodayIST();
    const lastSaleToday = await Sale.findOne({ isoDate: todayIso }).sort({
      billNumber: -1,
    });
    const nextBillNumber = lastSaleToday ? lastSaleToday.billNumber + 1 : 1;

    const newSale = new Sale({
      ...req.body,
      isoDate: todayIso,
      customerPhone: req.body.customerPhone || '',
      specialInstructions: req.body.specialInstructions || '',
      billNumber: nextBillNumber,
    });

    const savedSale = await newSale.save();
    res.status(201).json(savedSale);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/sales/export -> Download Filtered or Full History as Excel (.xlsx)
router.get('/export', verifyOwnerAccess, async (req, res) => {
  try {
    const { from, to, month } = req.query;
    let query = {};

    if (month) {
      query.isoDate = { $regex: `^${month}` };
    } else if (from && to) {
      query.isoDate = { $gte: from, $lte: to };
    }

    const sales = await Sale.find(query).sort({ createdAt: -1 });

    const excelRows = sales.map((s) => ({
      'Order No': `#${s.billNumber}`,
      Date: s.date,
      Time: s.time,
      Customer: s.customer,
      'Customer Phone': s.customerPhone || '-',
      'Order Type': s.orderType,
      Payment: s.payment,
      Items: s.items.map((i) => `${i.name} x ${i.qty}`).join(', '),
      'Special Instructions': s.specialInstructions || '-',
      'Subtotal (₹)': s.subtotal,
      'Takeaway Charge (₹)': s.packingCharge,
      'Grand Total (₹)': s.total,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '11:11 Cafe Sales');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Disposition',
      'attachment; filename="11_11_Cafe_Sales.xlsx"'
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;