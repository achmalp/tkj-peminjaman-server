const multer = require('multer');

// Debug log to verify which multer config runs on deployed environment
try {
  console.log('MULTER CONFIG LOADED - using memoryStorage. NODE_ENV=', process.env.NODE_ENV);
} catch (e) {
  // ignore logging errors in constrained environments
}

// File filter for images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(file.originalname.toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

const upload = multer({
  storage: multer.memoryStorage(),   // ⬅ WAJIB untuk Vercel
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter
});

module.exports = upload;
