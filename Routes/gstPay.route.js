const express = require("express");
const GstPayRoute = express.Router();
const {GstPay} = require("../models"); // adjust the path as needed

// POST: Create or Update GST by user_id
GstPayRoute.post("/", async (req, res) => {
    try {
        const { user_id, user_name, gstPercent } = req.body;

        if (!user_id || gstPercent == null) {
            return res.status(400).json({ message: "user_id and gstPercent are required" });
        }

        // Check if a GST record already exists for the user
        const existing = await GstPay.findOne({ where: { user_id } });

        if (existing) {
            // Update GST if it exists
            await GstPay.update({ gstPercent, user_name }, { where: { user_id } });
            return res.status(200).json({ message: "GST updated successfully" });
        } else {
            // Create new GST entry
            await GstPay.create({ user_id, user_name, gstPercent });
            return res.status(201).json({ message: "GST created successfully" });
        }
    } catch (error) {
        console.error("GST create/update error:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});

// GET: Retrieve GST details by user_id
GstPayRoute.get("/:user_id", async (req, res) => {
    try {
        const { user_id } = req.params;

        if (!user_id) {
            return res.status(400).json({ message: "user_id is required" });
        }

        const gstData = await GstPay.findOne({ where: { user_id } });

        if (!gstData) {
            return res.status(404).json({ message: "GST record not found" });
        }

        return res.status(200).json(gstData);
    } catch (error) {
        console.error("GST fetch error:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});


module.exports = GstPayRoute;
