const express = require('express');
const CouponEquipmentRoute = express.Router();
const { dicountCouponEquip,EquipcouponUsage } = require('../models');
require('dotenv').config();


CouponEquipmentRoute.post("/apply", async (req, res) => {
    const { coupon_code, person_name, person_id, pricing_plan, mobile } = req.body;
    const currentDate = new Date(); // Get the current date

    
        try {
            // Find the coupon by code
            const coupon = await dicountCouponEquip.findOne({ where: { Coupon: coupon_code } });

            if (!coupon) {
                return res.status(404).send({ message: "Coupon not found" });
            }

            // Check if current date is within the coupon's valid period
            const { start_date, end_date, used_by } = coupon;
            if (currentDate <= new Date(start_date) || currentDate >= new Date(end_date)) {
                return res.status(400).send({ message: 'Coupon is not valid at this time.' });
            }

            // Check how many times the coupon has been used
            const usageCount = await EquipcouponUsage.count({ where: { coupon_code } });

            // Check if the coupon usage exceeds the allowed limit
            if (usageCount >= used_by) {
                return res.status(400).send({ message: "Coupon usage limit reached. Invalid coupon." });
            }

            // If valid, log the coupon usage
            const newUsage = await EquipcouponUsage.create({
                coupon_code,
                person_name,
                person_id,
                pricing_plan,
                mobile
            });

            return res.status(200).send({
                message: "Coupon applied successfully",
                newUsage
            });

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error applying coupon", error });
        }
    
});

CouponEquipmentRoute.post("/:id", async (req, res) => {
    let { Coupon, percentage_offer, start_date, end_date, used_by, price_offer, status } = req.body;
    const userId = req.params.id;

    // Check if both percentage_offer and price_offer are provided
    if (percentage_offer && price_offer) {
        return res.status(400).send({ message: "Send either percentage_offer or price_offer, not both." });
    }
    percentage_offer = percentage_offer === "" ? null : percentage_offer;
    price_offer = price_offer === "" ? null : price_offer;

    if (userId === process.env.PARAMS) {
        try {
            const new_coupon = await dicountCouponEquip.create({
                Coupon,
                percentage_offer,
                price_offer,
                start_date, end_date, used_by,
                status
            });
            return res.status(200).send({ message: "Discount-Coupon created successfully", new_coupon });
        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        return res.status(500).send({ message: "Invalid user ID" });
    }
});




CouponEquipmentRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allprice = await dicountCouponEquip.findAll({})
            return res.status(200).send(allprice);
        } else {
            const sports = await dicountCouponEquip.findOne({ where: { id: userId } })
            return res.status(200).send(sports);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})
// CouponEquipmentRoute.get('/check/:coupon', async (req, res) => {
//     const { coupon } = req.params;

//     try {
//         const couponData = await dicountCoupon.findOne({ where: { Coupon: coupon } });

//         if (couponData) {
//             return res.status(200).json(couponData);
//         } else {
//             return res.status(404).json({ message: 'Coupon not found' });
//         }
//     } catch (error) {
//         return res.status(500).json({ message: 'Error retrieving coupon', error });
//     }
// });
CouponEquipmentRoute.get("/check/:coupon", async (req, res) => {
    const { coupon } = req.params;
    const currentDate = new Date();

    try {
        // Find the coupon by code
        const couponData = await dicountCouponEquip.findOne({ where: { Coupon: coupon } });

        if (!couponData) {
            return res.status(404).json({ message: 'Coupon not found' });
        }

        // Check if current date is within the coupon's valid period
        const { start_date, end_date, used_by } = couponData;
        if (currentDate <= new Date(start_date) || currentDate >= new Date(end_date)) {
            return res.status(400).json({ message: 'Coupon is not valid at this time.' });
        }

        // Check how many times the coupon has been used
        const usageCount = await EquipcouponUsage.count({ where: { coupon_code: coupon } });

        // Check if the coupon usage exceeds the allowed limit
        if (usageCount >= used_by) {
            return res.status(400).json({ message: 'Coupon usage limit reached. Invalid coupon.' });
        }

        // If the coupon is valid based on date and usage, return the coupon data
        return res.status(200).json({ message: "Coupon is valid", couponData });
        
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Error retrieving coupon', error });
    }
});




CouponEquipmentRoute.put('/change/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        // Update the user based on phone number (or other unique identifier)
        const [affectedRows] = await dicountCouponEquip.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedUser = await dicountCouponEquip.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'Discount-Coupon updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'Discount-Coupon not found or no change in data'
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

CouponEquipmentRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const sports = await dicountCouponEquip.findByPk(userId);

        if (!sports) {
            return res.status(404).json({
                isError: true,
                message: 'Discount-Coupon not found',
            });
        }

        // Delete user from database
        await sports.destroy();

        // Get the remaining users
        const remainingSports = await dicountCouponEquip.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'Discount-Coupon deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = CouponEquipmentRoute;