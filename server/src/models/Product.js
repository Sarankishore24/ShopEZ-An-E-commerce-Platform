const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g., "Color", "Size", "Storage"
  options: [
    {
      value: { type: String, required: true }, // e.g., "Red", "XL", "128GB"
      additionalPrice: { type: Number, default: 0 },
      stock: { type: Number, default: 0 },
      sku: String,
    },
  ],
});

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
    },
    shortDescription: String,
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    discountPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    brand: {
      type: String,
      trim: true,
    },
    images: [
      {
        url: String,
        publicId: String,
        alt: String,
      },
    ],
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    sku: {
      type: String,
      unique: true,
      sparse: true,
    },
    variants: [variantSchema],
    specifications: [
      {
        key: String,
        value: String,
      },
    ],
    tags: [String],
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ratings: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    isFeatured: { type: Boolean, default: false },
    isFlashDeal: { type: Boolean, default: false },
    flashDealEnds: Date,
    status: {
      type: String,
      enum: ['draft', 'pending', 'active', 'inactive', 'rejected'],
      default: 'pending',
    },
    rejectionReason: String,
    salesCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    weight: Number, // in grams
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
    },
    shippingCost: { type: Number, default: 0 },
    isFreeShipping: { type: Boolean, default: false },
    returnPolicy: { type: String, default: '7 days return policy' },
    warranty: String,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: discountPercent
productSchema.virtual('discountPercent').get(function () {
  if (this.discountPrice && this.price > 0) {
    return Math.round(((this.price - this.discountPrice) / this.price) * 100);
  }
  return 0;
});

// Virtual: effectivePrice
productSchema.virtual('effectivePrice').get(function () {
  return this.discountPrice || this.price;
});

// Virtual: inStock
productSchema.virtual('inStock').get(function () {
  return this.stock > 0;
});

// Pre-save: generate slug
productSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = this.title
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .substring(0, 100) + '-' + Date.now();
  }
  next();
});

// Indexes for search and sort performance
productSchema.index({ title: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ seller: 1 });
productSchema.index({ 'ratings.average': -1 });
productSchema.index({ price: 1 });
productSchema.index({ discountPrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ salesCount: -1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isFlashDeal: 1 });
productSchema.index({ slug: 1 });

module.exports = mongoose.model('Product', productSchema);
