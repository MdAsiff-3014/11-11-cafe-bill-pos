const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    billNumber: {
      type: Number,
      required: true,
    },
    isoDate: {
      type: String,
      required: true, // YYYY-MM-DD (Date & Month Filter-க்காக)
    },
    date: {
      type: String,
      required: true, // 16 Dec 2026
    },
    time: {
      type: String,
      required: true, // 21:22
    },
    customer: {
      type: String,
      default: 'Walk-in Customer',
    },
    customerPhone: {
      type: String,
      default: '',
    },
    orderType: {
      type: String,
      enum: ['Dining', 'Take Home'],
      required: true,
    },
    packingCharge: {
      type: Number,
      default: 0,
    },
    payment: {
      type: String,
      enum: ['Cash', 'UPI', 'Card'],
      required: true,
    },
    items: [
      {
        name: String,
        qty: Number,
        rate: Number,
        image: {
          type: String,
          default: '',
        },
      },
    ],
    subtotal: {
      type: Number,
      required: true,
    },
    total: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sale', saleSchema);