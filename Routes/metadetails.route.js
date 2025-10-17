const express = require("express");
const MetaDetailRoute = express.Router();
const { metaDetails } = require("../models");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

// === Setup Upload ===
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const folderPath = path.join(__dirname, '..', 'Images', 'Meta');
        fs.mkdirSync(folderPath, { recursive: true });
        cb(null, folderPath);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

// ✅ Allowed file formats: images + PDF
const upload = multer({
    storage: storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|webp|pdf/;
        const isValidMime = allowedTypes.test(file.mimetype.toLowerCase());
        const isValidExt = allowedTypes.test(path.extname(file.originalname).toLowerCase());

        if (isValidMime && isValidExt) {
            cb(null, true);
        } else {
            cb(new Error('Only JPG, PNG, WEBP, JPEG, or PDF files are allowed!'));
        }
    }
}).single('icon');


// === POST: Create or Update for First Time ===
MetaDetailRoute.post("/", async (req, res) => {
    upload(req, res, async (err) => {
        if (err) return res.status(400).send({ message: err.message });

        try {
            const { title, description, keywords, author, scripts, user_id, user_name } = req.body;
            const existing = await metaDetails.findOne({ where: { user_id } });
            const newIcon = req.file ? req.file.filename : null;

            if (existing) {
                if (newIcon && existing.icon) {
                    const oldPath = path.join(__dirname, '..', 'Images', 'Meta', existing.icon);

                    //   path.join(folderPath, existing.icon);
                    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
                }

                await existing.update({
                    title,
                    description,
                    keywords,
                    author,
                    scripts: scripts ? JSON.parse(scripts) : [],
                    icon: newIcon || existing.icon,
                    user_id,
                    user_name,
                });

                return res.status(200).send({ message: "Meta updated", data: existing });
            } else {
                const created = await metaDetails.create({
                    title,
                    description,
                    keywords,
                    author,
                    scripts: scripts ? JSON.parse(scripts) : [],
                    icon: newIcon,
                    user_id,
                    user_name,
                });

                return res.status(200).send({ message: "Meta created", data: created });
            }
        } catch (error) {
            console.error("Meta POST error:", error);
            return res.status(500).send({ message: error.message });
        }
    });
});

// === PUT: Update Specific User's Meta ===
MetaDetailRoute.put("/:user_id", async (req, res) => {
    upload(req, res, async (err) => {
        if (err) return res.status(400).send({ message: err.message });

        try {
            let {
                title,
                description,
                keywords,
                author,
                scripts,
                user_id,
                user_name
            } = req.body;

            // ✅ Sanitize
            if (Array.isArray(user_id)) user_id = user_id[0];
            if (Array.isArray(user_name)) user_name = user_name[0];
            if (typeof user_id === 'object') user_id = JSON.stringify(user_id);
            if (typeof user_name === 'object') user_name = JSON.stringify(user_name);

            const existing = await metaDetails.findOne({ where: { user_id } });
            if (!existing) return res.status(404).json({ message: "Meta not found" });

            const newIcon = req.file ? req.file.filename : null;

            // ✅ Remove old icon if new icon is uploaded
            if (newIcon && existing.icon) {
                const oldPath = path.join(__dirname, '..', 'Images', 'Meta', existing.icon);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }

            // ✅ Update meta
            await existing.update({
                title,
                description,
                keywords,
                author,
                scripts : typeof scripts === 'string' ? JSON.parse(scripts) : scripts,
                icon: newIcon || (req.body.removeIcon === 'true' ? null : existing.icon),
                user_name,
            });

            return res.status(200).json({ message: "Meta updated successfully", data: existing });
        } catch (error) {
            console.error("Meta PUT error:", error);
            return res.status(500).json({ message: "Server error", error: error.message });
        }
    });
});




// === GET: Get Meta for User ===
MetaDetailRoute.get("/:user_id", async (req, res) => {
    try {
        const data = await metaDetails.findOne({ where: { user_id: req.params.user_id } });
        if (!data) return res.json({ isError: true, message: "Not found" });

        return res.json({ isError: false, data });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
});

module.exports = MetaDetailRoute;
