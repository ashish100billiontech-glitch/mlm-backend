const express = require('express');
const passport = require('passport');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { User } = require('../models');
const { OAuth2Client } = require('google-auth-library');

const userLoginRoute = express.Router();
const CryptoJS = require("crypto-js");
require("dotenv").config();
const JWT_SECRET = 'JWT_SECRET'
const REFRESH_SECRET = 'REFRESH_SECRET_KEY';
const ENCRYPTION_KEY = 'BILLION10';
const ENCRYPTION_SECRET = 'BILLION10';
// Google OAuth2 client
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const generateAccessToken = (user) => {
  return jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '15m' }); // 15-minute session
};

const encryptData = (data) => {
  return CryptoJS.AES.encrypt(JSON.stringify(data), ENCRYPTION_SECRET).toString();
};

// Decrypt Data
const decryptData = (encryptedData) => {
  const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_SECRET);
  return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
};

const encryptToken = (token) => {
  return CryptoJS.AES.encrypt(token, ENCRYPTION_KEY).toString();
};

// Decrypt function (convert binary format back to JWT)
const decryptToken = (encryptedToken) => {
  const bytes = CryptoJS.AES.decrypt(encryptedToken, ENCRYPTION_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};

const generateRefreshToken = (user) => {
  return jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' }); // 7-day refresh token
};
// Login route
userLoginRoute.post('/', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.type }, // `type` is your role field
      process.env.JWT_SECRET,
      { expiresIn: '120d' }
    );

    res.cookie('token', token);
    res.cookie('main_dataencrypt', encryptData({
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      profilePic: user.profilePic,
      createdAt: user.createdAt,
      user_id: user.user_id
    }), { secure: true });
    res.json({
      success: true,
      user: {
       id: user.id,
      email: user.email,
      full_name: user.full_name,
      profilePic: user.profilePic,
      createdAt: user.createdAt,
      user_id: user.user_id
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

userLoginRoute.post("/logout", (req, res) => {
  res.clearCookie('token');
  res.clearCookie('main_dataencrypt');
  res.json({ isError: false, message: "Logout successful" });
});

const authenticateToken = (req, res, next) => {
  const encryptedToken = req.cookies.accessToken; // Read from HTTP-only cookies

  if (!encryptedToken) return res.status(401).json({ success: false, message: "Access denied" });

  try {
    const token = decryptToken(encryptedToken); // Decrypt binary token
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) return res.status(403).json({ success: false, message: "Invalid token" });
      req.user = user;
      next();
    });
  } catch (error) {
    return res.status(403).json({ success: false, message: "Invalid token format" });
  }
};


userLoginRoute.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(400).json({ success: false, message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ success: false, message: "Invalid credentials" });

    // Generate Tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Encrypt Tokens & User Details
    const encryptedAccessToken = encryptData(accessToken);
    const encryptedRefreshToken = encryptData(refreshToken);
    const encryptedUserData = encryptData({
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      profilePic: user.profilePic,
      createdAt: user.createdAt,
    });

    // Store in HTTP-Only Secure Cookies
    res.cookie("token", encryptedAccessToken);
    res.cookie("refreshToken", encryptedRefreshToken);
    res.cookie("userData", encryptedUserData);

    res.json({ success: true, message: "Login successful" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});


userLoginRoute.post('/api/refresh-token', (req, res) => {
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



// Google OAuth routes
userLoginRoute.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email'],
}));

userLoginRoute.get('/google/callback', passport.authenticate('google', {
  failureRedirect: '/auth/sign-in',
}), async (req, res) => {
  // Create a token
  const token = jwt.sign({ id: req.user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });

  res.redirect('/');
});

module.exports = userLoginRoute;
