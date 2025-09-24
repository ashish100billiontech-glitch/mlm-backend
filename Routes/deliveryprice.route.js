const { Op } = require("sequelize");
const { sequelize, deliveryPrice } = require("../models");
const express = require("express")
const DeliveryPriceRoute = express.Router();


DeliveryPriceRoute.post("/", async (req, res) => {
    try {
        const { min_kilometer, max_kilometer, delivery_price, status,user_id,user_name } = req.body;

        // Convert input values to numbers for safe comparison
        const min = parseFloat(min_kilometer);
        const max = parseFloat(max_kilometer);

        // Check for overlapping ranges
        const existing = await deliveryPrice.findOne({
           where: {
    user_id,
    [Op.or]: [
        {
            min_kilometer: { [Op.lt]: max },
            max_kilometer: { [Op.gt]: min }
        }
    ]
}

        });

        if (existing) {
            return res.status(400).json({
                isError: true,
                message: `Range between ${existing.min_kilometer}km to ${existing.max_kilometer}km already exists.`,
            });
        }

        // Proceed to create if no overlap
        const data = await deliveryPrice.create({
            min_kilometer,
            max_kilometer,
            delivery_price,
            status,
			user_id,user_name
        });

        res.status(200).json({
            isError: false,
            data,
        });

    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message || "Something went wrong",
        });
    }
});


DeliveryPriceRoute.put("/:id", async (req, res) => {
    try {
        const id = req.params.id;
        const { min_kilometer, max_kilometer, delivery_price, status, user_id } = req.body;

        const min = parseFloat(min_kilometer);
        const max = parseFloat(max_kilometer);

        // Check for overlapping range, excluding current record
        const overlapping = await deliveryPrice.findOne({
            where: {
				user_id:user_id,
                id: { [Op.ne]: id },
                [Op.or]: [
                    {
                        min_kilometer: { [Op.lt]: max },
                        max_kilometer: { [Op.gt]: min }
                    }
                ]
            }
        });

        if (overlapping) {
            return res.status(400).json({
                isError: true,
                message: `Range between ${overlapping.min_kilometer}km to ${overlapping.max_kilometer}km already exists.`,
            });
        }

        // Update the record
        const [updated] = await deliveryPrice.update(
            {
                min_kilometer,
                max_kilometer,
                delivery_price,
                status
            },
            {
                where: { id }
            }
        );

        if (updated) {
            const updatedData = await deliveryPrice.findByPk(id);
            return res.status(200).json({
                isError: false,
                data: updatedData,
                message: "Delivery price updated successfully"
            });
        } else {
            return res.status(404).json({
                isError: true,
                message: "Delivery price not found"
            });
        }

    } catch (error) {
        res.status(500).json({
            isError: true,
            error: error.message || "Server error"
        });
    }
});


DeliveryPriceRoute.get("/:id", async (req, res) => {
    try {
         let userId = req.params.id;
        // if(userId==="admin"){
        //     const data = await payment.findAll({})
        //     return res.status(200).json({
        //         isError: false,
        //         data,
        //     })
        // }
        const data = await deliveryPrice.findAll({where:{user_id:userId}})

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

DeliveryPriceRoute.get("/single/:id",async(req,res)=>{
    try {
        const deliverysingle=await deliveryPrice.findOne({where:{id:req.params.id}});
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







DeliveryPriceRoute.delete("/:id", async (req, res) => {
    try {
        let productId = req.params.id;
        let result = await deliveryPrice.destroy({ where: { id: productId } });

        if (result === 0) {
            return res.status(404).json({
                isError: true,
                msg: "Product not found"
            });
        }

        // Fetch the remaining products
        let remainingProducts = await deliveryPrice.findAll();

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

module.exports=DeliveryPriceRoute


