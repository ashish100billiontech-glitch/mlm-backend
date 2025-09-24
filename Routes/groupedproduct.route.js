const express = require('express');
const GroupedProductRoute = express.Router();
const { GroupedProduct, SimpleProduct, VariableProduct, AffiliateProduct } = require('../models');
require('dotenv').config();

GroupedProductRoute.post("/:id", async (req, res) => {
    const { title, image, gallery, product_type, sku, originalPrice, discountPrice, stock, specifications, key_features,user_id,user_name,
        totalStock, description, short_description, grouped_product, category, delivery_days, weight, length, width, height, status,categorytype } = req.body;
    const userId = req.params.id;
    console.log(req.body)
    if (userId === process.env.PARAMS) {
        // const imageJSON = typeof image === 'string' ? JSON.parse(image) : image;
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        const grouped_productJSON = typeof grouped_product === 'string' ? JSON.parse(grouped_product) : grouped_product;
        try {
            // Check if SKU_NO is unique
            const existingEquipment = await GroupedProduct.findOne({ where: { sku } });

            if (existingEquipment) {
                return res.status(400).send({ message: "This SKU_NO is already in use." });
            }

            // If SKU_NO is unique, create new equipment
            const new_equipment = await GroupedProduct.create({
                title, image, gallery: galleryJSON, product_type, sku, originalPrice, discountPrice, stock, specifications, key_features,user_id,user_name,
                totalStock, description, short_description, category, delivery_days, weight, length, width, height, status,
                grouped_product: grouped_productJSON,categorytype
            });


            return res.status(200).send({ message: "GroupedProduct created successfully", new_equipment });

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        return res.status(500).send({ message: "Error occurred, unauthorized request" });
    }
});

GroupedProductRoute.put("/:id", async (req, res) => {
    const {
        title, image, gallery, product_type, sku, originalPrice, discountPrice, stock,specifications,key_features,user_id,user_name,
        totalStock, description, short_description, grouped_product, category, delivery_days, weight, length, width, height, status,categorytype
    } = req.body;

    const userId = req.params.id;

    try {
        // Parse fields if they're strings (from formData or frontend)
        const galleryJSON = typeof gallery === 'string' ? JSON.parse(gallery) : gallery;
        const grouped_productJSON = typeof grouped_product === 'string' ? JSON.parse(grouped_product) : grouped_product;
        // Find the existing product
        const existingProduct = await GroupedProduct.findOne({ where: { product_id: userId } });

        if (!existingProduct) {
            return res.status(404).send({ message: "GroupedProduct not found" });
        }

        // Update the fields
        await existingProduct.update({
            title, image, gallery: galleryJSON, product_type, sku, originalPrice, discountPrice, stock,specifications,key_features,
            totalStock, description, short_description, category, delivery_days, weight, length, width, height, status,user_id,user_name,
            grouped_product: grouped_productJSON,categorytype
        });

        return res.status(200).send({ message: "GroupedProduct updated successfully", updated: existingProduct });

    } catch (error) {
        console.error("Update error:", error);
        return res.status(500).send({ message: "Error occurred while updating", error });
    }
});


GroupedProductRoute.get('/allproducts', async (req, res) => {
    try {
        const allequipment = await GroupedProduct.findAll({})
        return res.status(200).send(allequipment);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

GroupedProductRoute.get('/single/:product_id', async (req, res) => {
    const { product_id } = req.params;
    const models = [SimpleProduct, AffiliateProduct, VariableProduct, GroupedProduct];
    try {
        for (const model of models) {
            const product = await model.findOne({ where: { product_id } });
            if (product) {
                return res.status(200).json(product);
            }
        }
        return res.status(404).json({ message: "Product not found in any model." });
    } catch (error) {
        console.error("Error fetching product:", error);
        return res.status(500).json({ message: "Server error", error });
    }
});


GroupedProductRoute.put('/update/:product_id', async (req, res) => {
    const { product_id } = req.params;
    const updatedFields = req.body;
    const models = [SimpleProduct, AffiliateProduct, VariableProduct, GroupedProduct];

    try {
        for (const model of models) {
            const product = await model.findOne({ where: { product_id } });

            if (product) {
                await product.update(updatedFields);

                return res.status(200).json({
                    message: "Product updated successfully",
                    updatedProduct: product
                });
            }
        }

        return res.status(404).json({ message: "Product not found in any model." });

    } catch (error) {
        console.error("Update error:", error);
        return res.status(500).json({ message: "Server error", error });
    }
});



GroupedProductRoute.put('/toggle-status/:product_id', async (req, res) => {
    const { product_id } = req.params;
    const models = [SimpleProduct, AffiliateProduct, VariableProduct, GroupedProduct];

    try {
        for (const model of models) {
            const product = await model.findOne({ where: { product_id } });

            if (product) {
                const newStatus = product.status === 'Active' ? 'Inactive' : 'Active';
                product.status = newStatus;
                await product.save();

                return res.status(200).json({
                    message: `Status updated to ${newStatus}`,
                    updatedProduct: product
                });
            }
        }

        return res.status(404).json({ message: "Product not found in any model." });

    } catch (error) {
        return res.status(500).json({ message: "Server error", error });
    }
});



// GroupedProductRoute.get('/search-all-products', async (req, res) => {
//     try {
//         const [simple, affiliate, variable, grouped] = await Promise.all([
//             SimpleProduct.findAll(),
//             AffiliateProduct.findAll(),
//             VariableProduct.findAll(),
//             GroupedProduct.findAll()
//         ]);
//         const allProducts = [...simple, ...affiliate, ...variable, ...grouped];
//         return res.status(200).send(allProducts);
//     } catch (error) {
//         return res.status(500).send({ message: "Error occurred", error });
//     }
// });

GroupedProductRoute.get('/search-all-products/:user_id', async (req, res) => {
    const { user_id } = req.params;

    try {
        const [simple, affiliate, variable, grouped] = await Promise.all([
            SimpleProduct.findAll({ where: { user_id } }),
            AffiliateProduct.findAll({ where: { user_id } }),
            VariableProduct.findAll({ where: { user_id } }),
            GroupedProduct.findAll({ where: { user_id } })
        ]);

        const allProducts = [...simple, ...affiliate, ...variable, ...grouped];
        return res.status(200).send(allProducts);
    } catch (error) {
        return res.status(500).send({ message: "Error occurred", error });
    }
});


GroupedProductRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allequipment = await GroupedProduct.findAll({})
            return res.status(200).send(allequipment);
        } else {
            const Equipment = await GroupedProduct.findOne({ where: { id: userId } })
            return res.status(200).send(Equipment);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


GroupedProductRoute.put('/change/:id', async (req, res) => {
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
        const [affectedRows] = await GroupedProduct.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedEquipment = await GroupedProduct.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'GroupedProduct updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'GroupedProduct not found or no change in data'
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

GroupedProductRoute.delete('/:product_id', async (req, res) => {
    const { product_id } = req.params;
    const models = [SimpleProduct, AffiliateProduct, VariableProduct, GroupedProduct];

    try {
        for (const model of models) {
            const product = await model.findOne({ where: { product_id } });

            if (product) {
                await product.destroy();
                return res.status(200).json({
                    isError: false,
                    message: `Product with product_id '${product_id}' deleted successfully`,
                });
            }
        }

        return res.status(404).json({
            isError: true,
            message: `Product with product_id '${product_id}' not found in any model.`,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            message: 'Internal server error',
            error,
        });
    }
});


module.exports = GroupedProductRoute;