const Joi = require('joi');
const { PRODUCT_STATUS } = require('../../enums');
const objectId = require('../../utils/objectId');

const coreFields = {
  name: Joi.string().trim().min(2).max(200),
  slug: Joi.string().trim().lowercase().min(1).max(240),
  description: Joi.string().trim().allow('').max(5000),
  shortDescription: Joi.string().trim().allow('').max(300),
  categoryId: objectId(),
  subcategoryId: objectId().optional(),
  brandId: objectId().optional(),
  sellerId: objectId().optional(),
  price: Joi.number().min(0).precision(2),
  compareAtPrice: Joi.number().min(0).precision(2),
  currency: Joi.string().trim().min(1).max(10),
  tags: Joi.array().items(Joi.string().trim().lowercase()).max(20),
  isFeatured: Joi.boolean(),
};

const create = Joi.object({
  ...coreFields,
  name: coreFields.name.required(),
  categoryId: coreFields.categoryId.required(),
  price: coreFields.price.required(),
}).custom((value, helpers) => {
  if (value.compareAtPrice !== undefined && value.compareAtPrice < value.price) {
    return helpers.error('any.invalid', { message: 'compareAtPrice cannot be lower than price' });
  }
  return value;
});

const update = Joi.object(coreFields)
  .custom((value, helpers) => {
    if (
      value.compareAtPrice !== undefined &&
      value.price !== undefined &&
      value.compareAtPrice < value.price
    ) {
      return helpers.error('any.invalid', { message: 'compareAtPrice cannot be lower than price' });
    }
    return value;
  })
  .min(1);

const replace = Joi.object({
  ...coreFields,
  name: coreFields.name.required(),
  categoryId: coreFields.categoryId.required(),
  price: coreFields.price.required(),
})
  .custom((value, helpers) => {
    if (value.compareAtPrice !== undefined && value.compareAtPrice < value.price) {
      return helpers.error('any.invalid', { message: 'compareAtPrice cannot be lower than price' });
    }
    return value;
  })
  .or('name', 'categoryId', 'price');

const status = Joi.object({
  status: Joi.string().valid(PRODUCT_STATUS.PUBLISHED, PRODUCT_STATUS.UNPUBLISHED).required(),
});

const listQuery = Joi.object({
  categoryId: objectId().optional(),
  brandId: objectId().optional(),
  sellerId: objectId().optional(),
  minPrice: Joi.number().min(0).optional(),
  maxPrice: Joi.number().min(0).optional(),
  slug: Joi.string().trim().min(1).optional(),
  featured: Joi.boolean().optional(),
  q: Joi.string().trim().min(1).optional(),
  status: Joi.string()
    .valid(...Object.values(PRODUCT_STATUS))
    .optional(),
  sortBy: Joi.string()
    .valid('price', 'createdAt', 'salesCount', 'ratingAverage', 'name')
    .optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
}).custom((value, helpers) => {
  if (
    value.minPrice !== undefined &&
    value.maxPrice !== undefined &&
    value.minPrice > value.maxPrice
  ) {
    return helpers.error('any.invalid', { message: 'minPrice cannot be greater than maxPrice' });
  }
  return value;
});

const productParams = Joi.object({ productId: objectId().required() });
const imageParams = Joi.object({
  productId: objectId().required(),
  imageId: objectId().required(),
});
const variantParams = Joi.object({
  productId: objectId().required(),
  variantId: objectId().required(),
});
const variantListParams = Joi.object({ productId: objectId().required() });

const variantCore = {
  sku: Joi.string().trim().uppercase().min(1).max(100),
  attributes: Joi.object().unknown(true).default({}),
  price: Joi.number().min(0).precision(2).optional(),
  compareAtPrice: Joi.number().min(0).precision(2).optional(),
  isActive: Joi.boolean().optional(),
};

const createVariant = Joi.object({
  sku: variantCore.sku.required(),
  attributes: variantCore.attributes,
  price: variantCore.price,
  compareAtPrice: variantCore.compareAtPrice,
  isActive: variantCore.isActive,
}).custom((value, helpers) => {
  if (
    value.compareAtPrice !== undefined &&
    value.price !== undefined &&
    value.compareAtPrice < value.price
  ) {
    return helpers.error('any.invalid', { message: 'compareAtPrice cannot be lower than price' });
  }
  return value;
});

const updateVariant = Joi.object({
  sku: variantCore.sku.optional(),
  attributes: variantCore.attributes.optional(),
  price: variantCore.price,
  compareAtPrice: variantCore.compareAtPrice,
  isActive: variantCore.isActive,
})
  .min(1)
  .custom((value, helpers) => {
    if (
      value.compareAtPrice !== undefined &&
      value.price !== undefined &&
      value.compareAtPrice < value.price
    ) {
      return helpers.error('any.invalid', { message: 'compareAtPrice cannot be lower than price' });
    }
    return value;
  });

module.exports = {
  create,
  replace,
  update,
  status,
  listQuery,
  productParams,
  imageParams,
  variantParams,
  variantListParams,
  createVariant,
  updateVariant,
};
