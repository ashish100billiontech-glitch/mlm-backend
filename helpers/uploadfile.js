const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure folder exists
const profileDir = path.join(__dirname, '..', 'Images', 'profile');
fs.mkdirSync(profileDir, { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, profileDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const uploadProfile = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const isValid = [".png", ".jpg", ".jpeg", ".webp"].includes(ext);
    if (isValid) cb(null, true);
    else cb(new Error("Only images are allowed"));
  }
});

module.exports = uploadProfile;
