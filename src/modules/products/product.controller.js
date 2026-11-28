const ApiResponse = require('../../utils/ApiResponse');
const { API_PREFIX, BASE_PATHS, MESSAGES } = require('../../constants');
const productService = require('./product.service');

/**
 * Create a product and return it with a 201 status.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const create = async (req, res) => {
  const product = await productService.createProduct(req.body, req.user);
  return res
    .status(201)
    .set('Location', `${API_PREFIX}${BASE_PATHS.PRODUCTS}/${product._id}`)
    .json(new ApiResponse(MESSAGES.PRODUCT_CREATED, product));
};

/**
 * Return a paginated product list.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const list = async (req, res) => {
  const result = await productService.listProducts(req.query, req.user);
  return res
    .status(200)
    .json(new ApiResponse(MESSAGES.PRODUCTS_RETRIEVED, result.data, result.meta));
};

/**
 * Return one visible product.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const getById = async (req, res) => {
  const product = await productService.getProductById(req.params.productId, req.user);
  return res.status(200).json(new ApiResponse(MESSAGES.PRODUCT_RETRIEVED, product));
};

/**
 * Replace editable core product fields.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const replace = async (req, res) => {
  const product = await productService.replaceProduct(req.params.productId, req.body, req.user);
  return res.status(200).json(new ApiResponse(MESSAGES.PRODUCT_UPDATED, product));
};

/**
 * Update supplied editable product fields.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const update = async (req, res) => {
  const product = await productService.updateProduct(req.params.productId, req.body, req.user);
  return res.status(200).json(new ApiResponse(MESSAGES.PRODUCT_UPDATED, product));
};

/**
 * Soft-delete a product.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const remove = async (req, res) => {
  await productService.deleteProduct(req.params.productId, req.user);
  return res.status(204).end();
};

/**
 * Publish or unpublish a product.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const updateStatus = async (req, res) => {
  const product = await productService.updateProductStatus(
    req.params.productId,
    req.body.status,
    req.user,
  );
  return res.status(200).json(new ApiResponse(MESSAGES.PRODUCT_STATUS_UPDATED, product));
};

/**
 * Upload product images.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const uploadImages = async (req, res) => {
  const images = await productService.uploadProductImages(
    req.params.productId,
    req.files,
    req.user,
  );
  return res.status(201).json(new ApiResponse(MESSAGES.PRODUCT_IMAGE_UPLOADED, images));
};

/**
 * Delete a product image.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const deleteImage = async (req, res) => {
  await productService.deleteProductImage(req.params.productId, req.params.imageId, req.user);
  return res.status(204).end();
};

/**
 * Return visible variants for a product.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const listVariants = async (req, res) => {
  const variants = await productService.listVariants(req.params.productId, req.user);
  return res.status(200).json(new ApiResponse(MESSAGES.VARIANTS_RETRIEVED, variants));
};

/**
 * Create a product variant.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const createVariant = async (req, res) => {
  const variant = await productService.createVariant(req.params.productId, req.body, req.user);
  return res.status(201).json(new ApiResponse(MESSAGES.VARIANT_CREATED, variant));
};

/**
 * Return one visible variant.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const getVariant = async (req, res) => {
  const variant = await productService.getVariant(
    req.params.productId,
    req.params.variantId,
    req.user,
  );
  return res.status(200).json(new ApiResponse(MESSAGES.VARIANT_RETRIEVED, variant));
};

/**
 * Update a product variant.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const updateVariant = async (req, res) => {
  const variant = await productService.updateVariant(
    req.params.productId,
    req.params.variantId,
    req.body,
    req.user,
  );
  return res.status(200).json(new ApiResponse(MESSAGES.VARIANT_UPDATED, variant));
};

/**
 * Delete a product variant.
 * @param {import('express').Request} req Express request.
 * @param {import('express').Response} res Express response.
 * @returns {Promise<import('express').Response>} Express response.
 */
const deleteVariant = async (req, res) => {
  await productService.deleteVariant(req.params.productId, req.params.variantId, req.user);
  return res.status(204).end();
};

module.exports = {
  create,
  list,
  getById,
  replace,
  update,
  remove,
  updateStatus,
  uploadImages,
  deleteImage,
  listVariants,
  createVariant,
  getVariant,
  updateVariant,
  deleteVariant,
};
