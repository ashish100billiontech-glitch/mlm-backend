const express = require("express");
const AdminLoginRoute = express.Router();
const jwt = require("jsonwebtoken");
const { sequelize, Admin } = require("../models");
const bcrypt = require("bcrypt")
require("dotenv").config();
const crypto = require("crypto")
const nodemailer = require("nodemailer")
const verifyToken = require("../middleware/auth.middleware");
const CryptoJS = require("crypto-js");
const sendMail = require("../helpers/sendmail");
const { Op } = require("sequelize");



AdminLoginRoute.post("/logout", (req, res) => {
    
    res.json({ isError: false, message: "Logout successful" });
});



AdminLoginRoute.post("/", async (req, res) => {
    try {
        const { email, password } = req.body;

        const users = await Admin.findOne({ where: { email } });
        if (!users) {
            return res.status(400).json({ isError: true, message: "User not found" });
        }

        const isPasswordValid = await bcrypt.compare(password, users.password);
        if (!isPasswordValid) {
            return res.status(400).json({ isError: true, message: "Invalid password" });
        }

        // Encrypt user object (except password for safety)
        const cleanUser = {
            id: users.id,
            email: users.email,
            full_name: users.full_name,
            type: users.type,
            main_id: users.main_id,
            status: users.status
        };

        const encryptedUser = CryptoJS.AES.encrypt(
            JSON.stringify(cleanUser),
            process.env.CRYPTO_SECRET
        ).toString();
        // const encodedUser = encodeURIComponent(encryptedUser);
        // JWT token for auth
        const token = jwt.sign(
            { userId: users.id, email: users.email, role: users.type },
            process.env.JWT_SECRET,
            { expiresIn: '120d' }
        );

        //res.cookie("token", token);
        //res.cookie("gta_mainstateuser", encryptedUser); // NO encodeURIComponent here
		
		




        res.json({
            isError: false,
            message: "Login successful",
			user:encryptedUser,
			token:token
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ isError: true, message: "Internal server error" });
    }
});


AdminLoginRoute.post("/change-password/:id", verifyToken(["Admin"]), async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;
        const userId = req.params.id; // Get userId from verified token

        // Find user by userId
        const user = await Admin.findOne({ where: { email: userId } });

        if (!user) {
            return res.status(404).json({ isError: true, message: "User not found" });
        }

        // Check if old password matches
        const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ isError: true, message: "Incorrect old password" });
        }

        // Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update user's password
        user.password = hashedPassword;
        const otp = crypto.randomInt(100000, 999999);
        user.otp = otp;
        user.otpExpires = Date.now() + 3600000; // OTP valid for 1 hour
        await user.save();
        const subject = 'Your Password has  been changed'
        const text = `Dear Admin,
                             You have changed your password, if its not you then contact developer team.`
        await sendMail(userId, subject, otp)
        res.json({ isError: false, message: "Password updated successfully" });
    } catch (error) {
        console.log(error);
        res.status(500).json({ isError: true, message: "Internal server error" });
    }
});


AdminLoginRoute.get("/check-auth", verifyToken(["Admin"]), (req, res) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(400).json({ isAuthenticated: false });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return res.status(200).json({ isAuthenticated: true, userId: decoded.userId });
    } catch (error) {
        console.log(error)
        return res.status(500).json({ isAuthenticated: false });
    }
});

AdminLoginRoute.post("/request-password-reset", async (req, res) => {
    try {
        const { email } = req.body;

        const user = await Admin.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ isError: true, message: "User not found" });
        }

        const otp = crypto.randomInt(100000, 999999);
        user.otp = otp;
        user.otpExpires = Date.now() + 3600000; // OTP valid for 1 hour
        await user.save();

        const subject = 'Password Reset OTP'
        const text = `Your OTP for password reset is ${otp}`

        await sendMail(email, subject, otp);

        res.json({ isError: false, message: "OTP sent to email" });
    } catch (error) {
        console.log(error);
        res.status(500).json({ isError: true, message: "Internal server error" });
    }
});

AdminLoginRoute.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body;

        // Find admin by email and valid OTP with otpExpires greater than current time
        const user = await Admin.findOne({
            where: {
                email,
                otp,
                otpExpires: {
                    [Op.gt]: new Date()
                }
            }
        });

        if (!user) {
            return res.status(400).json({ isError: true, message: "Invalid OTP or OTP expired" });
        }


        user.otp = null;
        user.otpExpires = null;
        res.json({ isError: false, message: "OTP verified", userId: user.id });
    } catch (error) {
        console.error("Error verifying OTP:", error);
        res.status(500).json({ isError: true, message: "Internal server error" });
    }
});

AdminLoginRoute.post("/update-password", verifyToken(["Admin"]), async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        const user = await Admin.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ isError: true, message: "Invalid OTP or OTP expired" });
        }

        user.password = await bcrypt.hash(newPassword, 10);

        await user.save();


        const subject = 'Your Password has  been changed'
        const text = `Dear Admin,
                             You have changed your password, if its not you then contact developer team.`
        await sendEmail(email, subject, text)
        res.json({ isError: false, message: "Password updated successfully" });
    } catch (error) {
        console.log(error);
        res.status(500).json({ isError: true, message: "Internal server error" });
    }
});


AdminLoginRoute.post("/resend-otp", async (req, res) => {
    try {
        const { email } = req.body;

        const user = await Admin.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ isError: true, message: "User not found" });
        }

        const otp = crypto.randomInt(100000, 999999);
        user.otp = otp;
        user.otpExpires = Date.now() + 3600000; // OTP valid for 1 hour
        await user.save();


        const subject = 'Password Reset OTP'
        const text = `Your OTP for password reset is ${otp}`


        sendEmail(email, subject, text)

        res.json({ isError: false, message: "OTP resent to email" });
    } catch (error) {
        console.log(error);
        res.status(500).json({ isError: true, message: "Internal server error" });
    }
});


AdminLoginRoute.post("/logout", (req, res) => {
    res.clearCookie('token'); // ✅ Clear the token cookie
    res.json({ isError: false, message: "Logout successful" });
});



module.exports = AdminLoginRoute;