const mongoose = require('mongoose');

const sellerApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: { type: String, required: true },
    businessType: {
      type: String,
      enum: ['individual', 'company', 'partnership'],
      required: true,
    },
    businessEmail: { type: String, required: true },
    businessPhone: { type: String, required: true },
    businessAddress: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' },
    },
    gstNumber: String,
    panNumber: String,
    bankDetails: {
      accountHolder: String,
      accountNumber: String,
      ifscCode: String,
      bankName: String,
    },
    productCategories: [String],
    monthlyRevenue: String,
    documents: [
      {
        name: String,
        url: String,
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    rejectionReason: String,
    notes: String,
  },
  { timestamps: true }
);

sellerApplicationSchema.index({ status: 1 });
sellerApplicationSchema.index({ user: 1 });

module.exports = mongoose.model('SellerApplication', sellerApplicationSchema);
