const mongoose = require('mongoose');
const Product = require('./product.model');
const ApiError = require('../../utils/ApiError');
const { MESSAGES } = require('../../constants');
const { ROLE, PRODUCT_STATUS } = require('../../enums');
const slugify = require('../../utils/slugify');
const { getPagination, getPaginationMeta } = require('../../utils/pagination');
const storageService = require('../../services/storage.service');

const EDITABLE_PRODUCT_FIELDS = [
  'name',
  'slug',
  'description',
  'shortDescription',
  'categoryId',
  'subcategoryId',
  'brandId',
  'price',
  'compareAtPrice',
  'currency',
  'tags',
  'isFeatured',
];

const EDITABLE_VARIANT_FIELDS = ['sku', 'attributes', 'price', 'compareAtPrice', 'isActive'];

/**
 * Build a filter that always excludes soft-deleted products.
 * @param {object} filter Base MongoDB filter.
 * @returns {object} Filter containing isDeleted false.
 */
const notDeletedFilter = (filter = {}) => ({ ...filter, isDeleted: false });

/**
 * Determine whether an actor may see a product.
 * @param {object} product Product document.
 * @param {Actor|null} actor Request actor.
 * @returns {boolean} Whether the product is visible.
 */
const canViewProduct = (product, actor) => {
  if (actor?.role === ROLE.ADMIN) return true;
  if (actor?.role === ROLE.SELLER && String(product.sellerId) === String(actor._id)) return true;
  return product.status === PRODUCT_STATUS.PUBLISHED;
};

/**
 * Throw not-found or ownership errors for a product write.
 * @param {string} productId Product identifier.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Product document.
 * @throws {ApiError} When missing or owned by another seller.
 */
const findWritableProduct = async (productId, actor) => {
  const product = await Product.findOne(notDeletedFilter({ _id: productId }));
  if (!product) throw new ApiError(404, 'PRODUCT_NOT_FOUND', MESSAGES.PRODUCT_NOT_FOUND);
  if (actor.role === ROLE.SELLER && String(product.sellerId) !== String(actor._id)) {
    throw new ApiError(403, 'NOT_PRODUCT_OWNER', MESSAGES.NOT_PRODUCT_OWNER);
  }
  return product;
};

/**
 * Verify optional category and brand references when their models are registered.
 * @param {object} input Product fields.
 * @returns {Promise<void>}
 * @throws {ApiError} When a registered referenced model cannot find the ID.
 */
const verifyReferences = async (input) => {
  if (input.categoryId && mongoose.modelNames().includes('Category')) {
    const Category = mongoose.model('Category');
    if (!(await Category.exists({ _id: input.categoryId }))) {
      throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
    }
  }
  if (input.brandId && mongoose.modelNames().includes('Brand')) {
    const Brand = mongoose.model('Brand');
    if (!(await Brand.exists({ _id: input.brandId }))) {
      throw new ApiError(404, 'NOT_FOUND', MESSAGES.NOT_FOUND);
    }
  }
};

/**
 * Generate a unique product slug from a name or explicit slug.
 * @param {string} name Product name.
 * @param {string|undefined} requestedSlug Client-provided slug.
 * @returns {Promise<string>} Available slug.
 * @throws {ApiError} When an explicit slug is already used.
 */
const getAvailableSlug = async (name, requestedSlug) => {
  if (requestedSlug) {
    const exists = await Product.exists(notDeletedFilter({ slug: requestedSlug }));
    if (exists) throw new ApiError(409, 'SLUG_ALREADY_EXISTS', MESSAGES.SLUG_ALREADY_EXISTS);
    return requestedSlug;
  }

  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  while (await Product.exists(notDeletedFilter({ slug: candidate }))) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
};

/**
 * Create a product in draft status.
 * @param {CreateProductInput} input Validated product fields.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Created product.
 * @throws {ApiError} For reference, slug, or validation conflicts.
 */
const createProduct = async (input, actor) => {
  await verifyReferences(input);
  const slug = await getAvailableSlug(input.name, input.slug);
  const sellerId = actor.role === ROLE.ADMIN && input.sellerId ? input.sellerId : actor._id;

  const product = await Product.create({
    name: input.name,
    slug,
    description: input.description,
    shortDescription: input.shortDescription,
    categoryId: input.categoryId,
    subcategoryId: input.subcategoryId,
    brandId: input.brandId,
    sellerId,
    price: input.price,
    compareAtPrice: input.compareAtPrice,
    currency: input.currency,
    tags: input.tags,
    isFeatured: input.isFeatured,
    status: PRODUCT_STATUS.DRAFT,
  });
  return product;
};

/**
 * Apply a whitelist of product fields to an existing document.
 * @param {object} product Product document.
 * @param {UpdateProductInput} changes Validated changes.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Updated product.
 * @throws {ApiError} For slug or reference conflicts.
 */
const applyProductChanges = async (product, changes, actor) => {
  await verifyReferences(changes);
  for (const field of EDITABLE_PRODUCT_FIELDS) {
    if (!Object.hasOwn(changes, field)) continue;
    if (field === 'slug') {
      if (changes.slug !== product.slug) {
        const collision = await Product.exists(
          notDeletedFilter({ slug: changes.slug, _id: { $ne: product._id } }),
        );
        if (collision) {
          throw new ApiError(409, 'SLUG_ALREADY_EXISTS', MESSAGES.SLUG_ALREADY_EXISTS);
        }
      }
    }
    product[field] = changes[field];
  }
  if (actor.role === ROLE.ADMIN && Object.hasOwn(changes, 'sellerId')) {
    product.sellerId = changes.sellerId;
  }

  const resultingPrice = Object.hasOwn(changes, 'price') ? changes.price : product.price;
  const resultingCompareAtPrice = Object.hasOwn(changes, 'compareAtPrice')
    ? changes.compareAtPrice
    : product.compareAtPrice;
  if (
    (Object.hasOwn(changes, 'compareAtPrice') || Object.hasOwn(changes, 'price')) &&
    resultingCompareAtPrice !== undefined &&
    resultingCompareAtPrice < resultingPrice
  ) {
    throw new ApiError(422, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR);
  }
  await product.save();
  return product;
};

/**
 * Replace all required editable core product fields.
 * @param {string} productId Product identifier.
 * @param {UpdateProductInput} input Validated replacement.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Replaced product.
 */
const replaceProduct = async (productId, input, actor) => {
  const product = await findWritableProduct(productId, actor);
  return applyProductChanges(product, input, actor);
};

/**
 * Update supplied editable product fields.
 * @param {string} productId Product identifier.
 * @param {UpdateProductInput} changes Validated partial update.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Updated product.
 */
const updateProduct = async (productId, changes, actor) => {
  const product = await findWritableProduct(productId, actor);
  return applyProductChanges(product, changes, actor);
};

/**
 * Build explicit product list visibility and filter conditions.
 * @param {ProductListQuery} query Validated list query.
 * @param {Actor|null} actor Request actor.
 * @returns {object} Mongoose filter.
 */
const buildListFilter = (query, actor) => {
  const filter = { isDeleted: false };
  if (actor?.role === ROLE.ADMIN) {
    if (query.status) filter.status = query.status;
  } else if (actor?.role === ROLE.SELLER) {
    if (query.status) {
      filter.status = query.status;
      filter.$or = [{ sellerId: actor._id }, { status: PRODUCT_STATUS.PUBLISHED }];
    } else {
      filter.$or = [{ sellerId: actor._id }, { status: PRODUCT_STATUS.PUBLISHED }];
    }
  } else {
    filter.status = PRODUCT_STATUS.PUBLISHED;
  }

  if (query.categoryId) filter.categoryId = query.categoryId;
  if (query.brandId) filter.brandId = query.brandId;
  if (query.sellerId) filter.sellerId = query.sellerId;
  if (query.slug) filter.slug = query.slug;
  if (query.featured !== undefined) filter.isFeatured = query.featured;
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }
  if (query.q) filter.$text = { $search: query.q };
  return filter;
};

/**
 * Return a paginated, projected product list.
 * @param {ProductListQuery} query Validated list query.
 * @param {Actor|null} actor Request actor.
 * @returns {Promise<PaginatedResult<ProductSummary>>} Paginated summaries.
 */
const listProducts = async (query, actor) => {
  const { page, limit, skip } = getPagination(query);
  const filter = buildListFilter(query, actor);
  const sort = { [query.sortBy || 'createdAt']: query.sortOrder === 'asc' ? 1 : -1 };
  const projection = {
    name: 1,
    slug: 1,
    price: 1,
    compareAtPrice: 1,
    images: 1,
    ratingAverage: 1,
    ratingCount: 1,
    brandId: 1,
    categoryId: 1,
    status: 1,
    isFeatured: 1,
  };
  const [products, totalItems] = await Promise.all([
    Product.find(filter, projection).sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  const data = products.map((product) => {
    const primary = product.images?.find((image) => image.isPrimary) || product.images?.[0];
    const { images, ...summary } = product;
    return { ...summary, primaryImage: primary || null };
  });
  return { data, meta: getPaginationMeta(page, limit, totalItems) };
};

/**
 * Retrieve one visible product.
 * @param {string} productId Product identifier.
 * @param {Actor|null} actor Request actor.
 * @returns {Promise<object>} Full product document.
 * @throws {ApiError} When hidden or missing.
 */
const getProductById = async (productId, actor) => {
  const product = await Product.findOne(notDeletedFilter({ _id: productId }));
  if (!product || !canViewProduct(product, actor)) {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', MESSAGES.PRODUCT_NOT_FOUND);
  }
  return product;
};

/**
 * Soft-delete a product.
 * @param {string} productId Product identifier.
 * @param {Actor} actor Request actor.
 * @returns {Promise<void>}
 */
const deleteProduct = async (productId, actor) => {
  const product = await findWritableProduct(productId, actor);
  product.isDeleted = true;
  product.deletedAt = new Date();
  product.status = PRODUCT_STATUS.UNPUBLISHED;
  await product.save();
};

/**
 * Publish or unpublish a product.
 * @param {string} productId Product identifier.
 * @param {string} status Requested status.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Updated product.
 * @throws {ApiError} When publication requirements are missing.
 */
const updateProductStatus = async (productId, status, actor) => {
  const product = await findWritableProduct(productId, actor);
  if (status === PRODUCT_STATUS.PUBLISHED) {
    const missing = [];
    if (!product.images || product.images.length === 0) missing.push('images');
    if (!product.price || product.price < 0) missing.push('price');
    if (!product.categoryId) missing.push('categoryId');
    if (missing.length > 0) {
      throw new ApiError(
        422,
        'PRODUCT_NOT_PUBLISHABLE',
        MESSAGES.PRODUCT_NOT_PUBLISHABLE,
        missing.map((field) => ({ field, message: 'is required to publish' })),
      );
    }
  }
  product.status = status;
  await product.save();
  return product;
};

/**
 * Upload and append product images.
 * @param {string} productId Product identifier.
 * @param {Express.Multer.File[]} files Uploaded files.
 * @param {Actor} actor Request actor.
 * @returns {Promise<ProductImage[]>} Updated images.
 * @throws {ApiError} For ownership or image limit errors.
 */
const uploadProductImages = async (productId, files, actor) => {
  const product = await findWritableProduct(productId, actor);
  if (!files || files.length === 0) {
    throw new ApiError(400, 'INVALID_IMAGE_FILE', MESSAGES.INVALID_IMAGE_FILE);
  }
  if (product.images.length + files.length > 10) {
    throw new ApiError(409, 'IMAGE_LIMIT_REACHED', MESSAGES.IMAGE_LIMIT_REACHED);
  }
  for (const file of files) {
    const stored = await storageService.uploadImage(file.buffer, 'products');
    product.images.push({
      url: stored.url,
      publicId: stored.publicId,
      alt: file.originalname,
      isPrimary: product.images.length === 0,
    });
  }
  await product.save();
  return product.images;
};

/**
 * Delete a product image and promote the next image when needed.
 * @param {string} productId Product identifier.
 * @param {string} imageId Image identifier.
 * @param {Actor} actor Request actor.
 * @returns {Promise<void>}
 * @throws {ApiError} When the image or ownership is invalid.
 */
const deleteProductImage = async (productId, imageId, actor) => {
  const product = await findWritableProduct(productId, actor);
  const imageIndex = product.images.findIndex((image) => String(image._id) === imageId);
  if (imageIndex === -1) {
    throw new ApiError(404, 'IMAGE_NOT_FOUND', MESSAGES.IMAGE_NOT_FOUND);
  }
  const [image] = product.images.splice(imageIndex, 1);
  if (image.isPrimary && product.images.length > 0) product.images[0].isPrimary = true;
  await storageService.deleteImage(image.publicId);
  await product.save();
};

/**
 * Normalize variant attributes for duplicate comparison.
 * @param {object} attributes Variant attributes.
 * @returns {string} Stable normalized representation.
 */
const normalizeAttributes = (attributes = {}) =>
  JSON.stringify(
    Object.keys(attributes)
      .sort()
      .reduce((result, key) => ({ ...result, [key]: attributes[key] }), {}),
  );

/**
 * Determine whether an actor may see all variants.
 * @param {object} product Product document.
 * @param {Actor|null} actor Request actor.
 * @returns {boolean} Whether inactive variants are visible.
 */
const canViewAllVariants = (product, actor) =>
  actor?.role === ROLE.ADMIN ||
  (actor?.role === ROLE.SELLER && String(product.sellerId) === String(actor._id));

/**
 * Return visible variants for a product.
 * @param {string} productId Product identifier.
 * @param {Actor|null} actor Request actor.
 * @returns {Promise<object[]>} Visible variants.
 * @throws {ApiError} When the parent product is hidden.
 */
const listVariants = async (productId, actor) => {
  const product = await Product.findOne(notDeletedFilter({ _id: productId }));
  if (!product || !canViewProduct(product, actor)) {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', MESSAGES.PRODUCT_NOT_FOUND);
  }
  if (canViewAllVariants(product, actor)) return product.variants;
  return product.variants.filter((variant) => variant.isActive);
};

/**
 * Create a unique variant in a product.
 * @param {string} productId Product identifier.
 * @param {VariantInput} input Validated variant fields.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Created variant.
 * @throws {ApiError} For ownership or SKU/attribute conflicts.
 */
const createVariant = async (productId, input, actor) => {
  const product = await findWritableProduct(productId, actor);
  const sku = input.sku.toUpperCase();
  if (await Product.exists(notDeletedFilter({ 'variants.sku': sku }))) {
    throw new ApiError(409, 'SKU_ALREADY_EXISTS', MESSAGES.SKU_ALREADY_EXISTS);
  }
  const attributeKey = normalizeAttributes(input.attributes);
  if (
    product.variants.some((variant) => normalizeAttributes(variant.attributes) === attributeKey)
  ) {
    throw new ApiError(409, 'VARIANT_ALREADY_EXISTS', MESSAGES.SKU_ALREADY_EXISTS);
  }
  if (input.compareAtPrice !== undefined && input.compareAtPrice < (input.price ?? product.price)) {
    throw new ApiError(422, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR);
  }
  product.variants.push({
    sku,
    attributes: input.attributes || {},
    price: input.price,
    compareAtPrice: input.compareAtPrice,
    stockQuantity: 0,
    isActive: input.isActive !== undefined ? input.isActive : true,
  });
  await product.save();
  return product.variants[product.variants.length - 1];
};

/**
 * Retrieve one visible variant.
 * @param {string} productId Product identifier.
 * @param {string} variantId Variant identifier.
 * @param {Actor|null} actor Request actor.
 * @returns {Promise<object>} Variant document.
 * @throws {ApiError} When hidden or missing.
 */
const getVariant = async (productId, variantId, actor) => {
  const product = await Product.findOne(notDeletedFilter({ _id: productId }));
  if (!product || !canViewProduct(product, actor)) {
    throw new ApiError(404, 'PRODUCT_NOT_FOUND', MESSAGES.PRODUCT_NOT_FOUND);
  }
  const variant = product.variants.id(variantId);
  if (!variant || (!canViewAllVariants(product, actor) && !variant.isActive)) {
    throw new ApiError(404, 'VARIANT_NOT_FOUND', MESSAGES.VARIANT_NOT_FOUND);
  }
  return variant;
};

/**
 * Update supplied editable variant fields.
 * @param {string} productId Product identifier.
 * @param {string} variantId Variant identifier.
 * @param {object} changes Validated partial update.
 * @param {Actor} actor Request actor.
 * @returns {Promise<object>} Updated variant.
 * @throws {ApiError} For ownership or duplicate conflicts.
 */
const updateVariant = async (productId, variantId, changes, actor) => {
  const product = await findWritableProduct(productId, actor);
  const variant = product.variants.id(variantId);
  if (!variant) throw new ApiError(404, 'VARIANT_NOT_FOUND', MESSAGES.VARIANT_NOT_FOUND);
  if (Object.hasOwn(changes, 'sku')) {
    const sku = changes.sku.toUpperCase();
    if (
      await Product.exists(
        notDeletedFilter({
          'variants.sku': sku,
          _id: { $ne: product._id },
        }),
      )
    ) {
      throw new ApiError(409, 'SKU_ALREADY_EXISTS', MESSAGES.SKU_ALREADY_EXISTS);
    }
    const duplicateInProduct = product.variants.some(
      (item) => item._id.toString() !== variantId && item.sku === sku,
    );
    if (duplicateInProduct) {
      throw new ApiError(409, 'SKU_ALREADY_EXISTS', MESSAGES.SKU_ALREADY_EXISTS);
    }
    variant.sku = sku;
  }
  if (Object.hasOwn(changes, 'attributes')) {
    const attributeKey = normalizeAttributes(changes.attributes);
    if (
      product.variants.some(
        (item) =>
          item._id.toString() !== variantId &&
          normalizeAttributes(item.attributes) === attributeKey,
      )
    ) {
      throw new ApiError(409, 'VARIANT_ALREADY_EXISTS', MESSAGES.SKU_ALREADY_EXISTS);
    }
    variant.attributes = changes.attributes;
  }
  for (const field of ['price', 'compareAtPrice', 'isActive']) {
    if (Object.hasOwn(changes, field)) variant[field] = changes[field];
  }
  if (
    variant.compareAtPrice !== undefined &&
    variant.compareAtPrice < (variant.price ?? product.price)
  ) {
    throw new ApiError(422, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR);
  }
  await product.save();
  return variant;
};

/**
 * Delete a variant from a product.
 * @param {string} productId Product identifier.
 * @param {string} variantId Variant identifier.
 * @param {Actor} actor Request actor.
 * @returns {Promise<void>}
 * @throws {ApiError} For missing variant or ownership.
 */
const deleteVariant = async (productId, variantId, actor) => {
  const product = await findWritableProduct(productId, actor);
  const variant = product.variants.id(variantId);
  if (!variant) throw new ApiError(404, 'VARIANT_NOT_FOUND', MESSAGES.VARIANT_NOT_FOUND);
  product.variants.pull({ _id: variant._id });
  await product.save();
};

module.exports = {
  createProduct,
  listProducts,
  getProductById,
  replaceProduct,
  updateProduct,
  deleteProduct,
  updateProductStatus,
  uploadProductImages,
  deleteProductImage,
  listVariants,
  createVariant,
  getVariant,
  updateVariant,
  deleteVariant,
};
