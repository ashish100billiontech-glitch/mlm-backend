const express = require('express');
const NotificationService = require('../service/NotificationService');
const {UserDevice} = require('../models');
const FirebaseRoute = express.Router();


FirebaseRoute.post("/send-notification", async (req, res) => {
    try {
        const { title, body, deviceToken } = req.body;
        const result= NotificationService.sendNotification(deviceToken, title, body)
        res.status(200).send(result)
    } catch (error) {
        res.status(500).json({ message: "Error sending notification", sucess: false })
    }
})


FirebaseRoute.post("/send-mutliplenotification", async (req, res) => {
    try {
        const { title, body, deviceTokens } = req.body;
        const result= NotificationService.sendMutipleNotification(deviceTokens, title, body)
        res.status(200).json(result)
    } catch (error) {
        res.status(500).json({ message: "Error sending notification", sucess: false })
    }
})

FirebaseRoute.post("/register-token", async (req, res) => {
    const { user_id, deviceToken } = req.body;

    if (!user_id || !deviceToken) {
        return res.status(400).json({ message: "user_id and deviceToken are required" });
    }

    try {
        // Check if token already exists for this user
        const [tokenRecord, created] = await UserDevice.findOrCreate({
            where: { user_id, deviceToken },
            defaults: { user_id, deviceToken }
        });

        return res.status(200).json({ message: created ? "Token saved" : "Token already exists" });
    } catch (err) {
        console.error("Error saving token:", err);
        return res.status(500).json({ message: "Internal server error",error:err.message });
    }
});

// routes/firebase.route.js
FirebaseRoute.post("/unregister-token", async (req, res) => {
    try {
        const { user_id, deviceToken } = req.body;
        if (!user_id || !deviceToken) {
            return res.status(400).json({ message: "user_id and deviceToken required" });
        }

        await UserDevice.destroy({
            where: {
                user_id,
                deviceToken
            }
        });

        res.status(200).json({ message: "Token unregistered successfully" });
    } catch (error) {
        console.error("Unregister token error:", error);
        res.status(500).json({ message: "Failed to unregister token" });
    }
});




module.exports = FirebaseRoute;