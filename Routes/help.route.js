const { sequelize, Help } = require("../models");
const express = require("express")
const HelpRoute = express.Router();


HelpRoute.post("/", async (req, res) => {
    try {
        // Check if a delivery price already exists

        const { mobile, whatsapp_number, chatus, status,user_id,user_name } = req.body;

        // Create a new delivery price if none exists
        const data = await Help.create({
            mobile, whatsapp_number, chatus,status,user_id,user_name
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


HelpRoute.get("/:id", async (req, res) => {
    try {
        // let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await Help.findOne({where:{user_id:req.params.id}})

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

HelpRoute.get("/single/:id",async(req,res)=>{
    try {
        const help=await Help.findOne({where:{user_id:req.params.id}});
        return res.status(200).json({
            isError:false,
            help,
        })
    } catch (error) {
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})


HelpRoute.put("/:id", async (req, res) => {
    try {
        let pincodeId = req.params.id; // renamed for clarity
        let updatedFields = req.body; // assuming the updated fields are sent in the request body

        // Find the pincode by ID
        let pincode = await Help.findOne({ where: { user_id: pincodeId } });
        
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




HelpRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await Help.destroy({ where: { id: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "Product not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await Help.findAll();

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

module.exports=HelpRoute


