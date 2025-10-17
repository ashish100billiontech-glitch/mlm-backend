const { Op } = require("sequelize");
const { sequelize, FreedeliveryPrice } = require("../models");
const express = require("express")
const FreeDeliveryRoute = express.Router();


FreeDeliveryRoute.post("/", async (req, res) => {
    try {
        const { min_kilometer, max_kilometer, freedelivery_price, status, user_id, user_name } = req.body;

        // Convert input values to numbers for safe comparison
        const min = parseFloat(min_kilometer);
        const max = parseFloat(max_kilometer);

        // Check for overlapping ranges
        const existing = await FreedeliveryPrice.findOne({
            where: {
                user_id,
                // [Op.or]: [
                //     {
                //         min_kilometer: { [Op.lt]: max },
                //         max_kilometer: { [Op.gt]: min }
                //     }
                // ]
            }

        });

        // if (existing) {
        //     return res.status(400).json({
        //         isError: true,
        //         message: `Range between ${existing.min_kilometer}km to ${existing.max_kilometer}km already exists.`,
        //     });
        // }

        // Proceed to create if no overlap
        const data = await FreedeliveryPrice.create({
            min_kilometer,
            max_kilometer,
            freedelivery_price,
            status,
            user_id, user_name
        });

        res.status(200).json({
            isError: false,
            data,
        });

    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message || "Something went wrong",
        });
    }
});


// Fetch all by user_id
FreeDeliveryRoute.get("/:user_id", async (req, res) => {
    try {
        const data = await FreedeliveryPrice.findAll({
            where: { user_id: req.params.user_id },
            order: [["min_kilometer", "ASC"]],
        });
        res.status(200).json({ isError: false, data });
    } catch (error) {
        res.status(500).json({ isError: true, error: error.message });
    }
});

// Update a range
FreeDeliveryRoute.put("/:id", async (req, res) => {
    try {
        const updated = await FreedeliveryPrice.update(req.body, {
            where: { id: req.params.id },
        });
        res.status(200).json({ isError: false, updated });
    } catch (error) {
        res.status(400).json({ isError: true, error: error.message });
    }
});

// Delete a range
FreeDeliveryRoute.delete("/:id", async (req, res) => {
    try {
        await FreedeliveryPrice.destroy({ where: { id: req.params.id } });
        res.status(200).json({ isError: false, message: "Deleted" });
    } catch (error) {
        res.status(500).json({ isError: true, error: error.message });
    }
});


FreeDeliveryRoute.get("/single/:id", async (req, res) => {
    try {
        const deliverysingle = await FreedeliveryPrice.findOne({ where: { id: req.params.id } });
        return res.status(200).json({
            isError: false,
            deliverysingle,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})









module.exports = FreeDeliveryRoute


