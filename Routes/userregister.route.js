const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const crypto = require('crypto')
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { User, Otp, admissionform, Admin, Customer } = require('../models');
const { OAuth2Client } = require('google-auth-library');

const sendMail = require('../helpers/sendmail');
const sendMailReset = require('../helpers/sendresetMail');
const UserRegisterRoute = express.Router();
require("dotenv").config();
const CryptoJS = require("crypto-js");
const verifyToken = require('../middleware/auth.middleware');

// JWT Secret
const JWT_SECRET = 'PARAM12345';
const REFRESH_SECRET = 'REFRESH12345';
// Initialize Passport
const generateAccessToken = (user) => {
    return jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '15m' }); // 15-minute session
};

const generateRefreshToken = (user) => {
    return jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' }); // 7-day refresh token
};



function generateOTP() {
    return crypto.randomInt(100000, 999999); // Generates a 6-digit OTP
}

const ENCRYPTION_KEY = "BILLION10"; // Use a secure key

// Encrypt function (convert JWT to binary format)
const encryptToken = (token) => {
    return CryptoJS.AES.encrypt(token, ENCRYPTION_KEY).toString();
};

// Decrypt function (convert binary format back to JWT)
const decryptToken = (encryptedToken) => {
    const bytes = CryptoJS.AES.decrypt(encryptedToken, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
};

UserRegisterRoute.post('/api/signup', async (req, res) => {
    const { email, full_name, password, main_id,mobile } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            email,
            full_name,
            password: hashedPassword,
            main_id,
      mobile
        });
        await Customer.create({
            customerName: newUser.full_name,
            displayName: newUser.full_name,
            email: newUser.email,
            customer_id: newUser.user_id,
            user_id: newUser.main_id
        })
        res.json({ success: true, message: "User registered successfully", newUser });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error creating user" });
    }
});


UserRegisterRoute.put('/api/user/:id', async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    try {
        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        await user.update(updateData);
        const customer = await Customer.findOne({ where: { customer_id: user.user_id } });
        if (customer) {
            await customer.update({
                customerName: user.full_name,
                displayName: user.full_name,
                email: user.email,
                phone1: user.mobile
            });
        }
        res.json({ success: true, message: "User updated successfully", updatedUser: user });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error updating user", error });
    }
});

UserRegisterRoute.patch("/toggle-status/:id", verifyToken(["Admin"]), async (req, res) => {
    try {
        const adminId = req.params.id;

        const admin = await User.findByPk(adminId);

        if (!admin) {
            return res.status(404).json({
                isError: true,
                message: "User not found",
            });
        }

        // Toggle status
        admin.status = admin.status === "Active" ? "Deactive" : "Active";

        await admin.save();

        return res.status(200).json({
            isError: false,
            message: `${admin.full_name} status changed to ${admin.status}`,
            status: admin.status,
        });
    } catch (error) {
        console.error("Error toggling status:", error);
        return res.status(500).json({
            isError: true,
            message: "Internal server error",
            error,
        });
    }
});

UserRegisterRoute.post('/api/refresh-token', (req, res) => {
    const encryptedRefreshToken = req.cookies.refreshToken;
    if (!encryptedRefreshToken) return res.status(401).json({ success: false, message: "Access denied" });

    try {
        const refreshToken = decryptToken(encryptedRefreshToken); // Decrypt token

        jwt.verify(refreshToken, REFRESH_SECRET, (err, user) => {
            if (err) return res.status(403).json({ success: false, message: "Invalid refresh token" });

            // Generate new access token
            const newAccessToken = generateAccessToken(user);
            const encryptedNewAccessToken = encryptToken(newAccessToken);

            // Update access token in cookies
            res.cookie("accessToken", encryptedNewAccessToken, { httpOnly: true, secure: true, sameSite: "Strict" });

            res.json({ success: true, message: "Token refreshed" });
        });
    } catch (error) {
        return res.status(403).json({ success: false, message: "Invalid token format" });
    }
});

UserRegisterRoute.post('/api/send-otp', async (req, res) => {
    const { email, main_id } = req.body;
    let full_name = "User"
    try {
        const existingUser = await User.findOne({ where: { email } });

        const existingAdmin = await Admin.findOne({ where: { main_id: main_id } })
        if (existingUser) {
            // Email already exists, so don't send the OTP
            return res.status(400).json({ success: false, message: 'Email is already registered.' });
        }
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // Set expiration time to 5 minutes from now

        // Save OTP to database
        await Otp.create({ email, otp, expiresAt });

        // Send OTP via email
        await sendMail(email, full_name, otp, existingAdmin);

        res.json({ success: true, message: 'OTP sent to your email' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error sending OTP' });
    }
});

UserRegisterRoute.post('/api/resetsend-otp', async (req, res) => {
    const { email } = req.body;

    try {
        const existingUser = await User.findOne({ where: { email } });

        if (existingUser) {
            // Email already exists, so don't send the OTP
            const otp = generateOTP();
            const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // Set expiration time to 5 minutes from now

            // Save OTP to database
            await Otp.create({ email, otp, expiresAt });

            // Send OTP via email
            await sendMailReset(email,existingUser.full_name, otp);

            res.json({ success: true, message: 'OTP sent to your email' });

        }
        if (!existingUser) {
            return res.status(400).json({ success: false, message: 'Email is not registered.' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error sending OTP' });
    }
});

UserRegisterRoute.post('/api/verifyreset-otp', async (req, res) => {
    const { email, otp, full_name, password } = req.body;

    try {
        // Find the OTP entry in the database
        const otpEntry = await Otp.findOne({ where: { email, otp } });

        if (otpEntry && otpEntry.expiresAt > new Date()) {
            // OTP is valid and not expired
            const hashedPassword = await bcrypt.hash(password, 10);


            // Generate JWT token
            const token = jwt.sign(JWT_SECRET, { expiresIn: '1h' });

            // Delete the OTP from the database after successful verification
            await otpEntry.destroy();

            res.json({ success: true, token, newUser });
        } else {
            res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error creating user' });
    }
});

UserRegisterRoute.post('/api/reset-password', async (req, res) => {
    const { email, newPassword } = req.body;

    try {
        const existingUser = await User.findOne({ where: { email } });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        // Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update the user's password
        await User.update(
            { password: hashedPassword },
            { where: { email } }
        );

        res.json({
            success: true,
            message: 'Password reset successfully',
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error resetting password',
        });
    }
});

UserRegisterRoute.post('/api/refresh-token', (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ success: false, message: 'Access denied' });

    jwt.verify(refreshToken, REFRESH_SECRET, (err, user) => {
        if (err) return res.status(403).json({ success: false, message: 'Invalid refresh token' });

        const newAccessToken = generateAccessToken(user);
        res.json({ success: true, accessToken: newAccessToken });
    });
});


UserRegisterRoute.post('/api/verify-otp', async (req, res) => {
    const { email, otp, full_name, password } = req.body;

    try {
        // Find the OTP entry in the database
        const otpEntry = await Otp.findOne({ where: { email, otp } });

        if (otpEntry && otpEntry.expiresAt > new Date()) {
            // OTP is valid and not expired
            // const hashedPassword = await bcrypt.hash(password, 10);
            // const newUser = await User.create({
            //     email,
            //     full_name,
            //     password: hashedPassword
            // });

            // Generate JWT token
            // const token = jwt.sign({ id: newUser.id }, JWT_SECRET, { expiresIn: '1h' });

            // Delete the OTP from the database after successful verification
            await otpEntry.destroy();

            res.json({ success: true });
        } else {
            res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error creating user' });
    }
});


UserRegisterRoute.use(passport.initialize());
// Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: 'https://ecommerce.100billionoms.com/api/google/callback'
}, async (accessToken, refreshToken, profile, done) => {
    try {
        const profilePic = profile._json.picture; // Ensure this is the correct field

        console.log('Profile Picture URL:', profilePic); // Debugging line
        let user = await User.findOne({ where: { email: profile.emails[0].value } });
const main_id = profile._json.main_id || "";
        if (!user) {
            user = await User.create({
                email: profile.emails[0].value,
                full_name: profile.name.givenName + " " + profile.name.familyName,
                googleId: profile.id,
                profilePic: profilePic,
                user_id: user.user_id,
        main_id,
            });
            await Customer.create({
                customerName: user.full_name,
                displayName: user.full_name,
                email: user.email,
                customer_id: user.user_id
            })
        }

        return done(null, user);
    } catch (error) {
        return done(error, false);
    }
}));

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findByPk(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

// POST Route to handle Google sign-up with token
UserRegisterRoute.post('/api/google-signup', async (req, res) => {
    const { token, main_id } = req.body;

    try {
        const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        const profilePic = payload.picture;

        // 🔍 Check if user with same email AND main_id exists
        let user = await User.findOne({
            where: {
                email: payload.email,
                main_id: main_id
            }
        });

        // 👤 If user doesn't exist for that main_id, create it
        if (!user) {
            user = await User.create({
                email: payload.email,
                full_name: `${payload.given_name} ${payload.family_name}`,
                googleId: payload.sub,
                profilePic,
                main_id,
            });

            await Customer.create({
                customerName: user.full_name,
                displayName: user.full_name,
                email: user.email,
                customer_id: user.user_id,
                user_id: user.main_id
            });
        }

        // 🔐 Generate and encrypt tokens
        const accessToken = jwt.sign(
            { userId: user.id, email: user.email, role: user.type },
            JWT_SECRET,
            { expiresIn: '120d' }
        );
        const refreshToken = generateRefreshToken(user);
        const encryptedAccessToken = encryptToken(accessToken);
        const encryptedRefreshToken = encryptToken(refreshToken);

        // 🍪 Set secure cookies
        res.cookie('accessToken', encryptedAccessToken, { secure: true });
        res.cookie('token', encryptedRefreshToken, { secure: true });
        res.cookie('main_dataencrypt', CryptoJS.AES.encrypt(
            JSON.stringify({
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                profilePic: user.profilePic,
                createdAt: user.createdAt,
                user_id: user.user_id
            }),
            ENCRYPTION_KEY
        ).toString(), { secure: true });

        return res.json({
            success: true,
            message: "Signed Up",
            user
        });

    } catch (error) {
        console.error("Google Sign-Up Error:", error);
        return res.status(500).json({ success: false, message: 'Google Sign-Up Error' });
    }
});


// Route to initiate Google OAuth
UserRegisterRoute.get('/auth/google', (req, res, next) => {
  const { main_id } = req.query;
  req.session.main_id = main_id; // store it for callback
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
  })(req, res, next);
});

// Route to handle the Google OAuth callback
UserRegisterRoute.get('/api/google/callback', passport.authenticate('google', {
    session: false,
    failureRedirect: '/login'  // Optional: Redirect to login on failure
}), (req, res) => {
    const token = jwt.sign({ id: req.user.id }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ success: true, token });
});


UserRegisterRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allstaff = await User.findAll({})
            return res.status(200).send(allstaff);
        } else {
            const singlestaff = await User.findByPk(userId)
            return res.status(200).send(singlestaff);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

UserRegisterRoute.get('/getdata/:id', verifyToken(["Admin"]), async (req, res) => {
    try {
        const userId = req.params.id;
        const allstaff = await User.findAll({where:{ main_id: userId }})
        return res.status(200).send(allstaff);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


UserRegisterRoute.get('/getdetails/:id',  async (req, res) => {
    try {
        const userId = req.params.id;
        const allstaff = await User.findAll({where:{ user_id: userId }})
        return res.status(200).send(allstaff);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})



UserRegisterRoute.get('/single/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const singleprice = await User.findOne({ where: { user_id: userId } })
        if (!singleprice) {
            return res.status(201).send({ message: "User not found" })
        }
        return res.status(200).send(singleprice);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

UserRegisterRoute.get('/mixed/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by emplyee_ID
        const user = await User.findOne({ where: { emplyee_ID: userId } });

        // If user doesn't exist, return an error
        if (!user) {
            return res.status(404).send({ message: "User not found" });
        }

        // Find admissionform data with matching Students_id
        const admissionData = await admissionform.findOne({
            where: { Students_id: userId } // Matching Students_id with the emplyee_ID
        });

        // Merge the two objects if admissionData exists
        const mergedData = {
            ...user.toJSON(), // Convert the user instance to plain object
            ...(admissionData ? admissionData.toJSON() : {}) // Merge admissionData if it exists
        };

        return res.status(200).send(mergedData); // Return the merged data
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

const authenticateToken = (req, res, next) => {
    const token = req.header('Authorization')?.split(' ')[1];

    if (!token) return res.status(401).json({ success: false, message: 'Access denied' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ success: false, message: 'Invalid token' });
        req.user = user;
        next();
    });
};

// Example of using middleware in a protected route
UserRegisterRoute.get('/api/protected', authenticateToken, (req, res) => {
    res.json({ success: true, message: "Access granted", user: req.user });
});

UserRegisterRoute.post('/api/logout', (req, res) => {
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");
    res.json({ success: true, message: "Logged out successfully" });
});


module.exports = UserRegisterRoute;
