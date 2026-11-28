/**
 * @typedef {{ name: string, slug?: string, description?: string, shortDescription?: string,
 * categoryId: string, subcategoryId?: string, brandId?: string, sellerId?: string,
 * price: number, compareAtPrice?: number, currency?: string, tags?: string[],
 * status?: string, isFeatured?: boolean }} CreateProductInput
 * @typedef {Partial<CreateProductInput>} UpdateProductInput
 * @typedef {{ categoryId?: string, brandId?: string, sellerId?: string, minPrice?: number,
 * maxPrice?: number, slug?: string, featured?: boolean, q?: string, status?: string,
 * sortBy?: string, sortOrder?: string, page?: number, limit?: number }} ProductListQuery
 * @typedef {{ _id: string, name: string, slug: string, price: number,
 * compareAtPrice?: number, primaryImage?: ProductImage, ratingAverage: number,
 * ratingCount: number, brandId?: string, categoryId: string, status: string,
 * isFeatured: boolean }} ProductSummary
 * @typedef {{ _id: string, url: string, publicId: string, alt?: string,
 * isPrimary: boolean }} ProductImage
 * @typedef {{ sku: string, attributes?: object, price?: number,
 * compareAtPrice?: number, stockQuantity?: number, isActive?: boolean }} VariantInput
 * @typedef {{ _id: string, role: string }} Actor
 * @template T
 * @typedef {{ data: T[], meta: { page: number, limit: number, totalItems: number,
 * totalPages: number } }} PaginatedResult
 */

module.exports = {};
