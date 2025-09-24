const express = require("express");
const SpotRoute = express.Router();
const { SpotPayment } = require("../models");


SpotRoute.get("/:id", async (req, res) => {
    try {
        const spotpay = await SpotPayment.findAll({ where: { user_id: req.params.id } });
        return res.status(200).send({ success: true, data: spotpay })
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Internal Server Errror", error: error.message })
    }
})


SpotRoute.get("/alldata/:id", async (req, res) => {
    try {
        const spotpay = await SpotPayment.findAll({ where: { main_id: req.params.id } });
        return res.status(200).send({ success: true, data: spotpay })
    } catch (error) {
        console.log(error);
        return res.status(500).send({ success: false, message: "Internal Server Errror", error: error.message })
    }
})

module.exports = SpotRoute;