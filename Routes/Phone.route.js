const express = require('express');
const axios = require('axios');
const dotenv = require('dotenv');
const { v4: uuidv4 } = require('uuid');
const PhoneRoute=express.Router();

dotenv.config();
const app = express();
app.use(express.json());

let cachedToken = null;

// 🔐 Get Access Token
const getAccessToken = async () => {
  if (cachedToken) return cachedToken;

  const { data } = await axios.post(
    'https://api-preprod.phonepe.com/apis/pg-sandbox/oauth/token',
    {
      clientId: process.env.PHONEPE_CLIENT_ID,
      clientSecret: process.env.PHONEPE_CLIENT_SECRET,
      clientVersion: parseInt(process.env.PHONEPE_CLIENT_VERSION),
    },
    {
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );

  cachedToken = data.token;
  setTimeout(() => (cachedToken = null), 1000 * 60 * 30); // Clear in 30 mins
  return cachedToken;
};



// ✅ Initiate Payment
PhoneRoute.post('/phonepe/initiate', async (req, res) => {
  try {
    const accessToken = await getAccessToken();
    const transactionId = uuidv4();

    const body = {
      merchantId: process.env.PHONEPE_CLIENT_ID,
      merchantTransactionId: transactionId,
      merchantUserId: req.body.userId || 'user@example.com',
      amount: req.body.amount || 10000,
      redirectUrl: process.env.REDIRECT_URL,
      redirectMode: 'POST',
      callbackUrl: process.env.CALLBACK_URL,
      templateId: process.env.PHONEPE_TEMPLATE_ID, // ✅ Required
      paymentInstrument: {
        type: 'PAY_PAGE',
      },
    };

    const response = await axios.post(
      'https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v2/initiate',
      body,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const redirectUrl = response.data.data.instrumentResponse.redirectInfo.url;
    return res.json({ redirectUrl, transactionId });
  } catch (error) {
    const errData = error?.response?.data || error.message;
    console.error("PhonePe Error:", errData);
    return res.status(500).json({ error: 'Failed to initiate payment', detail: errData });
  }
});


// 📦 Order Status
PhoneRoute.get('/phonepe/status/:transactionId', async (req, res) => {
  try {
    const accessToken = await getAccessToken();
    const transactionId = req.params.transactionId;
    const merchantId = process.env.PHONEPE_CLIENT_ID;

    const response = await axios.get(
      `${process.env.PHONEPE_BASE_URL}/pg/v2/status/${merchantId}/${transactionId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return res.json(response.data);
  } catch (error) {
    console.error(error?.response?.data || error.message);
    return res.status(500).json({ error: 'Failed to check status' });
  }
});

// 🔁 Refund (Optional)
PhoneRoute.post('/phonepe/refund', async (req, res) => {
  try {
    const accessToken = await getAccessToken();
    const {
      originalTransactionId,
      amount,
      userId = 'user@example.com',
    } = req.body;

    const refundTransactionId = uuidv4();

    const body = {
      merchantId: process.env.PHONEPE_CLIENT_ID,
      merchantUserId: userId,
      originalTransactionId,
      merchantTransactionId: refundTransactionId,
      amount,
    };

    const response = await axios.post(`${process.env.PHONEPE_BASE_URL}/pg/v2/refund`, body, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return res.json({ message: 'Refund requested', data: response.data });
  } catch (error) {
    console.error(error?.response?.data || error.message);
    return res.status(500).json({ error: 'Refund failed' });
  }
});

// 🚀 Start server
module.exports=PhoneRoute
