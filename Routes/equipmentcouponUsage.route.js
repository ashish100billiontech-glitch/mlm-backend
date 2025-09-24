const express = require('express');
const EquipCouponUsageRoute = express.Router();
const { EquipcouponUsage } = require('../models');
require('dotenv').config();

EquipCouponUsageRoute.post("/:id", async (req, res) => {
    const { coupon_code, person_name, person_id, pricing_plan, mobile,  } = req.body;
    const userId = req.params.id
    if (userId === process.env.PARAMS) {
        // const existingLanguage = await centerListing.findOne({ where: { language } });

        // if (existingLanguage) {
        //     return res.status(400).send({ message: "Language already exists" });
        // }
		const pricing_planListJSON = typeof pricing_plan === 'string' ? JSON.parse(pricing_plan) : pricing_plan;
        try {
            const new_usage = await EquipcouponUsage.create({
               coupon_code, person_name, person_id, pricing_plan:pricing_planListJSON, mobile
            });
            return res.status(200).send({ message: "CouponUage created successfully", new_usage });
        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    }
});


EquipCouponUsageRoute.put('/change/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        // Update the user based on phone number (or other unique identifier)
        const [affectedRows] = await EquipcouponUsage.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedUser = await EquipcouponUsage.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'couponUsage updated successfully',
                updatedUser
            });
        } else {
            return res.status(404).send({
                message: 'couponUsage not found or no change in data'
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



EquipCouponUsageRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allCenter = await EquipcouponUsage.findAll({})
            return res.status(200).send(allCenter);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

EquipCouponUsageRoute.get('/single/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const allCenter = await EquipcouponUsage.findByPk(userId)
        return res.status(200).send(allCenter);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

EquipCouponUsageRoute.get('/check/:coupon', async (req, res) => {
    const { coupon } = req.params;

    try {
        const couponData = await EquipcouponUsage.findOne({ where: { coupon_code: coupon } });

        if (couponData) {
            return res.status(200).json(couponData);
        } else {
            return res.status(404).json({ message: 'Coupon not found' });
        }
    } catch (error) {
        return res.status(500).json({ message: 'Error retrieving coupon', error });
    }
});

EquipCouponUsageRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const users = await EquipcouponUsage.findByPk(userId);

        if (!users) {
            return res.status(404).json({
                isError: true,
                message: 'couponUsage not found',
            });
        }

        // Delete user from database
        await users.destroy();

        // Get the remaining users
        const remainingCenter = await EquipcouponUsage.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'couponUsage deleted successfully',
            remainingCenter: remainingCenter,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = EquipCouponUsageRoute;