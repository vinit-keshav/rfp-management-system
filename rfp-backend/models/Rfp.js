const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
  name: String,
  quantity: Number,
  specs: String
}, { _id: false });

const RfpSchema = new mongoose.Schema({
  number: { type: Number, unique: true },
  title: { type: String },
  description: { type: String },
  items: [ItemSchema],
  budget: { type: Number },
  currency: { type: String },
  delivery_time: { type: String },
  payment_terms: { type: String },
  warranty: { type: String },
  invitedVendors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }]
}, { timestamps: true });

module.exports = mongoose.model('Rfp', RfpSchema);
