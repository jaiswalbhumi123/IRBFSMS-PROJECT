const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Absolute path to backend/uploads
const uploadPath = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
  console.log('📁 Uploads folder verified at:', uploadPath);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueName = `${Date.now()}_${baseName}${ext}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/jpg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Sirf PDF, Word Document (DOC/DOCX) aur Images (JPG/PNG) allowed hain!');
    err.statusCode = 400;
    cb(err, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

/**
 * Shared graceful upload middleware returning clear 400 JSON errors on invalid files/limits.
 * @param {string} fieldName FormData file field name
 */
upload.handleSingle = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (err) {
      console.warn('File upload warning:', err.message);
      return res.status(400).json({
        message: err.message || 'File upload failed. Allowed formats: PDF, DOC, DOCX, JPG, PNG (Max 15MB)'
      });
    }
    next();
  });
};

module.exports = upload;