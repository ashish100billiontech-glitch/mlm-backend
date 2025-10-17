const { sequelize, delivery } = require("../models");
const express = require("express")
const DeliveryRoute = express.Router();


DeliveryRoute.post("/", async (req, res) => {
    try {
        // Check if a delivery price already exists
        const existingDelivery = await delivery.findOne({});
        
        if (existingDelivery) {
            return res.status(400).json({
                isError: true,
                message: "A delivery price already exists. You cannot add another one.",
            });
        }

        const { delivery_price, status } = req.body;

        // Create a new delivery price if none exists
        const data = await delivery.create({
            delivery_price,
            status
        });

        res.status(200).json({
            isError: false,
            data,
        });
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        });
    }
});


DeliveryRoute.get("/", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await delivery.findOne()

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

DeliveryRoute.get("/single/:id",async(req,res)=>{
    try {
        const deliverysingle=await delivery.findOne({where:{id:req.params.id}});
        return res.status(200).json({
            isError:false,
            deliverysingle,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})


DeliveryRoute.put("/:id", async (req, res) => {
    try {
        let pincodeId = req.params.id; // renamed for clarity
        let updatedFields = req.body; // assuming the updated fields are sent in the request body

        // Find the pincode by ID
        let pincode = await delivery.findOne({ where: { id: pincodeId } });
        
        if (!pincode) {
            return res.status(404).json({
                isError: true,
                msg: "Pincode not found"
            });
        }
        
        // Update the pincode fields
        await pincode.update(updatedFields);

        return res.status(200).json({
            pincode,
            msg: "Pincode is updated successfully"
        });
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error: error.message // Return error message
        });
    }
});




DeliveryRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await delivery.destroy({ where: { id: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "Product not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await delivery.findAll();

        return res.status(200).send({
            msg: "Product deleted successfully",
            remainingProducts
        });
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error: error.message // Return error message
        });
    }
});

module.exports=DeliveryRoute


