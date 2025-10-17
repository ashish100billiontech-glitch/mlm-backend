const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Allowed extensions
const allowedExtensions = [
  ".jpeg", ".jpg", ".png", ".webp", ".pdf", ".mp4", ".mp3", ".m4a", ".mkv", ".cls",
  ".xlsx", ".csv", ".ppt", ".pptx", ".txt", ".avi", ".mov", ".gif", ".bmp", ".svg",
  ".wav", ".aac", ".flac", ".zip", ".rar", ".doc", ".docx"
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderPath = path.join(__dirname, '..', 'Images', 'Equipment');
    fs.mkdirSync(folderPath, { recursive: true });
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${ext}`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 32 * 1024 * 1024 } // 32 MB
});

module.exports = upload;
