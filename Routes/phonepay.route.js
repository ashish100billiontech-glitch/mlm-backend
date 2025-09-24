const { sequelize, paymentOrder, user, vendorlist } = require("../models");
const express = require("express");
const PhonePayRoute = express.Router();
const axios = require('axios');
const crypto = require('crypto');
const { error } = require("console");
const { Op } = require("sequelize");
require("dotenv").config();
const { Env, StandardCheckoutClient, StandardCheckoutPayRequest } = require("pg-sdk-node");
const payMail = require("../helpers/payMail");

const clientId = process.env.PHONEPE_CLIENT_ID
const clientSecret = process.env.PHONEPE_CLIENT_SECRET
const clienVersion = 1
const env = Env.SANDBOX;


const client = StandardCheckoutClient.getInstance(clientId, clientSecret, clienVersion, env)


PhonePayRoute.post("/create-order", async (req, res) => {
    try {
        const { amount, transaction_id, user_id, user_phone, vendor, user_email, item, phone } = req.body;

        if (!amount) {
            return res.status(400).send("Amount is required")
        }


        const metadata = {
            user_id,
            phone: phone,
            user_email,
            user_phone,
            vendor: vendor || "N/A",
            item: item || "N/A",
        };

        const encodedData = Buffer.from(JSON.stringify(metadata)).toString("base64");

        const redirectUrl = `https://100billionrealestate.com/payment-pay/check-status?merchantOrderId=${transaction_id}&data=${encodedData}`

        const request = StandardCheckoutPayRequest.builder()
            .merchantOrderId(transaction_id)
            .amount(amount)
            .redirectUrl(redirectUrl)
            .build()

        const response = await client.pay(request)
        return res.json({
            checkoutPageUrl: response.redirectUrl
        })

    } catch (error) {
        console.log(error)
    }
})


PhonePayRoute.get('/check-status', async (req, res) => {
    const { merchantOrderId, data } = req.query;

    if (!merchantOrderId) {
        return res.status(400).send("Missing merchantOrderId");
    }

    let user_id = "Unknown", phone = "N/A", vendor = "N/A", user_phone = "N/A", user_email = "N/A", item = "N/A";
    if (data) {
        try {
            const decoded = JSON.parse(Buffer.from(data, 'base64').toString('utf-8'));
            user_id = decoded.user_id;
            phone = decoded.phone;
            user_email = decoded.user_email;
            user_phone = decoded.user_phone;
            vendor = decoded.vendor;
            item = decoded.item;
        } catch (err) {
            console.error("Error decoding payment metadata", err.message);
        }
    }

    try {
        const response = await client.getOrderStatus(merchantOrderId);
        const status = response.state;

        if (status === "COMPLETED") {
            // ✅ Check if record already exists
            let existing = await paymentOrder.findOne({ where: { transaction_id: merchantOrderId } });

            if (!existing) {
                // ✅ Create record only after successful payment
                await paymentOrder.create({
                    transaction_id: merchantOrderId,
                    amount: response.amount,
                    currency: "INR",
                    user_id,
                    vendor,
                    payment_mode: "Online",
                    user_phone: user_phone,
                    phone,
                    position: "online",
                    time: new Date().toISOString(),
                    start: new Date().toISOString(),
                    status: "Success",
                    payment_capture: true,
                    user_email,
                    item,
                });
                const adminHtml = `
            <div style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #F6F6F6;">
                <table align="center" width="600" cellpadding="0" cellspacing="0" border="0"
                    style="background-color: #FFFFFF; border-radius: 5px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                    <tr>
                        <td style="padding: 20px;">
                            <img src="https://100billiontech.com/static/media/100BILLION_TECH_name.aad194ea6504959b3f99.png"
                                alt="Fat Squirrel Logo" style="display: block; max-width: 150px;">
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #ffb100; padding: 10px 20px;">
                            <h1 style="margin: 0; font-size: 24px;">Hello Admin,</h1>
                            <p style="font-size: 16px; margin: 10px 0;">
                               You have new order by: <strong>${user_phone}</strong><br/>
                                <span style="margin-top:10px">Order ID: <strong>${merchantOrderId}</strong></span><br/>
                              <span style="margin-top:10px">  Amount: ₹<strong>${(response.amount / 100).toFixed(2)}</strong></span><br/>
                               <span style="margin-top:10px"> Email: <strong>${user_email}</strong></span><br/>
                               <span style="margin-top:10px"> Phone: <strong>${phone}</strong></span>
                            </p>
                            <p>Login to the admin panel to view more details.</p>
                            <div style="text-align: center; margin: 40px 20px 20px 20px;">
                    <a href="https://admin.100billiontech.com" target="_blank"
                        style="display: inline-block; font-size: 16px; font-weight: bold; padding: 10px 20px; border-radius: 10px; border: 1px solid #5E5D6B; background: white; color: #5E5D6B; text-decoration: none;">
                        View
                    </a>
                </div>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding: 20px; font-size: 12px; color: #646464;">
                            <p>This is an automated admin notification.</p>
                        </td>
                    </tr>
                </table>
            </div>
            `;

                const htmlTemplate = `
<div style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #F6F6F6;">
    <table align="center" width="600" cellpadding="0" cellspacing="0" border="0"
        style="background-color: #FFFFFF; border-radius: 5px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <tr>
            <td style="padding: 20px;">
                <img src="https://100billiontech.com/static/media/100BILLION_TECH_name.aad194ea6504959b3f99.png"
                    alt="Fat Squirrel Logo" style="display: block; max-width: 150px;">
            </td>
        </tr>
        <tr>
            <td style="background-color: #ffb100; padding: 10px 20px;">
                <p style="font-size: 12px; margin: 10px 0px 10px 0px;font-weight: 600;">
                   <span style="color: #5E5D6B;">Order ID:</span>  <span style="color: #747477;">${merchantOrderId}</span><br>
                 </p>
                <h1 style="margin: 0; font-size: 24px;">Hey ${user_phone},</h1>
                <p style="font-size: 16px; margin: 10px 0;">
                    Your order has been placed successfully. Our team will contact you shortly to confirm the details.
                    Thank you for choosing 100billion Tech.
                </p>
                <div style="text-align: center; margin: 40px 20px 20px 20px;">
                <a href="https://100billiontech.com/contact-us" target="_blank">
                    <span
                        style="display: inline-block; font-size: 16px; font-weight: bold; padding: 10px 20px; border-radius: 10px;border: 1px solid #5E5D6B; background: white; color: #5E5D6B;">Help & Support</span>        
                </a>
                </div>
            </td>
        </tr>
        <tr>
            <td align="center" style="padding: 20px; font-size: 12px; color: #646464;">
                <p>If you have any questions or complaints, please contact us.</p>
                <p>
                    <a href="https://100billiontech.com/terms-conditions" style="color: #003DFF;">Terms of Use</a> |
                    <a href="https://100billiontech.com/privacy-policy" style="color: #003DFF;">Privacy Policy</a> |
                    <a href="https://100billiontech.com/contact-us" style="color: #003DFF;">Contact Us</a>
                </p>
                <p>E-10 4th floor, Nemi Krishna Building, Jethwa Nagar Opposite Bajaj School, Kandivali West, 400067</p>
            </td>
        </tr>
    </table>
</div>
`; console.log(user_email)
                await payMail(user_email, "Your order with 100billion Tech is confirmed", htmlTemplate);
                await payMail("hbilliontech@gmail.com", `New Order Placed by ${user_phone}`, adminHtml);
                console.log("✅ Payment saved in DB (Success)");
            } else {
                // ✅ If already exists, just update
                await existing.update({
                    status: "Success",
                    payment_capture: true
                });
                console.log("✅ Existing payment updated to Success");
            }

            return res.redirect(`https://100billiontech.com/success/${merchantOrderId}`);
        } else {
            const failed = await paymentOrder.findOne({ where: { transaction_id: merchantOrderId } });
            if (!failed) {
                await paymentOrder.create({
                    transaction_id: merchantOrderId,
                    amount: response.amount,
                    currency: "INR",
                    user_id,
                    vendor,
                    payment_mode: "Online",
                    user_phone: user_phone,
                    phone,
                    position: "online",
                    time: new Date().toISOString(),
                    start: new Date().toISOString(),
                    status: "Failed",
                    payment_capture: false,
                    user_email,
                    item,
                });
                console.log("❌ Payment saved as Failed");
            }
            return res.redirect(`https://100billiontech.com/failure/${merchantOrderId}`);
        }

    } catch (error) {
        console.error("❌ Error checking payment status:", error.message);
        return res.status(500).send("Error verifying payment status");
    }
});

PhonePayRoute.post("/", async (req, res) => {
    try {
        const { transaction_id, amount, accesstime, user_phone, vendor } = req.body;
        console.log("Amount:", amount);

        // Start and end times calculation based on accesstime
        const accessTimeInt = parseInt(accesstime);
        let starttime = new Date();
        let endtime = new Date();
        if (!isNaN(accessTimeInt) && accessTimeInt > 1) {
            endtime.setHours(starttime.getHours() + (24 * accessTimeInt));
        } else {
            endtime.setHours(starttime.getHours() + 24);
        }

        const starttimeString = starttime.toISOString();
        const endtimeString = endtime.toISOString();
        console.log('Start Time:', starttimeString);
        console.log('End Time:', endtimeString);

        // Payment data object
        const data = {
            merchantId: process.env.MERCHANTUID,  // Ensure this is correct
            merchantTransactionId: transaction_id,
            merchantUserId: "MUID123",
            amount: amount,
            redirectUrl: `http://localhost:8000/payment-pay/status?id=${transaction_id}`,
            redirectMode: 'POST',
            callbackUrl: 'https://webhook.site/a9e4c570-a1b8-4ebd-ae07-c41a21ebc329',
            paymentInstrument: {
                type: 'PAY_PAGE'
            }
        };
        const key = process.env.SALTKEY;  // Ensure this is correct
        const keyIndex = 1;

        // Convert data to base64
        const payload = JSON.stringify(data);
        const payloadMain = Buffer.from(payload).toString("base64");
        console.log("Payload (Base64):", payloadMain);

        // Checksum calculation
        const stringToHash = `${payloadMain}/pg/v1/pay${key}`;
        console.log("String to Hash:", stringToHash);
        const sha256 = crypto.createHash('sha256').update(stringToHash).digest('hex');
        const checksum = `${sha256}###${keyIndex}`;
        console.log("Checksum:", checksum);

        // PhonePe API URL
        const prod_URL = "https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/pay";

        // Send the payment request to PhonePe
        const response = await axios.post(prod_URL, {
            request: payloadMain
        }, {
            headers: {
                accept: 'application/json',
                'Content-Type': 'application/json',
                'X-VERIFY': checksum
            }
        });

        const redirectUrl = response.data.data.instrumentResponse.redirectInfo.url;
        console.log("Redirect URL:", redirectUrl);

        // Send the redirect URL back to the client
        res.status(200).send({
            msg: "Payment initiation successful",
            status: "success",
            redirectUrl
        });

    } catch (error) {
        console.error("Error in Payment Route:", error.message);
        if (error.response) {
            console.error("Response Status:", error.response.status);
            console.error("Response Data:", error.response.data);
        }
        res.status(500).json({ msg: "Payment initiation failed", status: "error", error: error.message });
    }
});


PhonePayRoute.post("/status", async (req, res) => {
    try {
        const merchantTransactionId = req.query.id;
        const merchantId = process.env.MERCHANTUID;
        const key = process.env.SALTKEY;
        const keyIndex = 1;

        const string = `/pg/v1/status/${merchantId}/${merchantTransactionId}${key}`;
        const sha256 = crypto.createHash('sha256').update(string).digest('hex');
        const checksum = `${sha256}###${keyIndex}`;

        const statusUrl = `https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/status/${merchantId}/${merchantTransactionId}`;

        const response = await axios.get(statusUrl, {
            headers: {
                accept: 'application/json',
                'Content-Type': 'application/json',
                "X-VERIFY": checksum,
                "X-MERCHANT-ID": merchantId
            }
        });

        const responseCode = response.data?.data?.responseCode;
        const localData = await paymentOrder.findOne({ where: { transaction_id: merchantTransactionId } });

        if (responseCode === "SUCCESS") {
            if (localData) {
                await localData.update({
                    status: "Success",
                    payment_capture: true
                });
                console.log("✅ Payment marked successful in DB");
            }
            return res.redirect(`http://localhost:3000/success/${merchantTransactionId}`);
        } else {
            if (localData) {
                await localData.update({
                    status: "Failed",
                    payment_capture: false
                });
                console.log("❌ Payment marked failed in DB");
            }
            return res.redirect(`http://localhost:3000/failure/${merchantTransactionId}`);
        }

    } catch (error) {
        console.error("Error during status check:", error.message);
        return res.status(500).send({
            isError: true,
            message: "Internal Server Error",
            error: error.message
        });
    }
});




// PhonePayRoute.post("/status", async (req, res) => {
//     try {
//         const merchantTransactionId = req.query.id;
//         const merchantId = process.env.MERCHANTUID;
//         const keyIndex = 1;
//         const key = process.env.SALTKEY;

//         const string = `/pg/v1/status/${merchantId}/${merchantTransactionId}${key}`;
//         const sha256 = crypto.createHash('sha256').update(string).digest('hex');
//         const checksum = `${sha256}###${keyIndex}`;

//         const prod_URL = `https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/status/${merchantId}/${merchantTransactionId}`;

//         const response = await axios.get(prod_URL, {
//             headers: {
//                 accept: 'application/json',
//                 'Content-Type': 'application/json',
//                 "X-VERIFY": checksum,
//                 "X-MERCHANT-ID": merchantId
//             }
//         });

//         // If success, store payment
//         if (response.data.success) {
//             const localData = await paymentOrder.findOne({
//                 where: { transaction_id: merchantTransactionId }
//             });

//             // If not already saved
//             if (!localData) {
//                 const paymentData = JSON.parse(Buffer.from(req.body.request || "", 'base64').toString()); // decode if payload present

//                 await paymentOrder.create({
//                     transaction_id: merchantTransactionId,
//                     amount: response.data.data.amount,
//                     currency: "INR",
//                     user_id: paymentData?.user_id || "unknown",
//                     movie: paymentData?.movie || "",
//                     vendor: paymentData?.vendor || "",
//                     payment_mode: "Online",
//                     payment_capture: true,
//                     user_phone: paymentData?.user_phone || "",
//                     position: "online",
//                     status: "Success",
//                     time: new Date().toISOString(),
//                     start: new Date().toISOString()
//                 });

//                 console.log("✅ Payment recorded in DB");
//             }

//             return res.redirect(`http://localhost:3000/success`);
//         } else {
//             return res.redirect("http://localhost:3000/failure");
//         }

//     } catch (error) {
//         console.error("Error during status check:", error.message);
//         return res.status(500).send({
//             isError: true,
//             message: "Internal Server Error",
//             error: error.message
//         });
//     }
// });


PhonePayRoute.post("/check-pay", async (req, res) => {
    try {
        const { transaction_id, amount, currency, position, time, user_id, movie, vendor, payment_mode, payment_capture, accesstime, user_phone, status } = req.body;

        // Check if transaction_id already exists
        const existingTransaction = await paymentOrder.findOne({ where: { transaction_id } });

        if (existingTransaction) {
            return res.status(400).json({
                isError: true,
                message: "Transaction ID already exists.",
            });
        }

        // Calculate start and end times based on accesstime
        let starttime = new Date();


        const starttimeString = starttime.toISOString();

        // const userEmail = await user.findOne({ where: { phone: user_phone } });

        // const vendorEmail = await vendorlist.findOne({ where: { user_name: vendor } });

        const payments = await paymentOrder.create({
            transaction_id,
            amount,
            position,
            time,
            payment_capture,
            currency,
            user_id,
            movie,
            vendor,
            payment_mode,
            user_phone,
            start: starttimeString,    // Store end time
            status
        });

        // const userMessage = `Dear ${userEmail.name},
        // Your order has been successfully placed. You can watch the movie (${movie}) till ${new Date(payments.end)}`;

        // // await sendEmail(`${userEmail.email}`, "Divya-Drishti-Player movie buy", userMessage);

        // const vendorMessage = `Dear ${vendorEmail.user_name},
        // A ticket has been purchased by a user (${userEmail.name}), and the price of payment is ${payments.amount / 100}, regards divyadrishtiplayer.com`;

        // await sendEmail(`${vendorEmail.email}`, "Divya-Drishti-Player movie purchased", vendorMessage);

        res.status(200).json({
            isError: false,
            payments
        });

    } catch (error) {
        res.status(500).send({
            isError: true,
            message: "Internal Server Error",
            error: error.message
        });
    }
});

PhonePayRoute.post('/check-payment-status', async (req, res) => {
    try {
        const { user_id, movie } = req.body;

        const payment = await paymentOrder.findOne({
            where: {
                user_phone: user_id,
                movie: movie,
                end: {
                    [Op.gt]: new Date() // Check if the current date is before the end time
                }
            }
        });

        if (payment) {
            const currentTime = new Date();
            console.log("Current Time:", currentTime);
            console.log("Payment End Time:", payment.end);

            if (currentTime >= new Date(payment.end)) {
                // If current time is greater than or equal to end time, hasAccess should be false
                res.json({
                    isError: false,
                    hasAccess: false,
                    payment
                });
            } else {
                // If current time is before end time, hasAccess is true
                res.json({
                    isError: false,
                    hasAccess: true,
                    payment
                });
            }
        } else {
            // No active payment found
            res.json({
                isError: false,
                hasAccess: false
            });
        }
    } catch (error) {
        console.error("Error checking payment status:", error);
        res.status(500).json({
            isError: true,
            message: "Internal Server Error"
        });
    }
});




PhonePayRoute.get("/order/:id", async (req, res) => {
    try {
        let userId = req.params.id;
        const data = await paymentOrder.findOne({ where: { transaction_id: userId } })

        return res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        console.log(error)
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})

PhonePayRoute.get("/get/order/:id", async (req, res) => {
    try {
        let userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const data = await paymentOrder.findOne({})
            return res.status(200).json({
                isError: false,
                data,
            })
        }
    } catch (error) {
        console.log(error)
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})



// ............ for payment route
// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature === razorpay_signature) {
//         // ✅ Update status to Success
//         await paymentEquip.update(
//             { status: "Success" },
//             { where: { order_id: razorpay_order_id } }
//         );




//         // ✅ Fetch the full order to get main_id and user_name
//         const order = await paymentEquip.findOne({
//             where: { order_id: razorpay_order_id }
//         });



//         await MemberReg.update(
//             { statusPay: "Active" },
//             { where: { user_id: order.user_id } }
//         )

//         const memberreg = await MemberReg.findOne({
//             where: {
//                 user_id: order.user_id,
//                 statusPay: "Active"
//             }
//         })
//         await Referer.create({
//             user_id: order.user_id,
//             full_name: order.user_name,
//             main_id: order.main_id,
//             pay_id: razorpay_order_id,
//             // in somecase if user is not created then it will give user same_id
//             referred_by: memberreg?.referenceId || order?.refer_id,
//             // so here if purchase_id is not created then it wil get it from memberreg
//             purchase_id: order.purchase_id || memberreg?.referIDOther
//         })
//         const referrerId = memberreg?.referenceId || order?.refer_id;

//         const level0Success = await sequelize.query(`
//   SELECT r.*, p.amountafterdiscount
//   FROM Referer r
//   INNER JOIN paymentequips p ON p.order_id = r.pay_id
//   WHERE r.referred_by = :referrerId AND p.status = 'Success'
// `, {
//             replacements: { referrerId },
//             type: sequelize.QueryTypes.SELECT
//         });

//         const allSuccessLevel0 = level0Success;
//         const totalSuccess = allSuccessLevel0.length;
//         const pairs = Math.floor(totalSuccess / 3);

//         if (pairs > 0) {
//             const existingPair = await PairCount.findOne({ where: { user_id: referrerId } });

//             if (!existingPair) {
//                 // First ever pair → SpotPayment happens
//                 const firstTwo = allSuccessLevel0.slice(0, 2); // Take first 2 only

//                 const totalAmount = firstTwo.reduce((sum, t) => sum + parseFloat(t.amountafterdiscount || 0), 0);
//                 const halfAmount = totalAmount * 0.5;
//                 const spotCommission = halfAmount * 0.1;
//                 const tds = spotCommission * 0.1;
//                 const finalAmount = spotCommission - tds;

//                 await SpotPayment.create({
//                     user_id: referrerId,
//                     total_amount: totalAmount,
//                     percentage_amount: halfAmount,
//                     spotcommission: spotCommission,
//                     tds: tds,
//                     final_amount: finalAmount,
//                     pair_count: 1,
//                     level: 0,
//                 });

//                 await PairCount.create({ user_id: referrerId, total_pairs: 1 });

//             } else if (existingPair.total_pairs < pairs) {
//                 // Already rewarded → only increment pairs
//                 await PairCount.update(
//                     { total_pairs: pairs },
//                     { where: { user_id: referrerId } }
//                 );
//             }
//         }


//         if (order && order.main_id) {
//             let parsedItems = [];
//             try {
//                 parsedItems = typeof order.cart_products === "string"
//                     ? JSON.parse(order.cart_products)
//                     : Array.isArray(order.cart_products)
//                         ? order.cart_products
//                         : [];
//             } catch (err) {
//                 console.error("❌ Error parsing cart_products:", err);
//             }

//             const devices = await UserDevice.findAll({
//                 where: { user_id: order.main_id },
//                 attributes: ['deviceToken']
//             });

//             const tokens = devices.map(d => d.deviceToken).filter(Boolean);

//             if (tokens.length > 0) {
//                 const title = "New Paid Order";
//                 const body = `✅ ${order.user_name || 'A customer'} has completed a payment successfully.`;
//                 await NotificationService.sendMutipleNotification(tokens, title, body);
//             }
//         }

//         return res.status(200).json({ success: true, message: "Payment verified successfully" });
//     } else {
//         // ❌ Update status to Failed
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );


//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }
// });

module.exports = PhonePayRoute;
