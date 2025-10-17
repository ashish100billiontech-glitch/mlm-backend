const express = require("express");
const PairCountRoute = express.Router();
const { PairCount } = require("../models");

PairCountRoute.get("/:id", async (req, res) => {
    try {
        const pair = await PairCount.findOne({ where: { user_id: req.params.id } })
        return res.status(200).send({
            success: true,
            data: pair
        })
    } catch (error) {
        return res.status(500).send({ success: false, message: "Internal server error", error: error.message })
    }
})

module.exports = PairCountRoute
