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
    console.log(`Multer Destination: req.originalUrl = ${req.originalUrl}`);
    console.log(`Multer Destination: req.baseUrl = ${req.baseUrl}`);
    let uploadPath = profileImagesDir; // Default path
    if (req.originalUrl.includes('/api/events')) {
      uploadPath = eventImagesDir;
    }
    console.log(`Multer: Saving file to destination: ${uploadPath}`);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const generatedFilename = 'image-' + uniqueSuffix + extension;
    console.log(`Multer: Generated filename: ${generatedFilename}`);
    cb(null, generatedFilename);
  }
});

// File filter to accept only image files
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const mimetype = allowedTypes.test(file.mimetype);
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    console.log(`Multer: File filter passed for ${file.originalname}`);
    return cb(null, true);
  }
  console.log(`Multer: File filter failed for ${file.originalname}. Mimetype: ${file.mimetype}, Extname: ${path.extname(file.originalname)}`);
  cb(new Error('Error: Only image files (jpeg, jpg, png, gif, webp) are allowed!'));
};

// Initialize upload middleware
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Limit to 10MB per file
  fileFilter: fileFilter
});

module.exports = upload;
