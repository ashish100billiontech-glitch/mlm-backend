const NotificationService = require("../service/NotificationService");

const sendFirebaseNotification = async (req, res) => {
    try {
        const { title, body, deviceToken } = req.body;
        NotificationService.sendNotification(deviceToken, title, body)
        res.status(200).json({ message: "Notification sent successfully", sucess: true })
    } catch (error) {
        res.status(500).json({ message: "Error sending notification", sucess: false })
    }
}


const sendMutipleFirebaseNotification = async (req, res) => {
    try {
        const { title, body, deviceTokens } = req.body;
        NotificationService.sendMutipleNotification(deviceTokens, title, body)
        res.status(200).json({ message: "Notification sent successfully", sucess: true })
    } catch (error) {
        res.status(500).json({ message: "Error sending notification", sucess: false })
    }
}

module.exports = { sendFirebaseNotification, sendMutipleFirebaseNotification }