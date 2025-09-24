const express = require('express');
const SimpleProductRoute = express.Router();
const { SimpleProduct,VariableProduct,AffiliateProduct,Slider, NewArrivals } = require('../models');
require('dotenv').config();

SimpleProductRoute.post("/:id", async (req, res) => {
    const { title, image, gallery, product_type, sku, typeofsimple, originalPrice, discountPrice, stock,specifications,key_features ,
        totalStock, download_limit, download_expiry, description, short_description, category, downloadable_files, weight, length, width, delivery_days, height, status,user_id,user_name,categorytype } = req.body;
    const userId = req.params.id;
    console.log(req.body)
    if (userId === process.env.PARAMS) {
        // const imageJSON = typeof image === 'string' ? JSON.parse(image) : image;
        
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        const downloadableFilesJSON = typeof downloadable_files === 'string' ? JSON.parse(downloadable_files) : downloadable_files;
        try {
            // Check if SKU_NO is unique
            const existingEquipment = await SimpleProduct.findOne({ where: { sku } });

            if (existingEquipment) {
                return res.status(400).send({ message: "This SKU_NO is already in use." });
            }

            // If SKU_NO is unique, create new equipment
            const new_equipment = await SimpleProduct.create({
                title, image, gallery:galleryJSON, product_type, sku, typeofsimple, originalPrice, discountPrice, stock,specifications,key_features,user_id,user_name,
                totalStock, download_limit, download_expiry, description, short_description, category, delivery_days, downloadable_files:downloadableFilesJSON, weight, length, width, height, status,categorytype
            });


            return res.status(200).send({ message: "SimpleProduct created successfully", new_equipment });

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        return res.status(500).send({ message: "Error occurred, unauthorized request" });
    }
});

SimpleProductRoute.put("/:id", async (req, res) => {
    const {
        title, image, gallery, product_type, sku, typeofsimple, originalPrice, discountPrice, stock,
        specifications, key_features, user_id, user_name, totalStock, download_limit, download_expiry,
        description, short_description, category, delivery_days, downloadable_files,
        weight, length, width, height, status, categorytype
    } = req.body;

    const userId = req.params.id;

    try {
        // Parse fields if sent as stringified JSON
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        const downloadableFilesJSON = typeof downloadable_files === 'string' ? JSON.parse(downloadable_files) : downloadable_files;

        // Find the existing product
        const existingProduct = await SimpleProduct.findOne({ where: { product_id: userId } });

        if (!existingProduct) {
            return res.status(404).send({ message: "SimpleProduct not found" });
        }

        // Update product
        await existingProduct.update({
            title, image, gallery: galleryJSON, product_type, sku, typeofsimple, originalPrice, discountPrice, stock,
            specifications, key_features, user_id, user_name, totalStock, download_limit, download_expiry,
            description, short_description, category, delivery_days, downloadable_files: downloadableFilesJSON,
            weight, length, width, height, status,categorytype
        });

        // Fetch the updated product as plain object
        const updatedProduct = existingProduct.toJSON(); // updated Sequelize instance

        // ✅ Update in Slider
        const sliders = await Slider.findAll();
        for (const slider of sliders) {
            try {
                let parsedProduct = slider.product;

                // Handle double-stringified data
                if (typeof parsedProduct === "string") {
                    parsedProduct = JSON.parse(parsedProduct);
                    if (typeof parsedProduct === "string") {
                        parsedProduct = JSON.parse(parsedProduct);
                    }
                }

                if (parsedProduct?.product_id === userId) {
                    slider.product = ({ ...parsedProduct, ...updatedProduct }); // single stringify only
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

                // Handle double-stringified data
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
                        arrival.product = (updatedArray); // single stringify only
                        await arrival.save();
                        console.log("✔ Updated NewArrivals:", arrival.id);
                    }
                }
            } catch (err) {
                console.warn("❌ Error updating NewArrivals:", arrival.id, err.message);
            }
        }



        return res.status(200).send({ message: "SimpleProduct updated successfully", updated: updatedProduct });

    } catch (error) {
        console.error("Update error:", error);
        return res.status(500).send({ message: "Error occurred while updating", error });
    }
});


SimpleProductRoute.get('/allproducts', async (req, res) => {
    try {

        const allequipment = await SimpleProduct.findAll({})
        return res.status(200).send(allequipment);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


// In a new route file or existing one
SimpleProductRoute.get('/search-all-products', async (req, res) => {
    try {
      const [simple, affiliate, variable] = await Promise.all([
        SimpleProduct.findAll(),
        AffiliateProduct.findAll(),
        VariableProduct.findAll()
      ]);
      const allProducts = [...simple, ...affiliate, ...variable];
      return res.status(200).send(allProducts);
    } catch (error) {
      return res.status(500).send({ message: "Error occurred", error });
    }
  });
  

SimpleProductRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allequipment = await SimpleProduct.findAll({})
            return res.status(200).send(allequipment);
        } else {
            const Equipment = await SimpleProduct.findOne({ where: { id: userId } })
            return res.status(200).send(Equipment);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


SimpleProductRoute.put('/change/:id', async (req, res) => {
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
        const [affectedRows] = await SimpleProduct.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedEquipment = await SimpleProduct.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'SimpleProduct updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'SimpleProduct not found or no change in data'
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

SimpleProductRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const Equipment = await SimpleProduct.findByPk(userId);

        if (!Equipment) {
            return res.status(404).json({
                isError: true,
                message: 'Equipment not found',
            });
        }

        // Delete user from database
        await Equipment.destroy();

        // Get the remaining users
        const remainingEquipment = await SimpleProduct.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'SimpleProduct deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = SimpleProductRoute;