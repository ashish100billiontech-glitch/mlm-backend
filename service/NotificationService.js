const admin = require("../util/firebase")


class NotificationService {
    static async sendNotification(deviceToken, title, body) {
        const message = {
            notification: {
                title, body
            },
            token: deviceToken
        };
        try {
            const response = await admin.messaging().send(message)
            return response;
        } catch (error) {
            throw error;
        }
    }

    static async sendMutipleNotification(deviceTokens, title, body) {
        const messages = deviceTokens.map(token=> ({
            notification: {
                title, body
            },
            token: token
        }))
        try {
            const response = await admin.messaging().sendEach(messages)
            return response;
        } catch (error) {
            throw error;
        }
    }
}


module.exports = NotificationService;