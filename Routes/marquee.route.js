const express = require('express');
const MarqueeRoute = express.Router();
const { Marquee } = require('../models');
require('dotenv').config();




MarqueeRoute.post("/", async (req, res) => {
    const { heading, sub_heading, type, date, link, status, user_id, main_id } = req.body;

    // const userId = req.params.id;

    try {


        const new_schedule = await Marquee.create({
            heading, sub_heading, type, date, link, status, user_id, main_id
        });



        return res.status(200).send({ message: "Marquee created successfully", new_schedule });

    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ message: "Internal server error", error: error.message });
    }
});



MarqueeRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allSchedule = await Marquee.findAll({})
            return res.status(200).send(allSchedule);
        } else {
            const singleSchedule = await Marquee.findOne({ where: { id: userId } })
            return res.status(200).send(singleSchedule);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})
MarqueeRoute.get('/all/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const allSchdule = await Marquee.findAll({ where: { user_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

MarqueeRoute.get('/singlecontact/:phone/:propertyId', async (req, res) => {
    try {
        const { phone, propertyId } = req.params;

        // Query to find the seller by both `phone` and `property_id`
        const result = await Marquee.findOne({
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

MarqueeRoute.get('/allresponse/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const allSchdule = await Marquee.findAll({ where: { property_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

MarqueeRoute.delete('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const deletedPricing = await Marquee.destroy({
            where: { id: PricingId }
        });

        if (deletedPricing) {
            const remainingSchdule = await Marquee.findAll({});
            return res.status(200).send({ message: 'contactproperty deleted successfully', remainingSchdule });
        } else {
            return res.status(404).send({ message: 'contactproperty not found' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

MarqueeRoute.put('/change/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        const updatedPricing = await Marquee.update(
            updateData,
            { where: { id: PricingId } }
        );

        if (updatedPricing[0] === 1) { // Sequelize returns the number of affected rows
            const remainingPricing = await Marquee.findAll({});
            return res.status(200).send({ message: 'contactproperty updated successfully', remainingPricing });
        } else {
            return res.status(404).send({ message: 'contactproperty not found or no change in data' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});


module.exports = MarqueeRoute;