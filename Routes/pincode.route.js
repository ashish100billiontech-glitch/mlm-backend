const { sequelize, pincodes } = require("../models");
const express = require("express")
const PincodeRoute = express.Router();


PincodeRoute.post("/", async (req, res) => {
    try {
        const { pincode, status, user_id, user_name } = req.body

        const data = await pincodes.create({
            pincode, status, user_id, user_name

        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})

PincodeRoute.patch("/status/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const record = await pincodes.findByPk(id);
        if (!record) {
            return res.status(404).json({ isError: true, message: "Pincode not found" });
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


PincodeRoute.get("/", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await pincodes.findAll()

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

PincodeRoute.get("/admin/:id", async (req, res) => {
    try {
        const pincodesData = await pincodes.findAll({ where: { user_id: req.params.id } });
        return res.status(200).json({
            isError: false,
            pincodesData,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error:error.message,
        })
    }
})


PincodeRoute.get("/getall/:id", async (req, res) => {
    try {
        const pincodesData = await pincodes.findAll({ where: { user_id: req.params.id } });
        return res.status(200).json({
            isError: false,
            pincodesData,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error:error.message,
        })
    }
})

PincodeRoute.get("/single/:id", async (req, res) => {
    try {
        const pincodesingle = await pincodes.findOne({ where: { id: req.params.id } });
        return res.status(200).json({
            isError: false,
            pincodesingle,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})


PincodeRoute.put("/:id", async (req, res) => {
    try {
        let pincodeId = req.params.id; // renamed for clarity
        let updatedFields = req.body; // assuming the updated fields are sent in the request body

        // Find the pincode by ID
        let pincode = await pincodes.findOne({ where: { id: pincodeId } });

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




PincodeRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await pincodes.destroy({ where: { id: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "Product not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await pincodes.findAll();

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

module.exports = PincodeRoute


