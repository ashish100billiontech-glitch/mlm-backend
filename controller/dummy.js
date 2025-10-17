// module.exports = (sequelize, DataTypes) => {
//     const Referer = sequelize.define("Referer", {
//         id: {
//             type: DataTypes.BIGINT,
//             autoIncrement: true,
//             primaryKey: true
//         },
//         user_id: {
//             type: DataTypes.STRING,
//         },
//         full_name: {
//             type: DataTypes.STRING,
//             allowNull: false,
//         },
//         referred_by: {
//             type: DataTypes.STRING, // refers to another Referer.user_id
//             allowNull: true,
//         },
//         main_id: {
//             type: DataTypes.STRING,
//             allowNull: true,
//         },
//         purchase_id: {
//             type: DataTypes.STRING,
//             allowNull: true,
//         },
//         pay_id: {
//             type: DataTypes.STRING,
//             allowNull: true,
//         },
//         new_id: {
//             type: DataTypes.STRING,
//         }
//     }, {
//         tableName: "Referer",
//     });

//     Referer.associate = (models) => {
//         // relation with paymentEquip
//         Referer.belongsTo(models.paymentEquip, {
//             foreignKey: "pay_id",
//             targetKey: "order_id",
//             as: "paymentEquip"
//         });

//         // self relation: who referred this user
//         // In Referer model
//         Referer.belongsTo(models.Referer, {
//             foreignKey: "referred_by",   // child.referred_by = parent.user_id
//             targetKey: "user_id",
//             as: "referrer",
//         });

//         Referer.hasMany(models.Referer, {
//             foreignKey: "referred_by",   // parent.user_id = child.referred_by
//             sourceKey: "user_id",
//             as: "referrals",
//         });

//     };

//     return Referer;
// };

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
      return res
        .status(400)
        .json({ success: false, message: "Payment verification failed" });
    }

    // 🔹 Step 2: Mark payment success
    await paymentEquip.update(
      { status: "Success" },
      { where: { order_id: razorpay_order_id } }
    );

    const order = await paymentEquip.findOne({
      where: { order_id: razorpay_order_id },
    });

    // 🔹 Step 3: Activate member
    await MemberReg.update(
      { statusPay: "Active" },
      { where: { user_id: order.user_id } }
    );

    const memberreg = await MemberReg.findOne({
      where: { user_id: order.user_id, statusPay: "Active" },
    });

    // 🔹 Step 4: Determine referrer
    const referrerId = memberreg?.referenceId || order?.refer_id;

    // 🔹 Step 5: Build path + level for Materialized Path
    let path = order.user_id; // default (root user if no referrer)
    let level = 0;

    if (referrerId) {
      const parent = await Referer.findOne({ where: { user_id: referrerId } });

      if (parent) {
        path = `${parent.path}/${order.user_id}`;
        level = parent.level + 1;
      }
    }

    // 🔹 Step 6: Insert into Referer with path + level
    await Referer.create({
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

    return res.status(200).json({
      success: true,
      message: "Payment verified & referral tree updated successfully",
    });
  } catch (err) {
    console.error("Verify error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
});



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

//         return res.status(200).json({
//             success: true,
//             message: "Payment verified & referral tree updated successfully",
//         });
//     } catch (err) {
//         console.error("Verify error:", err);
//         return res.status(500).json({ success: false, message: err.message });
//     }
// });








