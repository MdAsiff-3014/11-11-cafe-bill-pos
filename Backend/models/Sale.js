const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    billNumber: {
      type: Number,
      required: true,
    },
    isoDate: {
      type: String,
      required: true, // YYYY-MM-DD (for Date & Month Filters)
    },
    date: {
      type: String,
      required: true, // e.g. 21 Dec 2026
    },
    time: {
      type: String,
      required: true, // e.g. 11:02 pm
    },
    customer: {
      type: String,
      default: 'Walk-in Customer',
    },
    customerPhone: {
      type: String,
      default: '',
    },
    specialInstructions: {
      type: String,
      default: '',
    },
    orderType: {
      type: String,
      enum: ['Dining', 'Takeaway', 'Take Home'],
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