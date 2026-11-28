const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const config = require('../config');

if (config.cloudinary.cloudName) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
}

/**
 * Upload an image to Cloudinary or local development storage.
 * @param {Buffer} buffer Image bytes.
 * @param {string} folder Storage folder name.
 * @returns {Promise<{url: string, publicId: string}>} Stored image reference.
 * @throws {Error} When storage operations fail.
 */
const uploadImage = async (buffer, folder) => {
  if (config.cloudinary.cloudName) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'image' },
        (error, result) => {
          if (error) return reject(error);
          return resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      stream.end(buffer);
    });
  }

  const directory = path.join(process.cwd(), 'uploads', 'products');
  await fs.promises.mkdir(directory, { recursive: true });
  const publicId = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
  const fileName = `${publicId}.jpg`;
  await fs.promises.writeFile(path.join(directory, fileName), buffer);
  return { url: `/uploads/products/${fileName}`, publicId: `products/${fileName}` };
};

/**
 * Delete an image from Cloudinary or local development storage.
 * @param {string} publicId Stored image identifier.
 * @returns {Promise<void>}
 * @throws {Error} When storage operations fail.
 */
const deleteImage = async (publicId) => {
  if (config.cloudinary.cloudName) {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return;
  }
  const fileName = path.basename(publicId);
  await fs.promises.rm(path.join(process.cwd(), 'uploads', 'products', fileName), {
    force: true,
  });
};

module.exports = { uploadImage, deleteImage };
