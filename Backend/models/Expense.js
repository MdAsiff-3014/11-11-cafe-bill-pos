const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    item: {
      type: String,
      required: true,
      trim: true,
    },
    qty: {
      type: String,
      default: '1',
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    isoDate: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    time: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);