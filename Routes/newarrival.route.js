const express = require('express');
const NewArrivalRoute = express.Router();
const { NewArrivals } = require('../models');
require('dotenv').config();


NewArrivalRoute.post("/", async (req, res) => {
    const { category_name, description,  product,   offer_name, user_name, user_id, status } = req.body;
    const userId = req.params.id;
    try {
        const new_schedule = await NewArrivals.create({
            category_name, description,  product,   offer_name, user_name, user_id, status
        });
        return res.status(200).send({ message: "NewArrivals created successfully", new_schedule });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ message: "Internal server error", error: error.message });
    }
});



NewArrivalRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allSchedule = await NewArrivals.findAll({})
            return res.status(200).send(allSchedule);
        } else {
            const singleSchedule = await NewArrivals.findOne({ where: { id: userId } })
            return res.status(200).send(singleSchedule);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})
NewArrivalRoute.get('/all/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const allSchdule = await NewArrivals.findAll({ where: { user_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

NewArrivalRoute.get('/singlecontact/:phone/:propertyId', async (req, res) => {
    try {
        const { phone, propertyId } = req.params;

        // Query to find the seller by both `phone` and `property_id`
        const result = await NewArrivals.findOne({
            where: {
                phone: phone,
                property_id: propertyId
            }
        });

        if (result) {
            return res.status(200).send({
                isError: false,
                result,
            });
        }

        // If no match found
        return res.status(404).send({ isError: true, message: "No record found for the given phone and property_id" });
    } catch (error) {
        console.error("Error fetching seller details:", error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

NewArrivalRoute.get('/allresponse/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const allSchdule = await NewArrivals.findAll({ where: { property_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

NewArrivalRoute.delete('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const deletedPricing = await NewArrivals.destroy({
            where: { id: PricingId }
        });

        if (deletedPricing) {
            const remainingSchdule = await NewArrivals.findAll({});
            return res.status(200).send({ message: 'NewArrivals deleted successfully', remainingSchdule });
        } else {
            return res.status(404).send({ message: 'NewArrivals not found' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

NewArrivalRoute.put('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        const updatedPricing = await NewArrivals.update(
            updateData,
            { where: { id: PricingId } }
        );

        if (updatedPricing[0] === 1) { // Sequelize returns the number of affected rows
            const remainingPricing = await NewArrivals.findAll({});
            return res.status(200).send({ message: 'NewArrivals updated successfully', remainingPricing });
        } else {
            return res.status(404).send({ message: 'NewArrivals not found or no change in data' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});


module.exports = NewArrivalRoute;