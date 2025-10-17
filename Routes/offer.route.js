const express = require('express');
const OfferRoute = express.Router();
const { Offer } = require('../models');
require('dotenv').config();


OfferRoute.post("/", async (req, res) => {
    const { title, description, image, background_image, link, button_name, offer_name, user_name, user_id, status } = req.body;
    const userId = req.params.id;
    try {
        const new_schedule = await Offer.create({
            title, description, image, background_image, link, button_name, offer_name, user_name, user_id, status
        });
 
        return res.status(200).send({ message: "Offer created successfully", new_schedule });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ message: "Internal server error", error: error.message });
    }
});



OfferRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allSchedule = await Offer.findAll({})
            return res.status(200).send(allSchedule);
        } else {
            const singleSchedule = await Offer.findOne({ where: { id: userId } })
            return res.status(200).send(singleSchedule);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})
OfferRoute.get('/all/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const allSchdule = await Offer.findAll({ where: { user_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

OfferRoute.get('/singlecontact/:phone/:propertyId', async (req, res) => {
    try {
        const { phone, propertyId } = req.params;

        // Query to find the seller by both `phone` and `property_id`
        const result = await Offer.findOne({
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

OfferRoute.get('/allresponse/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const allSchdule = await Offer.findAll({ where: { property_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

OfferRoute.delete('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const deletedPricing = await Offer.destroy({
            where: { id: PricingId }
        });

        if (deletedPricing) {
            const remainingSchdule = await Offer.findAll({});
            return res.status(200).send({ message: 'Offer deleted successfully', remainingSchdule });
        } else {
            return res.status(404).send({ message: 'Offer not found' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

OfferRoute.put('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        const updatedPricing = await Offer.update(
            updateData,
            { where: { id: PricingId } }
        );

        if (updatedPricing[0] === 1) { // Sequelize returns the number of affected rows
            const remainingPricing = await Offer.findAll({});
            return res.status(200).send({ message: 'Offer updated successfully', remainingPricing });
        } else {
            return res.status(404).send({ message: 'Offer not found or no change in data' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});


module.exports = OfferRoute;