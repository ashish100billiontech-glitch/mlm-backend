const express = require('express');
const CouponRoute = express.Router();
const { dicountCoupon,couponUsage } = require('../models');
require('dotenv').config();


CouponRoute.post("/apply", async (req, res) => {
    const { coupon_code, person_name, person_id, pricing_plan, mobile, user_id, user_name } = req.body;
    const currentDate = new Date();

    try {
        // Validate coupon existence
        const coupon = await dicountCoupon.findOne({ where: { Coupon: coupon_code } });

        if (!coupon) {
            return res.status(404).send({ message: "Coupon not found" });
        }

        const { start_date, end_date, used_by } = coupon;

        // Validate coupon time window
        if (currentDate <= new Date(start_date) || currentDate >= new Date(end_date)) {
            return res.status(400).send({ message: 'Coupon is not valid at this time.' });
        }

        // Check if the same user already used the coupon
        const alreadyUsed = await couponUsage.findOne({
            where: { coupon_code, user_id }
        });

        if (alreadyUsed) {
            return res.status(400).send({ message: "You have already used this coupon." });
        }

        // Check total usage count of the coupon
        const usageCount = await couponUsage.count({ where: { coupon_code } });

        if (usageCount >= used_by) {
            return res.status(400).send({ message: "Coupon usage limit reached. Invalid coupon." });
        }

        // Record coupon usage
        const newUsage = await couponUsage.create({
            coupon_code,
            person_name,
            person_id,
            pricing_plan,
            mobile,
            user_id,
            user_name
        });

        return res.status(200).send({
            message: "Coupon applied successfully",
            newUsage
        });

    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: "Error applying coupon", error });
    }
});


CouponRoute.post("/:id", async (req, res) => {
    let { Coupon, percentage_offer, start_date, end_date, used_by, price_offer, status,user_id,user_name } = req.body;
    const userId = req.params.id;

    // Check if both percentage_offer and price_offer are provided
    if (percentage_offer && price_offer) {
        return res.status(400).send({ message: "Send either percentage_offer or price_offer, not both." });
    }
    percentage_offer = percentage_offer === "" ? null : percentage_offer;
    price_offer = price_offer === "" ? null : price_offer;

    if (userId === process.env.PARAMS) {
        try {
            const new_coupon = await dicountCoupon.create({
                Coupon,
                percentage_offer,
                price_offer,
                start_date, end_date, used_by,
                status,user_id,user_name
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




CouponRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
       
            const allprice = await dicountCoupon.findAll({where:{user_id:userId}})
            return res.status(200).send(allprice);
        
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


CouponRoute.get("/check/:coupon", async (req, res) => {
    const { coupon } = req.params;
    const { user_id } = req.query; // Get user_id from query

    const currentDate = new Date();

    try {
        // Fetch the coupon
        const couponData = await dicountCoupon.findOne({ where: { Coupon: coupon } });

        if (!couponData) {
            return res.status(404).json({ message: 'Coupon not found' });
        }

        const { start_date, end_date, used_by } = couponData;

        // Check if coupon belongs to this user (if assigned)
        if (couponData.user_id && couponData.user_id !== user_id) {
            return res.status(403).json({ message: 'Invalid Coupon' });
        }

        // Validate time range
        if (currentDate <= new Date(start_date) || currentDate >= new Date(end_date)) {
            return res.status(400).json({ message: 'Coupon is not valid at this time.' });
        }

        // Check if the user already used this coupon
        if (user_id) {
            const alreadyUsed = await couponUsage.findOne({
                where: { coupon_code: coupon, user_id }
            });

            if (alreadyUsed) {
                return res.status(400).json({ message: 'You have already used this coupon.' });
            }
        }

        // Validate overall usage
        const usageCount = await couponUsage.count({ where: { coupon_code: coupon } });
        if (usageCount >= used_by) {
            return res.status(400).json({ message: 'Coupon usage limit reached. Invalid coupon.' });
        }

        return res.status(200).json({ message: 'Coupon is valid', couponData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Error retrieving coupon', error });
    }
});






CouponRoute.put('/change/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        // Update the user based on phone number (or other unique identifier)
        const [affectedRows] = await dicountCoupon.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedUser = await dicountCoupon.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'Discount-Coupon updated successfully',
                updatedCoupon: updatedUser  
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

CouponRoute.put("/toggle-status/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const coupon = await dicountCoupon.findByPk(id);
        if (!coupon) {
            return res.status(404).send({ message: "Coupon not found" });
        }

        // Toggle the status
        const newStatus = coupon.status === "Active" ? "Inactive" : "Active";

        await dicountCoupon.update(
            { status: newStatus },
            { where: { id } }
        );

        return res.status(200).send({
            message: `Status updated to ${newStatus}`,
            status: newStatus
        });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: "Server error", error });
    }
});

CouponRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const sports = await dicountCoupon.findByPk(userId);

        if (!sports) {
            return res.status(404).json({
                isError: true,
                message: 'Discount-Coupon not found',
            });
        }

        // Delete user from database
        await sports.destroy();

        // Get the remaining users
        const remainingSports = await dicountCoupon.findAll({});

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

module.exports = CouponRoute;