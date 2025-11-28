const cloudinary = require('cloudinary').v2;
const config = require('../config/env');

// Configure Cloudinary
if (config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
  console.log('[cloudinary] Configured successfully');
} else {
  console.warn('[cloudinary] Configuration missing - image uploads will be skipped');
}

/**
 * Upload base64 image to Cloudinary
 * @param {string} base64Image - Base64 encoded image (with or without data URL prefix)
 * @param {string} folder - Optional folder name in Cloudinary
 * @returns {Promise<string>} - Public URL of uploaded image
 */
async function uploadImage(base64Image, folder = 'truebuy') {
  if (!config.cloudinary.cloudName) {
    console.warn('[cloudinary] Not configured, returning original base64');
    return base64Image; // Return original if not configured
  }

  try {
    // Remove data URL prefix if present (Cloudinary needs just base64)
    const base64Data = base64Image.includes(',') 
      ? base64Image.split(',')[1] 
      : base64Image.replace(/^data:image\/\w+;base64,/, '');

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(
      `data:image/jpeg;base64,${base64Data}`,
      {
        folder: folder,
        resource_type: 'image',
        transformation: [
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ]
      }
    );

    console.log(`[cloudinary] Uploaded image: ${result.public_id}`);
    return result.secure_url; // Return HTTPS URL
  } catch (error) {
    console.error('[cloudinary] Upload failed:', error.message);
    // Return original base64 as fallback
    return base64Image;
  }
}

/**
 * Upload multiple images to Cloudinary
 * @param {string[]} base64Images - Array of base64 encoded images
 * @param {string} folder - Optional folder name
 * @returns {Promise<string[]>} - Array of public URLs
 */
async function uploadImages(base64Images, folder = 'truebuy') {
  if (!Array.isArray(base64Images) || base64Images.length === 0) {
    return [];
  }

  try {
    // Upload all images in parallel
    const uploadPromises = base64Images.map(image => uploadImage(image, folder));
    const urls = await Promise.all(uploadPromises);
    return urls;
  } catch (error) {
    console.error('[cloudinary] Batch upload failed:', error.message);
    // Return original base64 images as fallback
    return base64Images;
  }
}

module.exports = {
  uploadImage,
  uploadImages,
};

