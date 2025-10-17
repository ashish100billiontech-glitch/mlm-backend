const { sequelize, paymentEquip, OrderCounter, UserDevice, couponUsage, Customer, MemberReg, NewInvoice, Admin, cart, GroupedProduct, SimpleProduct, VariableProduct, AffiliateProduct, referer, Referer, SpotPayment, PairCount } = require("../models");
const express = require("express")
const PaymentRoute = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const NotificationService = require("../service/NotificationService");
const generateInvoicePdfBuffer = require("../util/generateInvoicePdfBuffer");
const nodemailer = require("nodemailer");
const fs = require("fs");
const generateRecieptPdfBuffer = require("../util/generateRecieptPdfBuffer");
const { Op } = require("sequelize");

// const sendEmail = require("../utils/sendMail")
// const fast2sms = require("fast-two-sms");
require("dotenv").config();
const instance = new Razorpay({
    key_id: "rzp_test_zEWr4dOpfx4w2F",
    key_secret: "Iaz0rwV6PkNLki4xNkmRJJew"
});

const generateOrderId = async () => {
    const [counter, created] = await OrderCounter.findOrCreate({
        where: { id: 1 },
        defaults: { lastOrderNumber: 1 }
    });

    const nextNumber = counter.lastOrderNumber + 1;
    await counter.update({ lastOrderNumber: nextNumber });

    return `EO${nextNumber}`;
};

PaymentRoute.post("/", async (req, res) => {
    try {
        const {
            user_id,
            user_name,
            cart_products,
            description,
            billing_address,
            shipping_address,
            couponapplied,
            coupon_code,
            discountprice,
            amountbeforediscount,
            amountafterdiscount,
            main_id,
            deliveryCharge,
            payment_mode,
            totalAmountbeforePay,
            remaining_amount,
            main_name,
            purchase_id,
            refer_id,
            referenceId
        } = req.body;

        // ✅ Check if user already placed 3 orders
        console.log(refer_id)
        // ✅ Check if referrer already completed 3 pairs at Level 1
        const userOrdersCount = await SpotPayment.findOne({
            where: { user_id: refer_id , level: 1 }
        });


        
        console.log(userOrdersCount)
        // 3 pairs = 9 referrals
        if (userOrdersCount) {
            return res.status(403).json({
                success: false,
                message: "Referral ID limit exceed"
            });
        }



        const order_id = await generateOrderId();
        const currency = "INR";

        const order = await instance.orders.create({
            amount: Number(amountafterdiscount) * 100, // convert to paise
            currency,
            receipt: order_id,
            payment_capture: 1, // auto capture
        });

        // Save initial order with "Pending" status
        await paymentEquip.create({
            order_id: order.id,
            receipt_id: order.receipt,
            user_id,
            user_name,
            amountbeforediscount,
            amountafterdiscount,
            cart_products,
            billing_address,
            shipping_address,
            couponapplied,
            coupon_code,
            discountprice,
            description,
            currency: order.currency,
            payment_capture: order.payment_capture,
            status: "Pending",
            main_id,
            main_name,
            deliveryCharge,
            payment_mode,
            totalAmountbeforePay,
            remaining_amount,
            purchase_id,
            refer_id
        });

        // ✅ Log coupon usage
        if (couponapplied && coupon_code) {
            await couponUsage.create({
                coupon_code,
                person_name: user_name,
                person_id: user_id,
                pricing_plan: "Ecommerce",
                mobile: billing_address?.number || "",
            });
        }

        res.status(200).json({
            success: true,
            razorpay_order: order,
            order_id: order.id,
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false, message: "Payment initialization failed" });
    }
});


PaymentRoute.post("/paydelivery", async (req, res) => {
    try {
        const {
            user_id,
            user_name,
            cart_products,
            billing_address,
            shipping_address,
            couponapplied,
            coupon_code,
            discountprice,
            amountbeforediscount,
            amountafterdiscount,
            remaining_amount,
            main_id,
            main_name,
            deliveryCharge,
            payment_mode,
            totalAmountbeforePay
        } = req.body;
        const receipt_id = await generateUniqueReceiptId();
        const order_id = await generateOrderId();
        // Save initial order with "Pending" status
        const payment = await paymentEquip.create({
            order_id: receipt_id,
            receipt_id: order_id,
            user_id,
            user_name,
            amountbeforediscount,
            amountafterdiscount,
            cart_products,
            billing_address,
            shipping_address,
            couponapplied,
            coupon_code,
            discountprice,
            remaining_amount,
            status: "Pending",
            payment_mode,
            main_id,
            deliveryCharge,
            totalAmountbeforePay,
            main_name
        });

        // Save initial order with "Pending" status


        // ✅ NEW: Apply coupon if present
        if (couponapplied && coupon_code) {

            await couponUsage.create({
                coupon_code,
                person_name: user_name,
                person_id: user_id,
                pricing_plan: "Ecommerce", // or from context
                mobile: billing_address?.number || "", // adjust as per your data
            });
            console.log("Coupon usage logged.");

        }

        const customer = await Customer.findOne({ where: { customer_id: user_id } });

        if (customer) {
            const updatedFields = {};

            // Validate and structure billingAddress
            if (billing_address && typeof billing_address === 'object') {
                const validBilling = {
                    attention: billing_address.attention || "",
                    country: billing_address.country || "",
                    address: billing_address.new_address || "",
                    city: billing_address.city || "",
                    state: billing_address.state || "",
                    pincode: billing_address.pincode || "",
                    number: billing_address.number || "",
                };
                updatedFields.billingAddress = validBilling;
            }

            // Validate and structure shippingAddress
            if (shipping_address && typeof shipping_address === 'object') {
                const validShipping = {
                    attention: shipping_address.attention || "",
                    country: shipping_address.country || "",
                    address: shipping_address.address || "",
                    city: shipping_address.city || "",
                    state: shipping_address.state || "",
                    pincode: shipping_address.pincode || "",
                    number: shipping_address.number || "",
                };
                updatedFields.shippingAddress = validShipping;
            }

            // Only update if address data exists
            if (Object.keys(updatedFields).length > 0) {
                await customer.update(updatedFields);
                console.log("✅ Customer billing/shipping address updated.");
            }
        }


        // const devices = await UserDevice.findAll({
        //     where: { user_id:main_id },
        //     attributes: ['deviceToken']
        // });

        // const tokens = devices.map(d => d.deviceToken).filter(Boolean);

        // if (tokens.length > 0) {
        //     const title = "New Order";
        //     const body = `Order from ${user_name || 'User'} has been arrived.`;
        //     await NotificationService.sendMutipleNotification(tokens, title, body);
        // }

        res.status(200).json({
            success: true,
            razorpay_order: payment,
            order_id: payment.order_id,
        });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false, message: "Payment initialization failed" });
    }
});

const calculateSpotPayment = async (referrerId) => {
    const downlines = await sequelize.query(`
    WITH RECURSIVE tree AS (
      SELECT 
        r.id,
        r.purchase_id,
        r.full_name,
        r.referred_by,
        r.pay_id,
        CAST(r.id AS CHAR) AS visited_ids,
        r.purchase_id AS path,
        0 AS level,

        p.order_id,
        p.amountafterdiscount,
        p.payment_mode,
        p.status,
        p.delivery_date

      FROM Referer r
      INNER JOIN paymentequips p ON p.order_id = r.pay_id
      WHERE r.referred_by = :referrerId

      UNION ALL

      SELECT 
        r.id,
        r.purchase_id,
        r.full_name,
        r.referred_by,
        r.pay_id,
        CONCAT(tree.visited_ids, ',', r.id),
        CONCAT(tree.path, ' -> ', r.purchase_id),
        tree.level + 1,

        p.order_id,
        p.amountafterdiscount,
        p.payment_mode,
        p.status,
        p.delivery_date

      FROM Referer r
      INNER JOIN paymentequips p ON p.order_id = r.pay_id
      INNER JOIN tree ON r.referred_by = tree.purchase_id
      WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
    )
    SELECT * FROM tree ORDER BY level;
  `, {
        replacements: { referrerId },
        type: sequelize.QueryTypes.SELECT
    });

    const allSuccessLevel0 = downlines.filter(
        (d) => d.level === 0 && d.status === "Success"
    );

    const pairs = Math.floor(allSuccessLevel0.length / 3);

    for (let i = 0; i < pairs; i++) {
        const trio = allSuccessLevel0.slice(i * 3, i * 3 + 3);

        const totalAmount = trio.reduce((sum, t) => sum + parseFloat(t.amountafterdiscount || 0), 0);
        const halfAmount = totalAmount * 0.5;
        const tds = halfAmount * 0.1;
        const finalAmount = halfAmount - tds;

        await SpotPayment.create({
            user_id: referrerId,
            total_amount: totalAmount,
            percentage_amount: halfAmount,
            tds: tds,
            final_amount: finalAmount,
            pair_count: 1,
            level: 0,
        });

        await PairCount.increment("total_pairs", {
            by: 1,
            where: { user_id: referrerId },
        });
    }

    return pairs;
};



PaymentRoute.post("/getquote", async (req, res) => {
    try {
        const {
            user_id,
            user_name,
            cart_products,
            billing_address,
            shipping_address,
            couponapplied,
            coupon_code,
            discountprice,
            amountbeforediscount,
            amountafterdiscount,
            remaining_amount,
            main_id,
            main_name,
            deliveryCharge,
            payment_mode,
            totalAmountbeforePay,
            mobile,
            email,
            guestVeg,
            guestNonVeg,
            gstamount, gstpercent, delivery_date
        } = req.body;

        const order_id = await generateOrderId();


        // Save initial order with "Pending" status
        await paymentEquip.create({
            order_id: order_id,
            receipt_id: order_id,
            user_id,
            user_name,
            amountbeforediscount,
            amountafterdiscount,
            cart_products,
            billing_address,
            shipping_address,
            couponapplied,
            coupon_code,
            discountprice,
            remaining_amount,
            delivery_date,
            status: "Pending",
            payment_mode,
            main_id,
            deliveryCharge,
            totalAmountbeforePay,
            main_name,
            mobile,
            email,
            guestVeg,
            guestNonVeg,
            gstamount, gstpercent
        });

        res.status(200).json({
            success: true,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature !== razorpay_signature) {
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );
//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }

//     await paymentEquip.update({ status: "Success" }, { where: { order_id: razorpay_order_id } });
//     const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

//     await MemberReg.update({ statusPay: "Active" }, { where: { user_id: order.user_id } });

//     const memberreg = await MemberReg.findOne({
//         where: { user_id: order.user_id, statusPay: "Active" }
//     });

//     const referred_by = memberreg?.referenceId || order?.refer_id;
//     const purchase_id = order.purchase_id || memberreg?.referIDOther;


//     if (referred_by) {
//         await Referer.create({
//             user_id: order.user_id,
//             full_name: order.user_name,
//             main_id: order.main_id,
//             pay_id: razorpay_order_id,
//             referred_by,
//             purchase_id
//         });
//     }


//     const rewardTiers = [
//         { minPairs: 1e6, commissionRate: 0.01 },
//         { minPairs: 1e5, commissionRate: 0.015 },
//         { minPairs: 1e4, commissionRate: 0.03 },
//         { minPairs: 1e3, commissionRate: 0.05 },
//         { minPairs: 100, commissionRate: 0.05 },
//         { minPairs: 1, commissionRate: 0.10 }
//     ];

//     const processUpline = async (start_purchase_id) => {
//         let current = start_purchase_id;
//         const visited = new Set();

//         while (current && !visited.has(current)) {
//             visited.add(current);

//             const upliner = await Referer.findOne({ where: { purchase_id: current } });
//             if (!upliner || !upliner.purchase_id) break;

//             const uplinerReferrer = upliner.purchase_id;


//             const treeReferrals = await sequelize.query(`
//     WITH RECURSIVE tree (
//         id, user_id, pay_id, purchase_id,
//         amountafterdiscount, level, visited_ids
//     ) AS (
//         SELECT
//             r.id, r.user_id, r.pay_id, r.purchase_id,
//             p.amountafterdiscount,
//             0 AS level,
//             CAST(r.id AS CHAR) AS visited_ids
//         FROM Referer r
//         LEFT JOIN paymentequips p ON p.order_id = r.pay_id
//         WHERE r.referred_by = :referrerId
//           AND p.status = 'Success'
//           AND p.order_id IS NOT NULL

//         UNION ALL

//         SELECT
//             r.id, r.user_id, r.pay_id, r.purchase_id,
//             p.amountafterdiscount,
//             tree.level + 1,
//             CONCAT(tree.visited_ids, ',', r.id)
//         FROM Referer r
//         LEFT JOIN paymentequips p ON p.order_id = r.pay_id
//         INNER JOIN tree ON r.referred_by = tree.purchase_id
//         WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//           AND p.status = 'Success'
//           AND p.order_id IS NOT NULL
//     )
//     SELECT * FROM tree ORDER BY level;
// `, {
//                 replacements: { referrerId: uplinerReferrer },
//                 type: sequelize.QueryTypes.SELECT
//             });

//             const seenPayIds = new Set();
//             const levelGroups = {};

//             for (const ref of treeReferrals) {
//                 if (!ref.pay_id || seenPayIds.has(ref.pay_id)) continue;
//                 seenPayIds.add(ref.pay_id);

//                 const lvl = ref.level;
//                 if (!levelGroups[lvl]) levelGroups[lvl] = [];
//                 levelGroups[lvl].push(ref);
//             }

//             // Step 2: From each level, count only valid pairs (3 referrals = 1 pair)
//             let validRefs = [];
//             for (const lvl in levelGroups) {
//                 const group = levelGroups[lvl];
//                 const pairs = Math.floor(group.length / 3);
//                 if (pairs > 0) {
//                     const eligible = group.slice(0, pairs * 3);
//                     validRefs = [...validRefs, ...eligible];
//                 }
//             }

//             const totalPairsNow = Math.floor(validRefs.length / 3);
//             const pairCount = await PairCount.findOne({ where: { user_id: uplinerReferrer } });
//             const existingPairs = pairCount?.total_pairs || 0;
//             const newPairs = totalPairsNow - existingPairs;

//             if (newPairs > 0) {
//                 const newUsers = validRefs.slice(existingPairs * 3, totalPairsNow * 3);

//                 // Calculate total amount from newUsers
//                 // const totalAmount = newUsers.reduce((sum, ref) => sum + parseFloat(ref.amountafterdiscount || 0), 0);
//                 // const half = totalAmount * 0.5;

//                 const rewardTiers = [
//                     { minPairs: 1e6, commissionRate: 0.01 },
//                     { minPairs: 1e5, commissionRate: 0.015 },
//                     { minPairs: 1e4, commissionRate: 0.03 },
//                     { minPairs: 1e3, commissionRate: 0.05 },
//                     { minPairs: 100, commissionRate: 0.05 },
//                     { minPairs: 1, commissionRate: 0.10 }
//                 ];

//                 for (const tier of rewardTiers) {
//                     if (totalPairsNow >= tier.minPairs) {
//                         const alreadyPaid = await SpotPayment.findOne({
//                             where: { user_id: uplinerReferrer, pair_count: tier.minPairs }
//                         });
//                         if (!alreadyPaid) {
//                             let totalAmount = 0;
//                             for (let i = 0; i < newUsers.length; i += 3) {
//                                 const firstTwo = newUsers.slice(i, i + 2);
//                                 totalAmount += firstTwo.reduce((sum, ref) => sum + parseFloat(ref.amountafterdiscount || 0), 0);
//                             }

//                             const half = totalAmount * 0.5;
//                             const commission = half * tier.commissionRate;
//                             const tds = commission * 0.10;
//                             const final = commission - tds;

//                             await SpotPayment.create({
//                                 user_id: uplinerReferrer,
//                                 total_amount: totalAmount,
//                                 percentage_amount: half,
//                                 spotcommission: commission,
//                                 tds,
//                                 final_amount: final,
//                                 pair_count: tier.minPairs,
//                                 level: 0,
//                                 rewards_remark: "Rewards",
//                                 additional_rewards: tier.minPairs >= 100,
//                                 generalhealth: [100, 1e5].includes(tier.minPairs)
//                             });

//                             break; // Only one tier paid per time
//                         }
//                     }
//                 }

//                 if (!pairCount) {
//                     await PairCount.create({ user_id: uplinerReferrer, total_pairs: totalPairsNow });
//                 } else {
//                     await PairCount.update({ total_pairs: totalPairsNow }, {
//                         where: { user_id: uplinerReferrer }
//                     });
//                 }
//             }

//             current = upliner.referred_by;
//         }
//     };


//     if (purchase_id) {
//         await processUpline(purchase_id);
//     }

//     // ─────────────────────────────── Notifications ───────────────────────────────
//     if (order && order.main_id) {
//         let parsedItems = [];
//         try {
//             parsedItems = typeof order.cart_products === "string"
//                 ? JSON.parse(order.cart_products)
//                 : Array.isArray(order.cart_products) ? order.cart_products : [];
//         } catch (err) {
//             console.error("❌ Error parsing cart_products:", err);
//         }

//         const devices = await UserDevice.findAll({
//             where: { user_id: order.main_id },
//             attributes: ["deviceToken"]
//         });

//         const tokens = devices.map(d => d.deviceToken).filter(Boolean);

//         if (tokens.length) {
//             const title = "New Paid Order";
//             const body = `✅ ${order.user_name || "A customer"} has completed a payment successfully.`;
//             await NotificationService.sendMutipleNotification(tokens, title, body);
//         }
//     }

//     return res.status(200).json({ success: true, message: "Payment verified and referral chain updated" });
// });



// this logic is perfect but its not giving  below tree 
// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     /* ───────────────────── 1.  Payment verification ───────────────────── */
//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature !== razorpay_signature) {
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );
//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }

//     await paymentEquip.update(
//         { status: "Success" },
//         { where: { order_id: razorpay_order_id } }
//     );

//     const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

//     /* ───────────────────── 2.  Activate purchaser record ───────────────── */
//     await MemberReg.update(
//         { statusPay: "Active" },
//         { where: { user_id: order.user_id } }
//     );

//     const memberreg = await MemberReg.findOne({
//         where: { user_id: order.user_id, statusPay: "Active" }
//     });

//     /* ───────────────────── 3.  Create Referer row ──────────────────────── */
//     await Referer.create({
//         user_id: order.user_id,
//         full_name: order.user_name,
//         main_id: order.main_id,
//         pay_id: razorpay_order_id,
//         referred_by: memberreg?.referenceId || order?.refer_id || null,   // may be null
//         purchase_id: order.purchase_id || memberreg?.referIDOther
//     });

//     const referrerId = memberreg?.referenceId || order?.refer_id;
//     if (!referrerId) {
//         // buyer had no referrer → no further referral logic
//         return res.status(200).json({ success: true, message: "Payment verified successfully" });
//     }

//     /* ───────────────────── 4.  Fetch existing pair count ───────────────── */
//     const existingPair = await PairCount.findOne({ where: { user_id: referrerId } });

//     /* ───────────────────── 5.  Get *only* successful referrals where referred_by is present ──────────── */
//     const allSuccessLevel0 = await sequelize.query(
//         `SELECT r.*, p.amountafterdiscount
//      FROM Referer r
//      JOIN paymentequips p ON p.order_id = r.pay_id
//     WHERE r.referred_by = :referrerId
//       AND r.referred_by IS NOT NULL
//       AND TRIM(r.referred_by) <> ''
//       AND r.purchase_id IS NOT NULL
//       AND TRIM(r.purchase_id) <> ''
//       AND p.status = 'Success'
//  ORDER BY r.id ASC`,
//         {
//             replacements: { referrerId },
//             type: sequelize.QueryTypes.SELECT
//         }
//     );


//     const level0Success = allSuccessLevel0; // already filtered by SQL

//     /* ───────────────────── 6.  Reward‑tier definition ──────────────────── */
//     const rewardTiers = [
//         { minPairs: 1e6, commissionRate: 0.01 },
//         { minPairs: 1e5, commissionRate: 0.015 },
//         { minPairs: 1e4, commissionRate: 0.03 },
//         { minPairs: 1e3, commissionRate: 0.05 },
//         { minPairs: 100, commissionRate: 0.05 },
//         { minPairs: 1, commissionRate: 0.10 }
//     ];

//     /* ───────────────────── 7.  First‑ever pair handling ────────────────── */
//     if (!existingPair) {
//         if (level0Success.length > 2) {
//             const firstTwo = level0Success.slice(0, 2);
//             const totalAmount = firstTwo.reduce((s, t) => s + parseFloat(t.amountafterdiscount || 0), 0);
//             const halfAmount = totalAmount * 0.5;
//             const spotCommission = halfAmount * 0.10;
//             const tds = spotCommission * 0.10;
//             const finalAmount = spotCommission - tds;

//             const alreadyPaid = await SpotPayment.findOne({
//                 where: { user_id: referrerId, pair_count: 1 }
//             });

//             if (!alreadyPaid) {
//                 await SpotPayment.create({
//                     user_id: referrerId,
//                     total_amount: totalAmount,
//                     percentage_amount: halfAmount,
//                     spotcommission: spotCommission,
//                     tds,
//                     final_amount: finalAmount,
//                     pair_count: 1,
//                     level: 0
//                 });
//             }

//             await PairCount.create({ user_id: referrerId, total_pairs: 1 });
//         }
//     }
//     /* ───────────────────── 8.  Subsequent milestone rewards ────────────── */
//     else {
//         // Exclude every 3rd user (business rule)
//         const validUsers = allSuccessLevel0.filter((_, idx) => (idx + 1) % 3 !== 0);
//         const newPairs = Math.floor(validUsers.length / 2);
//         const alreadyCounted = existingPair.total_pairs;

//         if (newPairs > alreadyCounted) {
//             const usersToReward = validUsers.slice(alreadyCounted * 2, newPairs * 2);
//             const totalAmount = usersToReward.reduce((s, t) => s + parseFloat(t.amountafterdiscount || 0), 0);
//             const halfAmount = totalAmount * 0.5;
//             const pairsNow = newPairs;

//             // Pick the *highest* tier reached that has not yet been paid
//             let tier = null;
//             for (const t of rewardTiers) {
//                 if (pairsNow >= t.minPairs) {
//                     const paid = await SpotPayment.findOne({
//                         where: { user_id: referrerId, pair_count: t.minPairs }
//                     });
//                     if (!paid) { tier = t; break; }
//                 }
//             }

//             if (tier) {
//                 const spotCommission = halfAmount * tier.commissionRate;
//                 const tds = spotCommission * 0.10;
//                 const finalAmount = spotCommission - tds;

//                 const addRewards = tier.minPairs >= 100;
//                 const genHealth = [100, 1e5].includes(tier.minPairs);

//                 await SpotPayment.create({
//                     user_id: referrerId,
//                     total_amount: totalAmount,
//                     percentage_amount: halfAmount,
//                     spotcommission: spotCommission,
//                     tds,
//                     final_amount: finalAmount,
//                     pair_count: tier.minPairs,
//                     level: 0,
//                     rewards_remark: "Rewards",
//                     additional_rewards: addRewards,
//                     generalhealth: genHealth
//                 });
//             }

//             // Persist updated pair count
//             await PairCount.update(
//                 { total_pairs: newPairs },
//                 { where: { user_id: referrerId } }
//             );
//         }
//     }

//     /* ───────────────────── 9.  Push‑notification (unchanged) ───────────── */
//     if (order && order.main_id) {
//         let parsedItems = [];
//         try {
//             parsedItems = typeof order.cart_products === "string"
//                 ? JSON.parse(order.cart_products)
//                 : Array.isArray(order.cart_products) ? order.cart_products : [];
//         } catch (err) {
//             console.error("❌ Error parsing cart_products:", err);
//         }

//         const devices = await UserDevice.findAll({
//             where: { user_id: order.main_id },
//             attributes: ["deviceToken"]
//         });
//         const tokens = devices.map(d => d.deviceToken).filter(Boolean);

//         if (tokens.length) {
//             const title = "New Paid Order";
//             const body = `✅ ${order.user_name || "A customer"} has completed a payment successfully.`;
//             await NotificationService.sendMutipleNotification(tokens, title, body);
//         }
//     }

//     return res.status(200).json({ success: true, message: "Payment verified successfully" });
// });

// its working but taking the preson who dont have referred_by
// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature !== razorpay_signature) {
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );
//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }

//     await paymentEquip.update(
//         { status: "Success" },
//         { where: { order_id: razorpay_order_id } }
//     );

//     const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

//     await MemberReg.update(
//         { statusPay: "Active" },
//         { where: { user_id: order.user_id } }
//     );

//     const memberreg = await MemberReg.findOne({
//         where: {
//             user_id: order.user_id,
//             statusPay: "Active"
//         }
//     });

//     await Referer.create({
//         user_id: order.user_id,
//         full_name: order.user_name,
//         main_id: order.main_id,
//         pay_id: razorpay_order_id,
//         referred_by: memberreg?.referenceId || order?.refer_id,
//         purchase_id: order.purchase_id || memberreg?.referIDOther
//     });

//     const referrerId = memberreg?.referenceId || order?.refer_id;

//     const existingPair = await PairCount.findOne({ where: { user_id: referrerId } });

//     const allSuccessLevel0 = await sequelize.query(
//         `WITH RECURSIVE tree AS (
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(r.id AS CHAR(2000)) AS visited_ids,
//           r.purchase_id AS path,
//           0 AS level,

//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date

//         FROM Referer r
//         INNER JOIN paymentequips p ON p.order_id = r.pay_id
//         WHERE r.referred_by = :referrerId
//           AND p.status = 'Success'

//         UNION ALL

//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
//           CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
//           tree.level + 1,

//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date

//         FROM Referer r
//         INNER JOIN paymentequips p ON p.order_id = r.pay_id
//         INNER JOIN tree ON r.referred_by = tree.purchase_id
//         WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//           AND p.status = 'Success'
//       )
//       SELECT * FROM tree ORDER BY level, id;`,
//         {
//             replacements: { referrerId },
//             type: sequelize.QueryTypes.SELECT
//         }
//     );

//     const level0Success = allSuccessLevel0.filter(r => r.referred_by === referrerId);

//     // Define reward tiers
//     const rewardTiers = [
//         { minPairs: 1e6, commissionRate: 0.01 },
//         { minPairs: 1e5, commissionRate: 0.015 },
//         { minPairs: 1e4, commissionRate: 0.03 },
//         { minPairs: 1e3, commissionRate: 0.05 },
//         { minPairs: 100, commissionRate: 0.05 },
//         { minPairs: 1, commissionRate: 0.1 }
//     ];

//     if (!existingPair) {
//         if (level0Success.length >= 2) {
//             const firstTwo = level0Success.slice(0, 2);
//             const totalAmount = firstTwo.reduce((sum, t) => sum + parseFloat(t.amountafterdiscount || 0), 0);
//             const halfAmount = totalAmount * 0.5;
//             const spotCommission = halfAmount * 0.1;
//             const tds = spotCommission * 0.1;
//             const finalAmount = spotCommission - tds;

//             // Check if already rewarded for pair 1
//             const existingSpot = await SpotPayment.findOne({
//                 where: {
//                     user_id: referrerId,
//                     pair_count: 1
//                 }
//             });

//             if (!existingSpot && totalReferrals >= 3) {
//                 await SpotPayment.create({
//                     user_id: referrerId,
//                     total_amount: totalAmount,
//                     percentage_amount: halfAmount,
//                     spotcommission: spotCommission,
//                     tds: tds,
//                     final_amount: finalAmount,
//                     pair_count: 1,
//                     level: 0
//                 });
//             }

//             await PairCount.create({ user_id: referrerId, total_pairs: 1 });
//         }
//     } else {
//         const validUsers = allSuccessLevel0.filter((_, i) => (i + 1) % 3 !== 0);
//         const newPairs = Math.floor(validUsers.length / 2);
//         const alreadyCounted = existingPair.total_pairs;

// // if (newPairs > alreadyCounted) {
// //     const pairsToAdd = newPairs - alreadyCounted;
// //     await PairCount.update(
// //         { total_pairs: newPairs },
// //         { where: { user_id: referrerId } }
// //     );
// // }
//         if (newPairs > alreadyCounted) {
//             const usersToReward = validUsers.slice(alreadyCounted * 2, newPairs * 2);
//             const totalAmount = usersToReward.reduce((sum, t) => sum + parseFloat(t.amountafterdiscount || 0), 0);
//             const halfAmount = totalAmount * 0.5;
//             const totalPairAfterThis = newPairs;

//             // Find eligible tier that hasn't been rewarded yet
//             let applicableTier = null;
//             for (const tier of rewardTiers) {
//                 if (totalPairAfterThis >= tier.minPairs) {
//                     const existingReward = await SpotPayment.findOne({
//                         where: {
//                             user_id: referrerId,
//                             pair_count: tier.minPairs
//                         }
//                     });
//                     if (!existingReward) {
//                         applicableTier = tier;
//                         break;
//                     }
//                 }
//             }

//             if (applicableTier) {
//                 const commissionRate = applicableTier.commissionRate;
//                 const spotCommission = halfAmount * commissionRate;
//                 const tds = spotCommission * 0.1;
//                 const finalAmount = spotCommission - tds;

//                 let rewards_remark = "Rewards";
//                 let additional_rewards = false;
//                 let generalhealth = false;

//                 if (applicableTier.minPairs >= 100) {
//                     additional_rewards = true;
//                     generalhealth = [100, 1e5].includes(applicableTier.minPairs);
//                 }

//                 await SpotPayment.create({
//                     user_id: referrerId,
//                     total_amount: totalAmount,
//                     percentage_amount: halfAmount,
//                     spotcommission: spotCommission,
//                     tds: tds,
//                     final_amount: finalAmount,
//                     pair_count: applicableTier.minPairs,
//                     level: 0,
//                     rewards_remark,
//                     additional_rewards,
//                     generalhealth
//                 });
//             }

//             await PairCount.update(
//                 { total_pairs: newPairs },
//                 { where: { user_id: referrerId } }
//             );
//         }
//     }

//     // 🔔 Send notification


//     return res.status(200).json({ success: true, message: "Payment verified successfully" });
// });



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
//         WITH RECURSIVE tree AS (
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(r.id AS CHAR(2000)) AS visited_ids,
//           r.purchase_id AS path,
//           0 AS level,

//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date

//         FROM Referer r
//         INNER JOIN paymentequips p ON p.order_id = r.pay_id
//         WHERE r.referred_by = :referrerId
//           AND p.status = 'Success'

//         UNION ALL

//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
//           CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
//           tree.level + 1,

//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date

//         FROM Referer r
//         INNER JOIN paymentequips p ON p.order_id = r.pay_id
//         INNER JOIN tree ON r.referred_by = tree.purchase_id
//         WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//           AND p.status = 'Success'
//       )
//       SELECT * FROM tree ORDER BY level, id;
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
//                 await PairCount.upsert(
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

// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature !== razorpay_signature) {
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );
//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }

//     await paymentEquip.update({ status: "Success" }, { where: { order_id: razorpay_order_id } });
//     const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });
//     await MemberReg.update({ statusPay: "Active" }, { where: { user_id: order.user_id } });

//     const memberreg = await MemberReg.findOne({
//         where: { user_id: order.user_id, statusPay: "Active" }
//     });

//     const referred_by = memberreg?.referenceId || order?.refer_id;
//     const purchase_id = order.purchase_id || memberreg?.referIDOther;

//     if (referred_by) {
//         await Referer.create({
//             user_id: order.user_id,
//             full_name: order.user_name,
//             main_id: order.main_id,
//             pay_id: razorpay_order_id,
//             referred_by,
//             purchase_id
//         });
//     }

//     // ----------------- SCALABLE REFERRAL TREE FUNCTION ------------------

//     const getReferralTree = async (rootPurchaseIds, maxLevels = 100) => {
//         const visited = new Set();
//         const referralTree = [];
//         let currentLevel = 0;
//         let currentReferrers = Array.isArray(rootPurchaseIds) ? rootPurchaseIds : [rootPurchaseIds];

//         while (currentReferrers.length > 0 && currentLevel < maxLevels) {
//             const referrals = await Referer.findAll({
//                 where: {
//                     referred_by: {
//                         [Op.in]: currentReferrers
//                     }
//                 },
//                 include: [{
//                     model: paymentEquip,
//                     as: 'paymentEquip',
//                     where: { status: 'Success' },
//                     required: true
//                 }]
//             });


//             console.log(referrals)

//             if (!referrals.length) break;

//             const nextReferrers = [];

//             for (const ref of referrals) {
//                 if (visited.has(ref.purchase_id)) continue;

//                 visited.add(ref.purchase_id);
//                 referralTree.push({
//                     level: currentLevel,
//                     ...ref.toJSON()
//                 });

//                 nextReferrers.push(ref.purchase_id);
//             }

//             currentReferrers = nextReferrers;
//             currentLevel++;
//         }

//         console.log("🌲 Referral Tree:", referralTree.map(r => r.purchase_id));

//         return referralTree;
//     };




//     const processUpline = async (startUserId) => {
//     let currentUserId = startUserId;
//     const visited = new Set();

//     while (currentUserId && !visited.has(currentUserId)) {
//         visited.add(currentUserId);

//         const upliner = await Referer.findOne({ where: { user_id: currentUserId } });
//         if (!upliner || !upliner.referred_by) break;

//         const uplinerId = upliner.referred_by;

//         // Step 1: Get referral tree under upliner
//         const referralTree = await getReferralTree(uplinerId);

//         // Step 2: Remove duplicate referrals by user_id
//         const seenUsers = new Set();
//         const uniqueReferrals = referralTree.filter(ref => {
//             if (seenUsers.has(ref.user_id)) return false;
//             seenUsers.add(ref.user_id);
//             return true;
//         });

//         // Step 3: Group by level and calculate valid pairs
//         const levelGroups = {};
//         for (const ref of uniqueReferrals) {
//             if (!levelGroups[ref.level]) levelGroups[ref.level] = [];
//             levelGroups[ref.level].push(ref);
//         }

//         let validRefs = [];
//         for (const lvl in levelGroups) {
//             const group = levelGroups[lvl];
//             const pairs = Math.floor(group.length / 3);
//             if (pairs > 0) {
//                 validRefs.push(...group.slice(0, pairs * 3));
//             }
//         }

//         const totalPairsNow = Math.floor(validRefs.length / 3);
//         const pairCount = await PairCount.findOne({ where: { user_id: uplinerId } });
//         const existingPairs = pairCount?.total_pairs || 0;
//         const newPairs = totalPairsNow - existingPairs;

//         if (newPairs > 0) {
//             const rewardTiers = [
//                 { minPairs: 1e6, commissionRate: 0.01 },
//                 { minPairs: 1e5, commissionRate: 0.015 },
//                 { minPairs: 1e4, commissionRate: 0.03 },
//                 { minPairs: 1e3, commissionRate: 0.05 },
//                 { minPairs: 100, commissionRate: 0.05 },
//                 { minPairs: 1, commissionRate: 0.10 }
//             ];

//             for (const tier of rewardTiers) {
//                 if (totalPairsNow >= tier.minPairs) {
//                     const alreadyPaid = await SpotPayment.findOne({
//                         where: {
//                             user_id: uplinerId,
//                             pair_count: tier.minPairs
//                         }
//                     });

//                     if (!alreadyPaid) {
//                         let newUsers = [];

//                         if (tier.minPairs === 1) {
//                             newUsers = validRefs.slice(0, 3);
//                         } else {
//                             newUsers = validRefs.slice(existingPairs * 3, totalPairsNow * 3);
//                         }

//                         // Only calculate amount from first 2 users in each pair
//                         let totalAmount = 0;
//                         for (let i = 0; i < newUsers.length; i += 3) {
//                             const firstTwo = newUsers.slice(i, i + 2);
//                             totalAmount += firstTwo.reduce((sum, ref) => {
//                                 const amount = parseFloat(ref.paymentEquip?.amountafterdiscount || 0);
//                                 return sum + amount;
//                             }, 0);
//                         }

//                         const half = totalAmount * 0.5;
//                         const commission = half * tier.commissionRate;
//                         const tds = commission * 0.10;
//                         const final = commission - tds;

//                         await SpotPayment.create({
//                             user_id: uplinerId,
//                             total_amount: totalAmount,
//                             percentage_amount: half,
//                             spotcommission: commission,
//                             tds,
//                             final_amount: final,
//                             pair_count: tier.minPairs,
//                             level: 0,
//                             rewards_remark: tier.minPairs === 1 ? "Spot Reward for First Pair" : `Tier Reward for ${tier.minPairs} Pairs`,
//                             additional_rewards: tier.minPairs >= 100,
//                             generalhealth: [100, 1e5].includes(tier.minPairs)
//                         });
//                     }
//                 }
//             }

//             await PairCount.upsert({
//                 user_id: uplinerId,
//                 total_pairs: totalPairsNow
//             });
//         }

//         // Traverse upward
//         currentUserId = uplinerId;
//     }
// };



//     if (order?.user_id) {
//         console.log(referred_by)
//         await processUpline(order?.user_id);  // ✅ correct
//     }


//     // ───────────── Notifications ─────────────
//     if (order && order.main_id) {
//         let parsedItems = [];
//         try {
//             parsedItems = typeof order.cart_products === "string"
//                 ? JSON.parse(order.cart_products)
//                 : Array.isArray(order.cart_products) ? order.cart_products : [];
//         } catch (err) {
//             console.error("❌ Error parsing cart_products:", err);
//         }

//         const devices = await UserDevice.findAll({
//             where: { user_id: order.main_id },
//             attributes: ["deviceToken"]
//         });

//         const tokens = devices.map(d => d.deviceToken).filter(Boolean);

//         if (tokens.length) {
//             const title = "New Paid Order";
//             const body = `✅ ${order.user_name || "A customer"} has completed a payment successfully.`;
//             await NotificationService.sendMutipleNotification(tokens, title, body);
//         }
//     }

//     return res.status(200).json({ success: true, message: "Payment verified and referral chain updated" });
// });


//this is working but it lagging
// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature !== razorpay_signature) {
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );
//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }

//     await paymentEquip.update(
//         { status: "Success" },
//         { where: { order_id: razorpay_order_id } }
//     );

//     const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

//     await MemberReg.update(
//         { statusPay: "Active" },
//         { where: { user_id: order.user_id } }
//     );

//     const memberreg = await MemberReg.findOne({
//         where: {
//             user_id: order.user_id,
//             statusPay: "Active"
//         }
//     });

//     await Referer.create({
//         user_id: order.user_id,
//         full_name: order.user_name,
//         main_id: order.main_id,
//         pay_id: razorpay_order_id,
//         referred_by: memberreg?.referenceId || order?.refer_id,
//         purchase_id: order.purchase_id || memberreg?.referIDOther
//     });

//     const referrerId = memberreg?.referenceId || order?.refer_id;

//     const existingPair = await PairCount.findOne({ where: { user_id: referrerId } });

//     const allSuccessLevel0 = await sequelize.query(
//         `WITH RECURSIVE tree AS (
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(r.id AS CHAR(2000)) AS visited_ids,
//           r.purchase_id AS path,
//           0 AS level,
//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date
//         FROM Referer r
//         INNER JOIN paymentEquips p ON p.order_id = r.pay_id
//         WHERE r.referred_by = :referrerId
//           AND p.status = 'Success'
//         UNION ALL
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
//           CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
//           tree.level + 1,
//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date
//         FROM Referer r
//         INNER JOIN paymentEquips p ON p.order_id = r.pay_id
//         INNER JOIN tree ON r.referred_by = tree.purchase_id
//         WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//           AND p.status = 'Success'
//       )
//       SELECT * FROM tree ORDER BY level, id;`,
//         {
//             replacements: { referrerId },
//             type: sequelize.QueryTypes.SELECT
//         }
//     );

//     const level0Success = allSuccessLevel0.filter(r => r.level === 0 && r.referred_by === referrerId);

//     // Reward tiers
//     const rewardTiers = [
//         { minPairs: 1e6, commissionRate: 0.01 },
//         { minPairs: 1e5, commissionRate: 0.015 },
//         { minPairs: 1e4, commissionRate: 0.03 },
//         { minPairs: 1e3, commissionRate: 0.05 },
//         { minPairs: 100, commissionRate: 0.05 },
//         // { minPairs: 1, commissionRate: 0.1 }
//     ];

//     const sameLevelUsers = allSuccessLevel0
//         .filter(r => r.level === 0 && r.referred_by === referrerId);


//     // ✅ Special rule: 3 direct referrals at level 0 → pair 1 reward
//     const existingSpotFor3 = await SpotPayment.findOne({
//         where: { user_id: referrerId, pair_count: 1 }
//     });
//     const alreadyCounted = existingPair ? existingPair.total_pairs : 0;

//     if (!existingSpotFor3 && sameLevelUsers.length === 3 && alreadyCounted === 0) {
//         const firstThree = sameLevelUsers.slice(0, 3);
//         const totalAmount = firstThree.slice(0, 2) // only first 2 amounts counted
//             .reduce((sum, t) => sum + parseFloat(t.amountafterdiscount || 0), 0);
//         const halfAmount = totalAmount * 0.5;
//         const spotCommission = halfAmount * 0.1;
//         const tds = spotCommission * 0.1;
//         const finalAmount = spotCommission - tds;

//         await SpotPayment.create({
//             user_id: referrerId,
//             total_amount: totalAmount,
//             percentage_amount: halfAmount,
//             spotcommission: spotCommission,
//             tds,
//             final_amount: finalAmount,
//             pair_count: 1,
//             level: 0,
//             rewards_remark: "First 3 referrals reward"
//         });

//         await PairCount.create({ user_id: referrerId, total_pairs: 1 });
//     }


//     // Correct upward CTE to get all ancestors of the paying user
//     const ancestors = await sequelize.query(
//         `WITH RECURSIVE ancestors AS (
//         SELECT user_id, referred_by
//         FROM Referer
//         WHERE user_id = :startUser
//       UNION ALL
//         SELECT r.user_id, r.referred_by
//         FROM Referer r
//         INNER JOIN ancestors a 
//             ON r.purchase_id = a.referred_by -- ✅ go upward via purchase_id
//     )
//     SELECT * FROM ancestors WHERE user_id != :startUser;`,
//         {
//             replacements: { startUser: order.user_id },
//             type: sequelize.QueryTypes.SELECT
//         }
//     );

//     // Include the direct referrer as the first ancestor
//     const allAncestors = [
//         { user_referred_byid: memberreg?.referenceId || order?.refer_id },
//         ...ancestors
//     ].filter(a => a.referred_by); // remove nulls

//     // Process each ancestor
//     // Process each ancestor
//     for (const ancestor of allAncestors) {
//         const referrerId = ancestor.referred_by;

//         const existingPair = await PairCount.findOne({ where: { user_id: referrerId } });
//         const alreadyCounted = existingPair ? existingPair.total_pairs : 0;

//         // Get *all* successful downline across infinite levels for this ancestor
//         const allDownline = await sequelize.query(
//             `WITH RECURSIVE tree AS (
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(r.id AS CHAR(2000)) AS visited_ids,
//           r.purchase_id AS path,
//           0 AS level,
//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date
//         FROM Referer r
//         INNER JOIN paymentEquips p ON p.order_id = r.pay_id
//         WHERE r.referred_by = :referrerId
//           AND p.status = 'Success'
//         UNION ALL
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
//           CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
//           tree.level + 1,
//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date
//         FROM Referer r
//         INNER JOIN paymentEquips p ON p.order_id = r.pay_id
//         INNER JOIN tree ON r.referred_by = tree.purchase_id
//         WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//           AND p.status = 'Success'
//     )
//     SELECT * FROM tree ORDER BY level, id;`,
//             {
//                 replacements: { referrerId },
//                 type: sequelize.QueryTypes.SELECT
//             }
//         );

//         const allSuccessLevel = allDownline.filter(r => r.referred_by !== null);
//         const validUsers = allSuccessLevel.filter((_, i) => (i + 1) % 3 !== 0);
//         const newPairs = Math.floor(allSuccessLevel.length / 3);

//         // Always update pair count (insert if missing)
//         if (existingPair) {
//             await PairCount.update(
//                 { total_pairs: newPairs },
//                 { where: { user_id: referrerId } }
//             );
//         } else {
//             await PairCount.create({
//                 user_id: referrerId,
//                 total_pairs: newPairs
//             });
//         }

//         // Check rewards separately
//         if (newPairs > 0) {
//             const usersToReward = validUsers.slice(alreadyCounted * 2, newPairs * 2);
//             const totalAmount = usersToReward.reduce(
//                 (sum, t) => sum + parseFloat(t.amountafterdiscount || 0),
//                 0
//             );
//             const halfAmount = totalAmount * 0.5;

//             for (const tier of rewardTiers) {
//                 if (newPairs >= tier.minPairs) {
//                     const existingReward = await SpotPayment.findOne({
//                         where: { user_id: referrerId, pair_count: tier.minPairs }
//                     });
//                     if (!existingReward) {
//                         const commissionRate = tier.commissionRate;
//                         const spotCommission = halfAmount * commissionRate;
//                         const tds = spotCommission * 0.1;
//                         const finalAmount = spotCommission - tds;

//                         await SpotPayment.create({
//                             user_id: referrerId,
//                             total_amount: totalAmount,
//                             percentage_amount: halfAmount,
//                             spotcommission: spotCommission,
//                             tds,
//                             final_amount: finalAmount,
//                             pair_count: tier.minPairs,
//                             level: 0,
//                             rewards_remark: "Rewards"
//                         });
//                         break;
//                     }
//                 }
//             }
//         }
//     }




//     return res.status(200).json({ success: true, message: "Payment verified successfully" });
// });

async function processRewards(razorpay_order_id) {
    const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

    await MemberReg.update(
        { statusPay: "Active" },
        { where: { user_id: order.user_id } }
    );

    const memberreg = await MemberReg.findOne({
        where: {
            user_id: order.user_id,
            statusPay: "Active"
        }
    });

    await Referer.create({
        user_id: order.user_id,
        full_name: order.user_name,
        main_id: order.main_id,
        pay_id: razorpay_order_id,
        referred_by: memberreg?.referenceId || order?.refer_id,
        purchase_id: order.purchase_id || memberreg?.referIDOther
    });

    const referrerId = memberreg?.referenceId || order?.refer_id;
    const existingPair = await PairCount.findOne({ where: { user_id: referrerId } });

    const allSuccessLevel0 = await sequelize.query(
        `WITH RECURSIVE tree AS (
        SELECT 
          r.id,
          r.user_id,
          r.full_name,
          r.referred_by,
          r.purchase_id,
          r.main_id,
          r.pay_id,
          CAST(r.id AS CHAR(2000)) AS visited_ids,
          r.purchase_id AS path,
          0 AS level,
          p.order_id,
          p.amountafterdiscount,
          p.payment_mode,
          p.status,
          p.delivery_date
        FROM Referer r
        INNER JOIN paymentEquips p ON p.order_id = r.pay_id
        WHERE r.referred_by = :referrerId
          AND p.status = 'Success'
        UNION ALL
        SELECT 
          r.id,
          r.user_id,
          r.full_name,
          r.referred_by,
          r.purchase_id,
          r.main_id,
          r.pay_id,
          CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
          CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
          tree.level + 1,
          p.order_id,
          p.amountafterdiscount,
          p.payment_mode,
          p.status,
          p.delivery_date
        FROM Referer r
        INNER JOIN paymentEquips p ON p.order_id = r.pay_id
        INNER JOIN tree ON r.referred_by = tree.purchase_id
        WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
          AND p.status = 'Success'
      )
      SELECT * FROM tree ORDER BY level, id;`,
        {
            replacements: { referrerId },
            type: sequelize.QueryTypes.SELECT
        }
    );

    const level0Success = allSuccessLevel0.filter(r => r.level === 0 && r.referred_by === referrerId);

    // Reward tiers
    const rewardTiers = [
        { minPairs: 1e6, commissionRate: 0.01 },
        { minPairs: 1e5, commissionRate: 0.015 },
        { minPairs: 1e4, commissionRate: 0.03 },
        { minPairs: 1e3, commissionRate: 0.05 },
        { minPairs: 100, commissionRate: 0.05 },
        // { minPairs: 1, commissionRate: 0.1 }
    ];

    const sameLevelUsers = allSuccessLevel0
        .filter(r => r.level === 0 && r.referred_by === referrerId);


    // ✅ Special rule: 3 direct referrals at level 0 → pair 1 reward
    const existingSpotFor3 = await SpotPayment.findOne({
        where: { user_id: referrerId, pair_count: 1 }
    });
    const alreadyCounted = existingPair ? existingPair.total_pairs : 0;

    if (!existingSpotFor3 && sameLevelUsers.length === 3 && alreadyCounted === 0) {
        const firstThree = sameLevelUsers.slice(0, 3);
        const totalAmount = firstThree.slice(0, 2) // only first 2 amounts counted
            .reduce((sum, t) => sum + parseFloat(t.amountafterdiscount || 0), 0);
        const halfAmount = totalAmount * 0.5;
        const spotCommission = halfAmount * 0.1;
        const tds = spotCommission * 0.1;
        const finalAmount = spotCommission - tds;

        await SpotPayment.create({
            user_id: referrerId,
            total_amount: totalAmount,
            percentage_amount: halfAmount,
            spotcommission: spotCommission,
            tds,
            final_amount: finalAmount,
            pair_count: 1,
            level: 0,
            rewards_remark: "First 3 referrals reward"
        });

        await PairCount.create({ user_id: referrerId, total_pairs: 1 });
    }


    // Correct upward CTE to get all ancestors of the paying user
    const ancestors = await sequelize.query(
        `WITH RECURSIVE ancestors AS (
                SELECT user_id, referred_by
                FROM Referer
                WHERE user_id = :startUser
              UNION ALL
                SELECT r.user_id, r.referred_by
                FROM Referer r
                INNER JOIN ancestors a 
                    ON r.purchase_id = a.referred_by
            )
            SELECT * FROM ancestors WHERE user_id != :startUser;`,
        {
            replacements: { startUser: order.user_id },
            type: sequelize.QueryTypes.SELECT
        }
    );

    // Include direct referrer as first ancestor
    const allAncestors = [
        { referred_by: referrerId },
        ...ancestors
    ].filter(a => a.referred_by);

    const ancestorIds = [...new Set(allAncestors.map(a => a.referred_by))];

    if (!ancestorIds.length) {
        return res.status(200).json({ success: true, message: "Payment verified, no ancestors found" });
    }

    // Step 6: Get all downlines for all ancestors at once
    const allDownlines = await sequelize.query(
        `WITH RECURSIVE tree AS (
                SELECT 
                  r.id,
                  r.user_id,
                  r.full_name,
                  r.referred_by,
                  r.purchase_id,
                  r.main_id,
                  r.pay_id,
                  CAST(r.id AS CHAR(2000)) AS visited_ids,
                  r.purchase_id AS path,
                  0 AS level,
                  p.order_id,
                  p.amountafterdiscount,
                  p.payment_mode,
                  p.status,
                  p.delivery_date
                FROM Referer r
                INNER JOIN paymentEquips p ON p.order_id = r.pay_id
                WHERE r.referred_by IN (:ancestorIds)
                  AND p.status = 'Success'
                UNION ALL
                SELECT 
                  r.id,
                  r.user_id,
                  r.full_name,
                  r.referred_by,
                  r.purchase_id,
                  r.main_id,
                  r.pay_id,
                  CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
                  CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
                  tree.level + 1,
                  p.order_id,
                  p.amountafterdiscount,
                  p.payment_mode,
                  p.status,
                  p.delivery_date
                FROM Referer r
                INNER JOIN paymentEquips p ON p.order_id = r.pay_id
                INNER JOIN tree ON r.referred_by = tree.purchase_id
                WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
                  AND p.status = 'Success'
                  AND tree.level < 10
            )
            SELECT * FROM tree ORDER BY level, id;`,
        {
            replacements: { ancestorIds },
            type: sequelize.QueryTypes.SELECT
        }
    );

    // Step 7: Group downlines by ancestor
    const groupedDownlines = allDownlines.reduce((acc, row) => {
        if (!acc[row.referred_by]) acc[row.referred_by] = [];
        acc[row.referred_by].push(row);
        return acc;
    }, {});

    // Step 8: Reward calculation


    for (const ancestorId of ancestorIds) {
        const downline = groupedDownlines[ancestorId] || [];
        const existingPair = await PairCount.findOne({ where: { user_id: ancestorId } });
        const alreadyCounted = existingPair ? existingPair.total_pairs : 0;

        const newPairs = Math.floor(downline.length / 3);
        if (existingPair) {
            await PairCount.update(
                { total_pairs: newPairs },
                { where: { user_id: ancestorId } }
            );
        } else {
            await PairCount.create({ user_id: ancestorId, total_pairs: newPairs });
        }

        if (newPairs > 0) {
            const validUsers = downline.filter((_, i) => (i + 1) % 3 !== 0);
            const usersToReward = validUsers.slice(alreadyCounted * 2, newPairs * 2);
            const totalAmount = usersToReward.reduce(
                (sum, t) => sum + parseFloat(t.amountafterdiscount || 0),
                0
            );
            const halfAmount = totalAmount * 0.5;

            for (const tier of rewardTiers) {
                if (newPairs >= tier.minPairs) {
                    const existingReward = await SpotPayment.findOne({
                        where: { user_id: ancestorId, pair_count: tier.minPairs }
                    });
                    if (!existingReward) {
                        const commissionRate = tier.commissionRate;
                        const spotCommission = halfAmount * commissionRate;
                        const tds = spotCommission * 0.1;
                        const finalAmount = spotCommission - tds;

                        await SpotPayment.create({
                            user_id: ancestorId,
                            total_amount: totalAmount,
                            percentage_amount: halfAmount,
                            spotcommission: spotCommission,
                            tds,
                            final_amount: finalAmount,
                            pair_count: tier.minPairs,
                            level: 0,
                            rewards_remark: "Rewards"
                        });
                        break;
                    }
                }
            }
        }
    }
    // === Your original heavy queries and reward calculation ===
    // All the recursive CTE queries, reward tiers, ancestor logic,
    // PairCount updates, SpotPayment inserts, etc.
    // (Literally copy/paste that block here)
}


// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     try {
//         // 🔹 Step 1: Verify Razorpay signature
//         const generated_signature = crypto
//             .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//             .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//             .digest("hex");

//         if (generated_signature !== razorpay_signature) {
//             await paymentEquip.update(
//                 { status: "Failed", orderStatus: "Failed" },
//                 { where: { order_id: razorpay_order_id } }
//             );
//             return res
//                 .status(400)
//                 .json({ success: false, message: "Payment verification failed" });
//         }

//         // 🔹 Step 2: Mark payment success
//         await paymentEquip.update(
//             { status: "Success" },
//             { where: { order_id: razorpay_order_id } }
//         );

//         const order = await paymentEquip.findOne({
//             where: { order_id: razorpay_order_id },
//         });

//         // 🔹 Step 3: Activate member
//         await MemberReg.update(
//             { statusPay: "Active" },
//             { where: { user_id: order.user_id } }
//         );

//         const memberreg = await MemberReg.findOne({
//             where: { user_id: order.user_id, statusPay: "Active" },
//         });

//         // 🔹 Step 4: Determine referrer
//         const referrerId = memberreg?.referenceId || order?.refer_id;

//         // 🔹 Step 5: Build path + level for Materialized Path
//         let path = order.user_id; // default (root user if no referrer)
//         let level = 0;

//         if (referrerId) {
//             const parent = await Referer.findOne({ where: { user_id: referrerId } });

//             if (parent) {
//                 path = `${parent.path}/${order.user_id}`;
//                 level = parent.level + 1;
//             }
//         }

//         // 🔹 Step 6: Insert into Referer with path + level
//         await Referer.create({
//             user_id: order.purchase_id || memberreg?.referIDOther,
//             full_name: order.user_name,
//             main_id: order.main_id,
//             pay_id: razorpay_order_id,
//             referred_by: referrerId || order?.purchase_id || null,
//             purchase_id: order.purchase_id || memberreg?.referIDOther,
//             new_id: order.user_id,
//             path,
//             level,
//         });


//         const checkAndReward = async (uplineId, lvl) => {
//             if (!uplineId) return;

//             // Get referrals at this level under upline
//             const referrals = await Referer.findAll({
//                 where: { referred_by: uplineId, level: lvl },
//                 order: [["createdAt", "ASC"]],
//             });

//             // Need at least 3 referrals to form first pair
//             if (referrals.length < 3) return;

//             // Already rewarded? skip
//             const alreadyRewarded = await SpotPayment.findOne({
//                 where: { user_id: uplineId, level: lvl },
//             });
//             if (alreadyRewarded) return;

//             // Take first 3 referrals only
//             const firstPair = referrals.slice(0, 3);

//             // Fetch their successful payments
//             const payments = await paymentEquip.findAll({
//                 where: {
//                     order_id: { [Op.in]: firstPair.map(r => r.pay_id) },
//                     status: "Success",
//                 },
//             });
//             const pairRewardRates = {
//                 1: 0.30,
//                 2: 0.15,
//                 3: 0.10,
//                 4: 0.04,
//                 5: 0.03,
//                 6: 0.02,
//             };

//             const totalAmount = payments.reduce((sum, p) => sum + Number(p.amountafterdiscount || 0), 0);

//             const rewardPercentage = pairRewardRates[lvl] || 0.01; // 1% for lvl > 6
//             const rewardAmount = totalAmount * rewardPercentage;

//             const tds = rewardAmount * 0.05; // Example: 5% TDS
//             const finalAmount = rewardAmount - tds;

//             await SpotPayment.create({
//                 user_id: uplineId,
//                 total_amount: totalAmount,
//                 percentage_amount: totalAmount * rewardPercentage,
//                 spotcommission: rewardAmount,
//                 tds,
//                 final_amount: finalAmount,
//                 pair_count: 1,
//                 level: lvl,
//                 rewards_remark: `Level ${lvl} Spot Reward (First 3 referrals = 1 pair)`,
//             });
//         };

//         // 🔹 Step 8: Trigger reward check for referrer
//         if (referrerId) {
//             const parent = await Referer.findOne({ where: { user_id: referrerId } });
//             if (parent) {
//                 const lvl = parent.level + 1; // child joined at this lvl
//                 await checkAndReward(referrerId, lvl);
//             }
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Payment verified & referral tree updated successfully",
//         });
//     } catch (err) {
//         console.error("Verify error:", err);
//         return res.status(500).json({ success: false, message: err.message });
//     }
// });

// PaymentRoute.post("/verify", async (req, res) => {
//     const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

//     const generated_signature = crypto
//         .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
//         .update(`${razorpay_order_id}|${razorpay_payment_id}`)
//         .digest("hex");

//     if (generated_signature !== razorpay_signature) {
//         await paymentEquip.update(
//             { status: "Failed", orderStatus: "Failed" },
//             { where: { order_id: razorpay_order_id } }
//         );
//         return res.status(400).json({ success: false, message: "Payment verification failed" });
//     }

//     await paymentEquip.update(
//         { status: "Success" },
//         { where: { order_id: razorpay_order_id } }
//     );

//     const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

//     await MemberReg.update(
//         { statusPay: "Active" },
//         { where: { user_id: order.user_id } }
//     );

//     const memberreg = await MemberReg.findOne({
//         where: {
//             user_id: order.user_id,
//             statusPay: "Active"
//         }
//     });



//     await Referer.create({
//         user_id: order.purchase_id || memberreg?.referIDOther,
//         full_name: order.user_name,
//         main_id: order.main_id,
//         pay_id: razorpay_order_id,
//         referred_by: memberreg?.referenceId || order?.refer_id,
//         purchase_id: order.purchase_id || memberreg?.referIDOther,
//         new_id: order.user_id
//     });

//     const referrerId = memberreg?.referenceId || order?.refer_id;





//     return res.status(200).json({ success: true, message: "Payment verified successfully" });
// });


PaymentRoute.post("/verify", async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    try {
        // 🔹 Step 1: Verify Razorpay signature
        const generated_signature = crypto
            .createHmac("sha256", "Iaz0rwV6PkNLki4xNkmRJJew")
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        if (generated_signature !== razorpay_signature) {
            await paymentEquip.update(
                { status: "Failed", orderStatus: "Failed" },
                { where: { order_id: razorpay_order_id } }
            );
            return res.status(400).json({ success: false, message: "Payment verification failed" });
        }

        // 🔹 Step 2: Mark payment success
        await paymentEquip.update({ status: "Success" }, { where: { order_id: razorpay_order_id } });
        const order = await paymentEquip.findOne({ where: { order_id: razorpay_order_id } });

        // 🔹 Step 3: Activate member
        await MemberReg.update({ statusPay: "Active" }, { where: { user_id: order.user_id } });
        const memberreg = await MemberReg.findOne({ where: { user_id: order.user_id, statusPay: "Active" } });

        // 🔹 Step 4: Determine referrer
        const referrerId = memberreg?.referenceId || order?.refer_id;

        // 🔹 Step 5: Build path + level for Materialized Path
        let path = order.user_id;
        let level = 0;
        if (referrerId) {
            const parent = await Referer.findOne({ where: { user_id: referrerId } });
            if (parent) {
                path = `${parent.path}/${order.user_id}`;
                level = parent.level + 1;
            }
        }

        // 🔹 Step 6: Insert into Referer
        const newMember = await Referer.create({
            user_id: order.purchase_id || memberreg?.referIDOther,
            full_name: order.user_name,
            main_id: order.main_id,
            pay_id: razorpay_order_id,
            referred_by: referrerId || order?.purchase_id || null,
            purchase_id: order.purchase_id || memberreg?.referIDOther,
            new_id: order.user_id,
            path,
            level,
        });

        // 🔹 Step 7: Safe reward calculation for all ancestors
        // const pathParts = newMember.path.split("/").map(p => p.replace("MY", ""));
        // pathParts.pop(); // Remove self

        // if (pathParts.length > 0) {
        //     const ancestors = await Referer.findAll({ where: { user_id: pathParts } });

        //     for (let i = ancestors.length - 1; i >= 0; i--) {
        //         const ancestor = ancestors[i];
        //         const relativeLevel = newMember.level - ancestor.level;
        //         if (relativeLevel <= 0) continue;

        //         // Check if ancestor has completed pair at previous level
        //         if (relativeLevel > 1) {
        //             const prevLevelReward = await SpotPayment.findOne({
        //                 where: { user_id: ancestor.user_id, level: relativeLevel - 1 },
        //             });
        //             if (!prevLevelReward) continue;
        //         }

        //         // Fetch first 3 referrals at this level
        //         const referrals = await Referer.findAll({
        //             where: { referred_by: ancestor.user_id, level: ancestor.level + relativeLevel },
        //             order: [["createdAt", "ASC"]],
        //             limit: 3,
        //         });
        //         if (referrals.length < 3) continue;

        //         // Fetch payments
        //         const payments = await paymentEquip.findAll({
        //             where: {
        //                 order_id: { [Op.in]: referrals.map(r => r.pay_id) },
        //                 status: "Success",
        //             },
        //         });
        //         if (!payments.length) continue;

        //         const totalAmount = payments.reduce((sum, p) => sum + Number(p.amountafterdiscount || 0), 0);
        //         const pairRewardRates = { 1: 0.3, 2: 0.15, 3: 0.1, 4: 0.04, 5: 0.03, 6: 0.02 };
        //         const rewardPercentage = pairRewardRates[relativeLevel] || 0.01;
        //         const rewardAmount = totalAmount * rewardPercentage;
        //         const tds = rewardAmount * 0.05;

        //         await SpotPayment.create({
        //             user_id: ancestor.user_id,
        //             total_amount: totalAmount,
        //             percentage_amount: rewardAmount,
        //             spotcommission: rewardAmount,
        //             tds,
        //             final_amount: rewardAmount - tds,
        //             pair_count: 1,
        //             level: relativeLevel,
        //             rewards_remark: `Level ${relativeLevel} Spot Reward (First 3 referrals = 1 pair)`,
        //         });
        //     }
        // }

        return res.status(200).json({
            success: true,
            message: "Payment verified & referral tree updated successfully",
        });
    } catch (err) {
        console.error("Verify error:", err);
        return res.status(500).json({ success: false, message: err.message });
    }
});

PaymentRoute.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const deleted = await paymentEquip.destroy({
            where: { id }
        });

        if (deleted) {
            res.status(200).json({ success: true, message: "Quote request deleted successfully." });
        } else {
            res.status(404).json({ success: false, message: "Quote request not found." });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: err.message });
    }
});


PaymentRoute.get("/:id", async (req, res) => {
    try {
        let userId = req.params.id;

        const data = await paymentEquip.findAll({ where: { user_id: userId } })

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

PaymentRoute.get("/adminorder/:id", async (req, res) => {
    try {
        let userId = req.params.id;

        const data = await paymentEquip.findAll({ where: { main_id: userId } })
        return res.status(200).json(data)
    } catch (error) {
        console.log(error)
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})

PaymentRoute.put("/:id", async (req, res) => {
    try {
        const userId = req.params.id;
        let updateData = req.body;

        // Add updatedAt timestamp
        updateData.updatedAt = new Date();

        // Update the record
        const result = await paymentEquip.update(updateData, { where: { id: userId } });

        if (result[0] === 0) {
            return res.status(404).json({
                isError: true,
                message: "No record found for the specified user id.",
            });
        }

        // Fetch the updated order
        const updatedOrder = await paymentEquip.findOne({ where: { id: userId } });

        // ✅ Conditional Notifications
        const { orderStatus, user_id, user_name, main_id, order_id } = updatedOrder;

        if (orderStatus && orderStatus === "Delivered") {
            const invoice = await NewInvoice.findOne({ where: { pay_id: order_id } });
            const customer = await Customer.findOne({ where: { customer_id: user_id } });
            const userProfile = await Admin.findOne({ where: { main_id: main_id } });
            if (invoice && userProfile) {
                const pdfBuffer = await generateInvoicePdfBuffer(invoice, userProfile);
                const recieptBuffer = await generateRecieptPdfBuffer(invoice, userProfile);

                const transporter = nodemailer.createTransport({
                    service: "gmail",
                    auth: {
                        user: process.env.USER, // Set in .env
                        pass: process.env.PASS
                    }
                });

                await transporter.sendMail({
                    from: `${userProfile.full_name?.trim() ? userProfile.full_name : 'no-reply'} <${process.env.USER}>`,
                    to: customer.email,
                    subject: `Invoice for Order #${invoice.invoice_number}`,
                    text: "Your order has been successfully delivered! We've attached your invoice and receipt for your reference. Thanks for choosing us — we hope to see you again!",
                    attachments: [
                        {
                            filename: `Invoice_${invoice.invoice_number}.pdf`,
                            content: pdfBuffer
                        },
                        {
                            filename: `Reciept_${invoice.pay_id}.pdf`,
                            content: recieptBuffer
                        }
                    ]
                });

                console.log("✅ Invoice PDF sent via email");
            }
        }
        if (orderStatus && orderStatus !== "Pending") {
            const devices = await UserDevice.findAll({
                where: { user_id },
                attributes: ['deviceToken']
            });

            const tokens = devices.map(d => d.deviceToken).filter(Boolean);

            if (tokens.length > 0) {
                let title = "Order Update";
                let body = "";

                if (orderStatus === "Processing") {
                    body = `Hi ${user_name || "Customer"}, your order is now being processed.`;
                } else {
                    body = `Hi ${user_name || "Customer"}, your order status has been ${orderStatus}.`;
                }

                await NotificationService.sendMutipleNotification(tokens, title, body);
            }
        }




        // Send full updated records
        const allPayments = await paymentEquip.findAll();

        return res.status(200).json({
            isError: false,
            message: "Payment record updated successfully.",
            order: allPayments,
        });

    } catch (error) {
        console.log(error);
        return res.status(400).json({
            isError: true,
            error: error.message,
        });
    }
});




PaymentRoute.get("/order/:id", async (req, res) => {
    try {
        let userId = req.params.id;
        const data = await paymentEquip.findOne({ where: { order_id: userId } })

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

PaymentRoute.get("/card-detail", async (req, res) => {
    try {
        const instance = new Razorpay({
            key_id: "rzp_test_zEWr4dOpfx4w2F",
            key_secret: "Iaz0rwV6PkNLki4xNkmRJJew"
        });
        const { id } = req.body;

        // Create payment order
        const data = await instance.paymentEquip.fetch(id);


        res.status(200).json({
            isError: false,
            data,
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            isError: true,
            message: "Internal Server Error"
        });
    }
});

module.exports = PaymentRoute;



// function xyz(){
//     var x=10;
//     function abc(){
//         console.log(x)
//     }
//     return abc;
// }

// xyz()