const express = require('express');
const VariableProductRoute = express.Router();
const { VariableProduct,Slider,NewArrivals } = require('../models');
require('dotenv').config();

VariableProductRoute.post("/:id", async (req, res) => {
    const { title, image, gallery, product_type,  typeofsimple,  stock,specifications,key_features ,user_id,user_name,
         description, short_description, category,  weight, length, width, height, status,attribute,variation,delivery_days,categorytype } = req.body;
    const userId = req.params.id;

    if (userId === process.env.PARAMS) {
        // const imageJSON = typeof image === 'string' ? JSON.parse(image) : image;
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        const attributeJSON = typeof attribute === 'string' ? JSON.parse(attribute) : attribute;
        const variationJSON = typeof variation === 'string' ? JSON.parse(variation) : variation;
        try {
            // Check if SKU_NO is unique
            // const existingEquipment = await VariableProduct.findOne({ where: { sku } });

            // if (existingEquipment) {
            //     return res.status(400).send({ message: "This SKU_NO is already in use." });
            // }

            // If SKU_NO is unique, create new equipment
            const new_equipment = await VariableProduct.create({
                title, image, gallery: galleryJSON, product_type,  typeofsimple,  stock,specifications,key_features ,user_id,user_name,
                 description, short_description, category, weight, length, width, height, status,delivery_days,
                attribute:attributeJSON,variation:variationJSON,categorytype
            });


            return res.status(200).send({ message: "VariableProduct created successfully", new_equipment });

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        return res.status(500).send({ message: "Error occurred, unauthorized request" });
    }
});

VariableProductRoute.put("/:id", async (req, res) => {
    const {
        title, image, gallery, product_type, typeofsimple, stock,
        description, short_description, category, weight, length, user_id, user_name,
        width, height, status, attribute, variation, delivery_days, specifications, key_features,categorytype
    } = req.body;

    const userId = req.params.id;

    try {
        // Parse fields if they're strings (from formData or frontend)
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        const attributeJSON = typeof attribute === 'string' ? JSON.parse(attribute) : attribute;
        const variationJSON = typeof variation === 'string' ? JSON.parse(variation) : variation;

        // Find the existing product
        const existingProduct = await VariableProduct.findOne({ where: { product_id: userId } });

        if (!existingProduct) {
            return res.status(404).send({ message: "VariableProduct not found" });
        }

        // Update the fields
        await existingProduct.update({
            title, image, gallery: galleryJSON, product_type, typeofsimple, stock,
            description, short_description, category, weight, length, width, height,
            status, delivery_days, attribute: attributeJSON, variation: variationJSON,
            specifications, key_features, user_id, user_name,categorytype
        });

        const updatedProduct = existingProduct.toJSON();

        // ✅ Update in Slider
        const sliders = await Slider.findAll();
        for (const slider of sliders) {
            try {
                let parsedProduct = slider.product;

                if (typeof parsedProduct === "string") {
                    parsedProduct = JSON.parse(parsedProduct);
                    if (typeof parsedProduct === "string") {
                        parsedProduct = JSON.parse(parsedProduct);
                    }
                }

                if (parsedProduct?.product_id === userId) {
                    slider.product = ({ ...parsedProduct, ...updatedProduct }); // merge and save
                    await slider.save();
                    console.log("✔ Updated Slider:", slider.id);
                }
            } catch (err) {
                console.warn("❌ Error updating Slider:", slider.id, err.message);
            }
        }

        // ✅ Update in NewArrivals
        const arrivals = await NewArrivals.findAll();
        for (const arrival of arrivals) {
            try {
                let parsedArray = arrival.product;

                if (typeof parsedArray === "string") {
                    parsedArray = JSON.parse(parsedArray);
                    if (typeof parsedArray === "string") {
                        parsedArray = JSON.parse(parsedArray);
                    }
                }

                if (Array.isArray(parsedArray)) {
                    let changed = false;

                    const updatedArray = parsedArray.map(p => {
                        if (p.product_id === userId) {
                            changed = true;
                            return { ...p, ...updatedProduct };
                        }
                        return p;
                    });

                    if (changed) {
                        arrival.product = (updatedArray);
                        await arrival.save();
                        console.log("✔ Updated NewArrivals:", arrival.id);
                    }
                }
            } catch (err) {
                console.warn("❌ Error updating NewArrivals:", arrival.id, err.message);
            }
        }

        return res.status(200).send({ message: "VariableProduct updated successfully", updated: updatedProduct });

    } catch (error) {
        console.error("Update error:", error);
        return res.status(500).send({ message: "Error occurred while updating", error });
    }
});


VariableProductRoute.get('/allproducts', async (req, res) => {
    try {

        const allequipment = await VariableProduct.findAll({})
        return res.status(200).send(allequipment);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

VariableProductRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allequipment = await VariableProduct.findAll({})
            return res.status(200).send(allequipment);
        } else {
            const Equipment = await VariableProduct.findOne({ where: { id: userId } })
            return res.status(200).send(Equipment);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

VariableProductRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allequipment = await VariableProduct.findAll({})
            return res.status(200).send(allequipment);
        } else {
            const Equipment = await VariableProduct.findOne({ where: { id: userId } })
            return res.status(200).send(Equipment);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


VariableProductRoute.put('/change/:id', async (req, res) => {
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
        const [affectedRows] = await VariableProduct.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedEquipment = await VariableProduct.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'VariableProduct updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'VariableProduct not found or no change in data'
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

VariableProductRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const Equipment = await VariableProduct.findByPk(userId);

        if (!Equipment) {
            return res.status(404).json({
                isError: true,
                message: 'Equipment not found',
            });
        }

        // Delete user from database
        await Equipment.destroy();

        // Get the remaining users
        const remainingEquipment = await VariableProduct.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'VariableProduct deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = VariableProductRoute;