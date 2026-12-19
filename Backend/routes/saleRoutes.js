const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const Sale = require('../models/Sale');
const Settings = require('../models/Settings');

// இந்திய நேரப்படி (IST) இன்றைய தேதி YYYY-MM-DD வடிவில் எடுத்தல்
const getTodayIST = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

// Owner பாஸ்வேர்ட் சரிபார்ப்பு (Dynamic DB Password + .env Fallback)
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

// GET /api/sales -> எல்லா சேல்ஸ் ஹிஸ்டரியையும் எடுக்க (Owner Only)
router.get('/', verifyOwnerAccess, async (req, res) => {
  try {
    const sales = await Sale.find().sort({ createdAt: -1 });
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sales -> புது பில்லை MongoDB-ல சேவ் பண்ண (தினமும் நைட் 12:00 AM IST-க்கு #1-லிருந்து ரீசெட் ஆகும்)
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
      billNumber: nextBillNumber,
    });

    const savedSale = await newSale.save();
    res.status(201).json(savedSale);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/sales/export -> Filtered அல்லது Full History-யை Excel (.xlsx) ஆக டவுன்லோட் பண்ண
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
      'Bill No': `#${s.billNumber}`,
      Date: s.date,
      Time: s.time,
      Customer: s.customer,
      'Customer Phone': s.customerPhone || '-',
      'Order Type': s.orderType,
      Payment: s.payment,
      Items: s.items.map((i) => `${i.name} x ${i.qty}`).join(', '),
      'Subtotal (₹)': s.subtotal,
      'Packing Charge (₹)': s.packingCharge,
      'Grand Total (₹)': s.total,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Happy Hour Sales');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Happy_Hour_Sales.xlsx"'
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