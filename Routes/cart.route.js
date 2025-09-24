const { sequelize, cart } = require("../models");
const express = require("express")
const CartRoute = express.Router();


CartRoute.post("/", async (req, res) => {
    try {
        const {
            product_id, product_sku, product_name, product_price, product_saleprice,
            product_stockstatus, product_status, product_image, product_gallery, typeofsimple,
            product_type, download_limit, download_expiry, description, short_description,
            category, downloadable_files, weight, width, height,
            user_id, user_name, main_id, main_name, variation_attributes, delivery_days
        } = req.body;

        // Check if the product already exists in cart for the user
        const existingCartItem = await cart.findOne({
            where: {
                user_id,
                product_sku,
                variation_attributes: (variation_attributes || {})
            }
        });

        if (existingCartItem) {
            return res.status(400).json({
                isError: true,
                msg: "Product already in cart"
            });
        }


        const data = await cart.create({
            product_id, product_sku, product_name, product_price, product_saleprice,
            product_stockstatus, product_status, product_image, product_gallery, typeofsimple,
            product_type, download_limit, download_expiry, description, short_description,
            category, downloadable_files, weight, width, height,
            user_id, user_name, main_id, main_name, variation_attributes, delivery_days
        });

        res.status(200).json({
            isError: false,
            data,
        });
    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message
        });
    }
});

CartRoute.get("/:id", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await cart.findAll({where:{ user_id: req.params.id} })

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

CartRoute.get("/", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await cart.findOne()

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




CartRoute.get("/single/:id", async (req, res) => {
    try {
        const cartsingle = await cart.findOne({ where: { id: req.params.id } });
        return res.status(200).json({
            isError: false,
            cart,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})


CartRoute.put("/:id", async (req, res) => {
    try {
        let pincodeId = req.params.id; // renamed for clarity
        let updatedFields = req.body; // assuming the updated fields are sent in the request body

        // Find the pincode by ID
        let pincode = await cart.findOne({ where: { id: pincodeId } });

        if (!pincode) {
            return res.status(404).json({
                isError: true,
                msg: "cart not found"
            });
        }

        // Update the pincode fields
        await pincode.update(updatedFields);

        return res.status(200).json({
            pincode,
            msg: "cart is updated successfully"
        });
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error: error.message // Return error message
        });
    }
});




CartRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await cart.destroy({ where: { product_sku: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "cart not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await cart.findAll();

        return res.status(200).send({
            msg: "cart deleted successfully",
            remainingProducts
        });
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error: error.message // Return error message
        });
    }
});

CartRoute.delete('/deleteall/:user_id', async (req, res) => {
    const { user_id } = req.params;

    try {
        const deletedCount = await cart.destroy({
            where: {
                user_id: user_id
            }
        });

        if (deletedCount === 0) {
            return res.status(404).json({
                isError: true,
                message: 'No cart items found for this user.',
            });
        }

        return res.status(200).json({
            isError: false,
            message: 'All cart items deleted successfully.',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = CartRoute


