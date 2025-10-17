const { sequelize, PaymentSetting } = require("../models");
const express = require("express")
const PaymentSettingRoute = express.Router();


PaymentSettingRoute.post("/", async (req, res) => {
    try {
        const { button, button_id, main_id, main_name } = req.body;

        const validIds = ["manualpay", "payondelivery", "paynow"];
        if (!validIds.includes(button_id)) {
            return res.status(400).json({
                isError: true,
                message: "Invalid button_id. Allowed: manualpay, payondelivery, paynow",
            });
        }

        const [data, created] = await PaymentSetting.findOrCreate({
            where: { button_id, main_id },
            defaults: {
                button,
                main_id,
                main_name,
                default: button_id === "paynow" || button_id === "payondelivery" // ✅ Set both as default
            }
        });

        res.status(200).json({
            isError: false,
            created,
            data,
        });
    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message
        });
    }
});


PaymentSettingRoute.post("/api/update-cart-buttons", async (req, res) => {
  const { updates } = req.body;

  try {
    for (const update of updates) {
      const { id, button, default: isDefault } = update;
      await PaymentSetting.update(
        { ...(button !== undefined && { button }), default: isDefault },
        { where: { id } }
      );
    }

    res.json({ isError: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ isError: true, message: err.message });
  }
});


PaymentSettingRoute.get("/:id", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await PaymentSetting.findAll({where:{ main_id: req.params.id} })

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

PaymentSettingRoute.get("/", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await PaymentSetting.findOne()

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




PaymentSettingRoute.get("/single/:id", async (req, res) => {
    try {
        const cartsingle = await PaymentSetting.findOne({ where: { id: req.params.id } });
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


PaymentSettingRoute.put("/:id", async (req, res) => {
    try {
        let pincodeId = req.params.id; // renamed for clarity
        let updatedFields = req.body; // assuming the updated fields are sent in the request body

        // Find the pincode by ID
        let pincode = await PaymentSetting.findOne({ where: { id: pincodeId } });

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

PaymentSettingRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await PaymentSetting.destroy({ where: { product_sku: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "cart not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await PaymentSetting.findAll();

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

PaymentSettingRoute.delete('/deleteall/:user_id', async (req, res) => {
    const { user_id } = req.params;

    try {
        const deletedCount = await PaymentSetting.destroy({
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

module.exports = PaymentSettingRoute


