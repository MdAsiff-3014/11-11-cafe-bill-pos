const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const Sale = require('../models/Sale');

// GET /api/sales -> எல்லா சேல்ஸ் ஹிஸ்டரியையும் எடுக்க
router.get('/', async (req, res) => {
  try {
    const sales = await Sale.find().sort({ createdAt: -1 });
    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sales -> புது பில்லை MongoDB-ல சேவ் பண்ண (Auto Bill Number-உடன்)
router.post('/', async (req, res) => {
  try {
    const lastSale = await Sale.findOne().sort({ billNumber: -1 });
    const nextBillNumber = lastSale ? lastSale.billNumber + 1 : 1;

    const newSale = new Sale({
      ...req.body,
      billNumber: nextBillNumber,
    });

    const savedSale = await newSale.save();
    res.status(201).json(savedSale);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/sales/export -> Filtered அல்லது Full History-யை Excel (.xlsx) ஆக டவுன்லோட் பண்ண
router.get('/export', async (req, res) => {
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
      'Order Type': s.orderType,
      Payment: s.payment,
      Items: s.items.map((i) => `${i.name} x ${i.qty}`).join(', '),
      'Subtotal (₹)': s.subtotal,
      'Packing Charge (₹)': s.packingCharge,
      'Grand Total (₹)': s.total,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Happy Home Sales');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="Happy_Home_Sales.xlsx"');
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