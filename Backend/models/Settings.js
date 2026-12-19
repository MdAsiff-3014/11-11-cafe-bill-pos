const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'main_shop_settings',
      unique: true,
    },
    ownerName: {
      type: String,
      default: 'Shop Owner',
    },
    ownerEmail: {
      type: String,
      default: '',
    },
    ownerPhone: {
      type: String,
      default: '',
    },
    ownerPhoto: {
      type: String,
      default: '',
    },
    staffId: {
      type: String,
      default: 'happycounter',
    },
    staffPassword: {
      type: String,
      default: 'HH@counter26',
    },
    menuPassword: {
      type: String,
      default: 'HH@menu26',
    },
    ownerPassword: {
      type: String,
      default: 'HH@owner99',
    },
    resetOtp: {
      type: String,
      default: '',
    },
    resetOtpExpires: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);