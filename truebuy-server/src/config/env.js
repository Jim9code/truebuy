const dotenv = require('dotenv');

dotenv.config();

const required = ['JWT_SECRET'];

required.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[config] Environment variable ${key} is not set`);
  }
});

module.exports = {
  port: process.env.PORT || 4000,
  dbUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'changeme',
  openAiKey: process.env.OPENAI_API_KEY || '', // Keep for backward compatibility
  geminiApiKey: process.env.GEMINI_API_KEY || '', // Gemini API key
  geminiModel: process.env.GEMINI_MODEL || '', // Optional: override model name
  // Cloudinary config
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};

