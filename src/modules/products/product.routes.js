const express = require('express');
const { ENDPOINTS } = require('../../constants');
const { ROLE } = require('../../enums');
const authenticate = require('../../middlewares/authenticate');
const optionalAuthenticate = authenticate.optionalAuthenticate;
const authorize = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const upload = require('../../middlewares/upload');
const limiter = require('../../middlewares/rateLimiter');
const asyncHandler = require('../../utils/asyncHandler');
const validation = require('./product.validation');
const controller = require('./product.controller');

const router = express.Router();

/**
 * GET http://localhost:5000/api/v1/products
 * Purpose: List visible products with filters, sorting, and pagination.
 * Access: Public
 * Middleware: optional authentication -> query validation
 * Query: categoryId, brandId, sellerId, minPrice, maxPrice, slug, featured, q, status, sortBy, sortOrder, page, limit
 * Success (200): { "success": true, "message": "Products retrieved successfully.", "data": [], "meta": {} }
 * Test: curl "http://localhost:5000/api/v1/products?page=1&limit=20"
 */
router.get(
  ENDPOINTS.PRODUCTS.ROOT,
  optionalAuthenticate,
  validate(validation.listQuery, 'query'),
  asyncHandler(controller.list),
);

/**
 * POST http://localhost:5000/api/v1/products
 * Purpose: Create a product in draft status.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize(ADMIN, SELLER) -> body validation
 * Body: { "name": "Organic Tomatoes", "price": 49.5, "categoryId": "<CATEGORY_ID>" }
 * Success (201): { "success": true, "message": "Product created successfully.", "data": {} }
 * Test: curl -X POST http://localhost:5000/api/v1/products -H "Authorization: Bearer <ACCESS_TOKEN>" -H "Content-Type: application/json" -d '{"name":"Organic Tomatoes","price":49.5,"categoryId":"<CATEGORY_ID>"}'
 */
router.post(
  ENDPOINTS.PRODUCTS.ROOT,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.create),
  asyncHandler(controller.create),
);

/**
 * GET http://localhost:5000/api/v1/products/:productId
 * Purpose: Retrieve one visible product.
 * Access: Public
 * Middleware: optional authentication -> param validation
 * Params: productId
 * Success (200): { "success": true, "message": "Product retrieved successfully.", "data": {} }
 * Test: curl "http://localhost:5000/api/v1/products/<PRODUCT_ID>"
 */
router.get(
  ENDPOINTS.PRODUCTS.BY_ID,
  optionalAuthenticate,
  validate(validation.productParams, 'params'),
  asyncHandler(controller.getById),
);

/**
 * PUT http://localhost:5000/api/v1/products/:productId
 * Purpose: Replace editable core product fields.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param and body validation
 * Params: productId
 * Body: { "name": "Organic Tomatoes", "price": 49.5, "categoryId": "<CATEGORY_ID>" }
 * Success (200): { "success": true, "message": "Product updated successfully.", "data": {} }
 * Test: curl -X PUT http://localhost:5000/api/v1/products/<PRODUCT_ID> -H "Authorization: Bearer <ACCESS_TOKEN>" -H "Content-Type: application/json" -d '{"name":"Organic Tomatoes","price":49.5,"categoryId":"<CATEGORY_ID>"}'
 */
router.put(
  ENDPOINTS.PRODUCTS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.productParams, 'params'),
  validate(validation.replace),
  asyncHandler(controller.replace),
);

/**
 * PATCH http://localhost:5000/api/v1/products/:productId
 * Purpose: Update a subset of editable product fields.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param and body validation
 * Params: productId
 * Body: { "price": 55 }
 * Success (200): { "success": true, "message": "Product updated successfully.", "data": {} }
 * Test: curl -X PATCH http://localhost:5000/api/v1/products/<PRODUCT_ID> -H "Authorization: Bearer <ACCESS_TOKEN>" -H "Content-Type: application/json" -d '{"price":55}'
 */
router.patch(
  ENDPOINTS.PRODUCTS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.productParams, 'params'),
  validate(validation.update),
  asyncHandler(controller.update),
);

/**
 * DELETE http://localhost:5000/api/v1/products/:productId
 * Purpose: Soft-delete a product.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param validation
 * Params: productId
 * Success (204): No content
 * Test: curl -X DELETE http://localhost:5000/api/v1/products/<PRODUCT_ID> -H "Authorization: Bearer <ACCESS_TOKEN>"
 */
router.delete(
  ENDPOINTS.PRODUCTS.BY_ID,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.productParams, 'params'),
  asyncHandler(controller.remove),
);

/**
 * PATCH http://localhost:5000/api/v1/products/:productId/status
 * Purpose: Publish or unpublish a product.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param and body validation
 * Params: productId
 * Body: { "status": "published" }
 * Success (200): { "success": true, "message": "Product status updated successfully.", "data": {} }
 * Test: curl -X PATCH http://localhost:5000/api/v1/products/<PRODUCT_ID>/status -H "Authorization: Bearer <ACCESS_TOKEN>" -H "Content-Type: application/json" -d '{"status":"published"}'
 */
router.patch(
  ENDPOINTS.PRODUCTS.STATUS,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.productParams, 'params'),
  validate(validation.status),
  asyncHandler(controller.updateStatus),
);

/**
 * POST http://localhost:5000/api/v1/products/:productId/images
 * Purpose: Upload up to five product images.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> image rate limit -> upload -> param validation
 * Params: productId
 * Body: multipart/form-data field images
 * Success (201): { "success": true, "message": "Product image uploaded successfully.", "data": [] }
 * Test: curl -X POST http://localhost:5000/api/v1/products/<PRODUCT_ID>/images -H "Authorization: Bearer <ACCESS_TOKEN>" -F "images=@photo.jpg"
 */
router.post(
  ENDPOINTS.PRODUCTS.IMAGES,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  limiter.imageUpload,
  validate(validation.productParams, 'params'),
  upload,
  asyncHandler(controller.uploadImages),
);

/**
 * DELETE http://localhost:5000/api/v1/products/:productId/images/:imageId
 * Purpose: Delete a product image and promote a replacement primary.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param validation
 * Params: productId, imageId
 * Success (204): No content
 * Test: curl -X DELETE http://localhost:5000/api/v1/products/<PRODUCT_ID>/images/<IMAGE_ID> -H "Authorization: Bearer <ACCESS_TOKEN>"
 */
router.delete(
  ENDPOINTS.PRODUCTS.IMAGE_BY_ID,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.imageParams, 'params'),
  asyncHandler(controller.deleteImage),
);

/**
 * GET http://localhost:5000/api/v1/products/:productId/variants
 * Purpose: List visible variants for a product.
 * Access: Public
 * Middleware: optional authentication -> param validation
 * Params: productId
 * Success (200): { "success": true, "message": "Product variants retrieved successfully.", "data": [] }
 * Test: curl "http://localhost:5000/api/v1/products/<PRODUCT_ID>/variants"
 */
router.get(
  ENDPOINTS.PRODUCTS.VARIANTS,
  optionalAuthenticate,
  validate(validation.variantListParams, 'params'),
  asyncHandler(controller.listVariants),
);

/**
 * POST http://localhost:5000/api/v1/products/:productId/variants
 * Purpose: Create a product variant.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param and body validation
 * Params: productId
 * Body: { "sku": "TOMATO-L", "attributes": { "size": "L" }, "price": 49.5 }
 * Success (201): { "success": true, "message": "Product variant created successfully.", "data": {} }
 * Test: curl -X POST http://localhost:5000/api/v1/products/<PRODUCT_ID>/variants -H "Authorization: Bearer <ACCESS_TOKEN>" -H "Content-Type: application/json" -d '{"sku":"TOMATO-L","attributes":{"size":"L"},"price":49.5}'
 */
router.post(
  ENDPOINTS.PRODUCTS.VARIANTS,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.variantListParams, 'params'),
  validate(validation.createVariant),
  asyncHandler(controller.createVariant),
);

/**
 * GET http://localhost:5000/api/v1/products/:productId/variants/:variantId
 * Purpose: Retrieve one visible variant.
 * Access: Public
 * Middleware: optional authentication -> param validation
 * Params: productId, variantId
 * Success (200): { "success": true, "message": "Product variant retrieved successfully.", "data": {} }
 * Test: curl "http://localhost:5000/api/v1/products/<PRODUCT_ID>/variants/<VARIANT_ID>"
 */
router.get(
  ENDPOINTS.PRODUCTS.VARIANT_BY_ID,
  optionalAuthenticate,
  validate(validation.variantParams, 'params'),
  asyncHandler(controller.getVariant),
);

/**
 * PATCH http://localhost:5000/api/v1/products/:productId/variants/:variantId
 * Purpose: Update one product variant.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param and body validation
 * Params: productId, variantId
 * Body: { "price": 55 }
 * Success (200): { "success": true, "message": "Product variant updated successfully.", "data": {} }
 * Test: curl -X PATCH http://localhost:5000/api/v1/products/<PRODUCT_ID>/variants/<VARIANT_ID> -H "Authorization: Bearer <ACCESS_TOKEN>" -H "Content-Type: application/json" -d '{"price":55}'
 */
router.patch(
  ENDPOINTS.PRODUCTS.VARIANT_BY_ID,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.variantParams, 'params'),
  validate(validation.updateVariant),
  asyncHandler(controller.updateVariant),
);

/**
 * DELETE http://localhost:5000/api/v1/products/:productId/variants/:variantId
 * Purpose: Delete a product variant.
 * Access: Admin / Seller
 * Middleware: authenticate -> authorize -> param validation
 * Params: productId, variantId
 * Success (204): No content
 * Test: curl -X DELETE http://localhost:5000/api/v1/products/<PRODUCT_ID>/variants/<VARIANT_ID> -H "Authorization: Bearer <ACCESS_TOKEN>"
 */
router.delete(
  ENDPOINTS.PRODUCTS.VARIANT_BY_ID,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(validation.variantParams, 'params'),
  asyncHandler(controller.deleteVariant),
);

module.exports = router;
