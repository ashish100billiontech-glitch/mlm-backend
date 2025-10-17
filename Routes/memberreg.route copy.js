const express = require('express');
const MemberRegistrationRoute = express.Router();
const { MemberReg } = require('../models');
require('dotenv').config();




MemberRegistrationRoute.post("/", async (req, res) => {
    const { fullname, fathername, address, city, state, pincode, mobile, email,
        aadhar, pan, bankName, accountNumber, refrenceName, referenceId, google_address, latitude, longitude,
        ifsc, nomineeName, nomineeRelation, nomineeId, user_id, main_id } = req.body;
    // const userId = req.params.id;
    try {
        const new_schedule = await MemberReg.create({
            fullname, fathername, address, city, state, pincode, mobile,
            aadhar, pan, bankName, accountNumber, email, refrenceName, referenceId, latitude, longitude,
            ifsc, nomineeName, nomineeRelation, nomineeId, user_id, main_id, google_address
        });
        return res.status(200).send({ message: "Member created successfully", new_schedule });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ message: "Internal server error", error: error.message });
    }
});

MemberRegistrationRoute.put('/change/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        const updatedPricing = await MemberReg.update(
            updateData,
            { where: { id: PricingId } }
        );

        if (updatedPricing[0] === 1) { // Sequelize returns the number of affected rows
            const remainingPricing = await MemberReg.findAll({});
            return res.status(200).send({ message: 'contactproperty updated successfully', remainingPricing });
        } else {
            return res.status(404).send({ message: 'contactproperty not found or no change in data' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

MemberRegistrationRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allSchedule = await MemberReg.findAll({})
            return res.status(200).send(allSchedule);
        } else {
            const singleSchedule = await MemberReg.findOne({ where: { id: userId } })
            return res.status(200).send(singleSchedule);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})
MemberRegistrationRoute.get('/all/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const allSchdule = await MemberReg.findAll({ where: { user_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


MemberRegistrationRoute.get('/getdetails/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const allstaff = await MemberReg.findAll({ where: { referIDOther: userId, statusPay: "Active" } })
        return res.status(200).send(allstaff);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


MemberRegistrationRoute.get("/member/:id", async (req, res) => {
    try {
        const user = await MemberReg.findOne({
            where: { user_id: req.params.id, statusPay: "Active" },
            attributes: ['referIDOther'], // only select office_address
        });

        if (!user) {
            return res.status(404).json({
                isError: true,
                message: "user not found",
            });
        }

        res.status(200).json({
            isError: false,
            referId: user.referIDOther,
        });

    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message,
        });
    }
});

MemberRegistrationRoute.get('/singlecontact/:phone/:propertyId', async (req, res) => {
    try {
        const { phone, propertyId } = req.params;

        // Query to find the seller by both `phone` and `property_id`
        const result = await MemberReg.findOne({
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

MemberRegistrationRoute.get('/allresponse/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const allSchdule = await MemberReg.findAll({ where: { property_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

MemberRegistrationRoute.delete('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const deletedPricing = await MemberReg.destroy({
            where: { id: PricingId }
        });

        if (deletedPricing) {
            const remainingSchdule = await MemberReg.findAll({});
            return res.status(200).send({ message: 'contactproperty deleted successfully', remainingSchdule });
        } else {
            return res.status(404).send({ message: 'contactproperty not found' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});




module.exports = MemberRegistrationRoute;