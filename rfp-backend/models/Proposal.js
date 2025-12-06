const mongoose = require('mongoose');

const ProposalSchema = new mongoose.Schema({
  rfp: { type: mongoose.Schema.Types.ObjectId, ref: 'Rfp', required: true },
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  price: { type: Number },
  currency: { type: String },
  delivery_time: { type: String },
  payment_terms: { type: String },
  warranty: { type: String },
  raw_text: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Proposal', ProposalSchema);
