const { sequelize, Units } = require("../models");
const express = require("express")
const UnitRoute = express.Router();
require("dotenv").config();


UnitRoute.post("/:id", async (req, res) => {
    try {
        // Check if a delivery price already exists
        const { name, slug, status,user_id,user_name } = req.body;

        if (req.params.id === process.env.PARAMS) {
            // Create a new delivery price if none exists
            const data = await Units.create({
                name, slug, status,user_id,user_name
            });

            res.status(200).json({
                isError: false,
                data,
            });
        }
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        });
    }
});


UnitRoute.get("/:id", async (req, res) => {
    try {
        
        const data = await Units.findAll({where:{user_id:req.params.id}})
        return res.status(200).json({
            isError: false,
            data,
        })
    
    } catch (error) {
        console.log(error)
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})

UnitRoute.get("/single/:id", async (req, res) => {
    try {
        const deliverysingle = await Units.findOne({ where: { id: req.params.id } });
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


UnitRoute.put("/:id", async (req, res) => {
    try {
        let pincodeId = req.params.id; // renamed for clarity
        let updatedFields = req.body; // assuming the updated fields are sent in the request body

        // Find the pincode by ID
        let pincode = await Units.findOne({ where: { id: pincodeId } });

        if (!pincode) {
            return res.status(404).json({
                isError: true,
                msg: "Units not found"
            });
        }

        // Update the pincode fields
        await pincode.update(updatedFields);

        return res.status(200).json({
            pincode,
            msg: "Units is updated successfully"
        });
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error: error.message // Return error message
        });
    }
});

UnitRoute.patch("/toggle/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const record = await Units.findByPk(id);
        if (!record) {
            return res.status(404).json({ isError: true, message: "Units not found" });
        }

        const newStatus = record.status === "Active" ? "Inactive" : "Active";

        await record.update({ status: newStatus });

        res.status(200).json({
            isError: false,
            message: `Status updated to ${newStatus}`,
            data: record,
        });
    } catch (error) {
        res.status(400).json({
            isError: true,
            message: "Failed to update status",
            error,
        });
    }
});


UnitRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await Units.destroy({ where: { id: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "Unit not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await Units.findAll();

        return res.status(200).send({
            msg: "Unit deleted successfully",
            remainingProducts
        });
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error: error.message // Return error message
        });
    }
});

module.exports = UnitRoute


