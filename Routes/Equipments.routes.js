const express = require('express');
const EquipmentRoute = express.Router();
const { equipmentdetails } = require('../models');
require('dotenv').config();

EquipmentRoute.post("/:id", async (req, res) => {
    const { equipment_name, description, product_image, product_gallery, category, regular_price, sale_price, attribute, variation,
        SKU_NO, total_stock, stock_avornot, remaining_stock, status } = req.body;
    const userId = req.params.id;
    console.log(req.body)
    if (userId === process.env.PARAMS) {
        const product_galleryJSON = typeof product_gallery === 'string' ? JSON.parse(product_gallery) : product_gallery;
        const attributeJSON = typeof attribute === 'string' ? JSON.parse(attribute) : attribute;
        const variationJSON = typeof variation === 'string' ? JSON.parse(variation) : variation;
        try {
            // Check if SKU_NO is unique
            const existingEquipment = await equipmentdetails.findOne({ where: { SKU_NO } });

            if (existingEquipment) {
                return res.status(400).send({ message: "This SKU_NO is already in use." });
            }

            // If SKU_NO is unique, create new equipment
            const new_equipment = await equipmentdetails.create({
                equipment_name, description, product_image, product_gallery: product_galleryJSON, category, regular_price, sale_price,
                attribute: attributeJSON, variation: variationJSON,
                SKU_NO, total_stock, stock_avornot, remaining_stock: total_stock, status
            });


            return res.status(200).send({ message: "Equipment created successfully", new_equipment });

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        return res.status(500).send({ message: "Error occurred, unauthorized request" });
    }
});

EquipmentRoute.get('/allproducts', async (req, res) => {
    try {

        const allequipment = await equipmentdetails.findAll({})
        return res.status(200).send(allequipment);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

EquipmentRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allequipment = await equipmentdetails.findAll({})
            return res.status(200).send(allequipment);
        } else {
            const Equipment = await equipmentdetails.findOne({ where: { id: userId } })
            return res.status(200).send(Equipment);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


EquipmentRoute.put('/change/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body
        if (updateData.product_gallery) {
            updateData.product_gallery = typeof updateData.product_gallery === 'string' ? JSON.parse(updateData.product_gallery) : updateData.product_gallery;

        }

        if (updateData.attribute) {
            updateData.attribute = typeof updateData.attribute === 'string' ? JSON.parse(updateData.attribute) : updateData.attribute;

        }

        if (updateData.variation) {
            updateData.variation = typeof updateData.variation === 'string' ? JSON.parse(updateData.variation) : updateData.sports_offered;

        }

        // Update the user based on phone number (or other unique identifier)
        const [affectedRows] = await equipmentdetails.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedEquipment = await equipmentdetails.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'Equipment updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'Equipment not found or no change in data'
            });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({
            message: "Error occurred",
            error
        });
    }
});

EquipmentRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const Equipment = await equipmentdetails.findByPk(userId);

        if (!Equipment) {
            return res.status(404).json({
                isError: true,
                message: 'Equipment not found',
            });
        }

        // Delete user from database
        await Equipment.destroy();

        // Get the remaining users
        const remainingEquipment = await equipmentdetails.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'Equipment deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = EquipmentRoute;