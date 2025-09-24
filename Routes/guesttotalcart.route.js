const express = require("express");
const GuestTotalRoute = express.Router();
const { GuestCartTotal } = require("../models"); // adjust the path as needed

// POST: Create or Update GST by user_id
GuestTotalRoute.post("/", async (req, res) => {
    try {
        const { user_id, user_name, totalminimum } = req.body;

        if (!user_id || totalminimum == null) {
            return res.status(400).json({ message: "user_id and guest are required" });
        }

        // Check if a GST record already exists for the user
        const existing = await GuestCartTotal.findOne({ where: { user_id } });

        if (existing) {
            // Update GST if it exists
            await GuestCartTotal.update({ totalminimum, user_name }, { where: { user_id } });
            return res.status(200).json({ message: "Guest Value updated successfully" });
        } else {
            // Create new GST entry
            await GuestCartTotal.create({ user_id, user_name, totalminimum });
            return res.status(201).json({ message: "Guest Value created successfully" });
        }
    } catch (error) {
        console.error("Guest create/update error:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});


// GET: Retrieve GST details by user_id
GuestTotalRoute.get("/:user_id", async (req, res) => {
    try {
        const { user_id } = req.params;

        if (!user_id) {
            return res.status(400).json({ message: "user_id is required" });
        }

        const gstData = await GuestCartTotal.findOne({ where: { user_id } });

        if (!gstData) {
            return res.status(404).json({ message: "Guest record not found" });
        }

        return res.status(200).json(gstData);
    } catch (error) {
        console.error("GST fetch error:", error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});


module.exports = GuestTotalRoute;
