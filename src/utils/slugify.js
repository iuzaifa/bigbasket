/**
 * Convert a display name into a lowercase, URL-safe slug.
 * @param {string} value Product name.
 * @returns {string} Slug with hyphen-separated words.
 */
const slugify = (value) =>
  String(value)
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

module.exports = slugify;
