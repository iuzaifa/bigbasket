const mongoose = require('mongoose');
const { PRODUCT_STATUS } = require('../../enums');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    alt: { type: String, trim: true, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true },
);

const variantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
    price: { type: Number, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    stockQuantity: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategoryId: { type: mongoose.Schema.Types.ObjectId },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand' },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: (value) =>
          Number.isFinite(value) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
        message: 'Price must have at most two decimal places',
      },
    },
    compareAtPrice: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    tags: {
      type: [String],
      validate: {
        validator: (values) => values.length <= 20,
        message: 'A product cannot have more than 20 tags',
      },
      set: (values) => values.map((value) => String(value).trim().toLowerCase()),
    },
    images: { type: [imageSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.DRAFT,
    },
    isFeatured: { type: Boolean, default: false },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    salesCount: { type: Number, default: 0, min: 0 },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        delete ret.isDeleted;
        return ret;
      },
    },
  },
);

/**
 * Validate that compare-at price is not lower than the product price.
 * @param {object} _next Mongoose update context, unused for this validator.
 * @returns {void}
 */
productSchema.path('compareAtPrice').validate(function compareAtPriceValidator(value) {
  return value === undefined || value === null || value >= this.price;
}, 'Compare-at price cannot be lower than price');

productSchema.index({ slug: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
productSchema.index(
  { 'variants.sku': 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
productSchema.index({ status: 1, categoryId: 1, price: 1 });
productSchema.index({ brandId: 1 });
productSchema.index({ sellerId: 1, status: 1 });
productSchema.index({ salesCount: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index(
  { name: 'text', tags: 'text', shortDescription: 'text' },
  { name: 'productTextSearch' },
);

module.exports = mongoose.model('Product', productSchema);
