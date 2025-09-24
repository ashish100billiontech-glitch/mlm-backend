// routes/images.js
const express = require("express");
const ImageRoute = express.Router();
const upload = require("../helpers/upload");
const { Image } = require("../models");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

ImageRoute.post("/upload", (req, res) => {
  upload.single("image")(req, res, async function (err) {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: "File too large. Max 32MB allowed." });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }
      const {user_id,user_name}=req.body;
    try {
      const image = await Image.create({ url: `/uploads/${req.file.filename}`, user_id, user_name});
      return res.status(201).json(image);
    } catch (error) {
      return res.status(500).json({ error: "Failed to upload image" });
    }
  });
});


ImageRoute.post("/save-image", async (req, res) => {
  const { imageUrl } = req.body;
  // Save the imageUrl to the product
  try {
    // Assuming a Product model is available
    await Product.update({ imageUrl }, { where: { id: productId } });
    res.status(200).json({ message: "Image URL saved successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to save image URL" });
  }
});

ImageRoute.get("/:id", async (req, res) => {
  try {
    const images = await Image.findAll({where:{user_id:req.params.id}}); // Fetch all images from the database
    res.status(200).json(images); // Send the image list to the frontend
  } catch (err) {
    res.status(500).json({ error: "Failed to retrieve images" });
  }
});
// routes/images.js
ImageRoute.get("/", async (req, res) => {
  try {
    const images = await Image.findAll(); // Fetch all images from the database
    res.status(200).json(images); // Send the image list to the frontend
  } catch (err) {
    res.status(500).json({ error: "Failed to retrieve images" });
  }
});





ImageRoute.delete("/:id", async (req, res) => {
  try {
    const image = await Image.findByPk(req.params.id);
    if (!image) return res.status(404).json({ error: "Image not found" });

    // Construct the image path (assuming images are stored in `/Images/Equipment/`)
    const imagePath = path.join(__dirname, "..", "Images", "Equipment", path.basename(image.url));

    // Delete the file from the file system
    fs.unlink(imagePath, async (err) => {
      if (err) {
        console.error("Failed to delete image file:", err);
        return res.status(500).json({ error: "Failed to delete image file" });
      }

      // Delete the image record from the database after the file is deleted
      await image.destroy();
      res.status(200).json({ message: "Image deleted successfully" });
    });
  } catch (err) {
    console.error("Failed to delete image:", err);
    res.status(500).json({ error: "Failed to delete image" });
  }
});


module.exports = ImageRoute;
