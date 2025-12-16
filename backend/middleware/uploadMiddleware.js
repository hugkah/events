const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Define destination paths
const profileImagesDir = path.join(__dirname, '../public/uploads/profile_images');
const eventImagesDir = path.join(__dirname, '../public/uploads/images'); // Corrected path

// Ensure destination directories exist
if (!fs.existsSync(profileImagesDir)) {
  fs.mkdirSync(profileImagesDir, { recursive: true });
}
if (!fs.existsSync(eventImagesDir)) {
  fs.mkdirSync(eventImagesDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = profileImagesDir; // Default path
    if (req.originalUrl.includes('/api/events')) {
      uploadPath = eventImagesDir;
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    // Using a more descriptive name, but keeping it simple
    cb(null, 'image-' + uniqueSuffix + extension);
  }
});

// File filter to accept only image files
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const mimetype = allowedTypes.test(file.mimetype);
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error('Error: Only image files (jpeg, jpg, png, gif, webp) are allowed!'));
};

// Initialize upload middleware
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Limit to 10MB per file
  fileFilter: fileFilter
});

module.exports = upload;
