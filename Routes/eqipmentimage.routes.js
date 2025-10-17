const express = require("express");
const ImageRoute = express.Router();
const multer = require("multer");
const { Image } = require("../models");
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: "ap-south-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = "mlm-bucket01";

// Multer memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 32 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"), false);
    }
    cb(null, true);
  },
});

// ---------------- Upload Image ----------------
ImageRoute.post("/upload", upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const { user_id, user_name } = req.body;

  try {
    const fileKey = `uploads/${Date.now()}-${req.file.originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        ACL: "public-read",
      })
    );

    const image = await Image.create({
      url: `https://${BUCKET_NAME}.s3.ap-south-1.amazonaws.com/${fileKey}`,
      user_id,
      user_name,
    });

    res.status(201).json(image);
  } catch (err) {
    console.error("S3 Upload Error:", err);
    res.status(500).json({ error: "Failed to upload image" });
  }
});


ImageRoute.get("/:id", async (req, res) => {
  try {
    const images = await Image.findAll({ where: { user_id: req.params.id } });
    res.status(200).json(images);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to retrieve images" });
  }
});

// ---------------- Get All Images ----------------
ImageRoute.get("/", async (req, res) => {
  try {
    const images = await Image.findAll();
    res.status(200).json(images);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to retrieve images" });
  }
});

ImageRoute.delete("/:id", async (req, res) => {
  try {
    const image = await Image.findByPk(req.params.id);
    if (!image) return res.status(404).json({ error: "Image not found" });

    const fileKey = image.url.split(`https://${BUCKET_NAME}.s3.ap-south-1.amazonaws.com/`)[1];

    await s3.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
      })
    );

    await image.destroy();
    res.status(200).json({ message: "Image deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete image" });
  }
});

module.exports = ImageRoute;

