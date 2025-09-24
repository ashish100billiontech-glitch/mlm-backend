const express = require('express');
const AffiliateProductRoute = express.Router();
const { AffiliateProduct } = require('../models');
require('dotenv').config();

AffiliateProductRoute.post("/:id", async (req, res) => {
    const { title, image, gallery, product_type, sku, originalPrice, discountPrice, stock, user_id,user_name,
        totalStock, description, short_description, category, delivery_days, weight, length, width, height, status, product_url, button_text,
    specifications,key_features,categorytype  } = req.body;
    const userId = req.params.id;
    console.log(req.body)
    if (userId === process.env.PARAMS) {
        // const imageJSON = typeof image === 'string' ? JSON.parse(image) : image;
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        // const downloadableFilesJSON = typeof downloadable_files === 'string' ? JSON.parse(downloadable_files) : downloadable_files;
        try {
            // Check if SKU_NO is unique
            const existingEquipment = await AffiliateProduct.findOne({ where: { sku } });

            if (existingEquipment) {
                return res.status(400).send({ message: "This SKU_NO is already in use." });
            }

            // If SKU_NO is unique, create new equipment
            const new_equipment = await AffiliateProduct.create({
                title, image, gallery: galleryJSON, product_type, sku, originalPrice, discountPrice, stock, user_id,user_name,
                totalStock,  description, short_description, category, delivery_days, weight, length, width, height, status,
                product_url, button_text ,specifications,key_features ,categorytype
            });


            return res.status(200).send({ message: "AffiliateProduct created successfully", new_equipment });

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        return res.status(500).send({ message: "Error occurred, unauthorized request" });
    }
});

AffiliateProductRoute.put("/:id", async (req, res) => {
    const {
        title, image, gallery, product_type, sku, originalPrice, discountPrice, stock,specifications,key_features , user_id,user_name,
        totalStock, description, short_description, category, delivery_days, weight, length, width, height, status, product_url, button_text,categorytype
    } = req.body;

    const userId = req.params.id;

    try {
        // Parse fields if they're strings (from formData or frontend)
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;

        // Find the existing product
        const existingProduct = await AffiliateProduct.findOne({ where: { product_id: userId } });

        if (!existingProduct) {
            return res.status(404).send({ message: "Affiliate not found" });
        }

        // Update the fields
        await existingProduct.update({
            title, image, gallery:galleryJSON, product_type, sku, originalPrice, discountPrice, stock,specifications,key_features , user_id,user_name,
            totalStock, description, short_description, category, delivery_days, weight, length, width, height, status, product_url, button_text,categorytype
        });

        return res.status(200).send({ message: "Affiliate updated successfully", updated: existingProduct });

    } catch (error) {
        console.error("Update error:", error);
        return res.status(500).send({ message: "Error occurred while updating", error });
    }
});

AffiliateProductRoute.get('/allproducts', async (req, res) => {
    try {

        const allequipment = await AffiliateProduct.findAll({})
        return res.status(200).send(allequipment);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

AffiliateProductRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allequipment = await AffiliateProduct.findAll({})
            return res.status(200).send(allequipment);
        } else {
            const Equipment = await AffiliateProduct.findOne({ where: { id: userId } })
            return res.status(200).send(Equipment);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


AffiliateProductRoute.put('/change/:id', async (req, res) => {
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
        const [affectedRows] = await AffiliateProduct.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedEquipment = await AffiliateProduct.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'AffiliateProduct updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'AffiliateProduct not found or no change in data'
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

AffiliateProductRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const Equipment = await AffiliateProduct.findByPk(userId);

        if (!Equipment) {
            return res.status(404).json({
                isError: true,
                message: 'Equipment not found',
            });
        }

        // Delete user from database
        await Equipment.destroy();

        // Get the remaining users
        const remainingEquipment = await AffiliateProduct.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'AffiliateProduct deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = AffiliateProductRoute;