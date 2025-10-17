const express = require("express");
const RefererRoute = express.Router();
const { Referer, sequelize, paymentEquip, PairCount, SpotPayment } = require("../models");
const { buildReferralTree } = require("../controller/buildrefraltree");
const { Op } = require("sequelize");

RefererRoute.get("/", async (req, res) => {
  try {
    const referMain = await Referer.findAll({
      // where: { main_id: req.params.id },
      order: [['createdAt', 'DESC']], // So latest comes first
    });

    // Filter: keep only the latest record per user_id
    const uniqueUsers = {};
    const latestByUser = referMain.filter(entry => {
      if (!uniqueUsers[entry.user_id]) {
        uniqueUsers[entry.user_id] = true;
        return true;
      }
      return false;
    });

    return res.status(200).send({
      success: true,
      data: latestByUser
    });

  } catch (error) {
    console.log(error);
    return res.status(500).send({
      success: false,
      message: error.message
    });
  }
});





RefererRoute.get("/trans/:referrer", async (req, res) => {
  try {
    const downlines = await sequelize.query(`
      WITH RECURSIVE tree AS (
        SELECT 
          id,
          purchase_id,
          full_name,
          referred_by,
          pay_id,
          CAST(id AS CHAR) AS visited_ids,
          purchase_id AS path,
          0 AS level
        FROM Referer
        WHERE referred_by = :referrerId

        UNION ALL

        SELECT 
          r.id,
          r.purchase_id,
          r.full_name,
          r.pay_id,
          r.referred_by,
          CONCAT(tree.visited_ids, ',', r.id),
          CONCAT(tree.path, ' -> ', r.purchase_id),
          tree.level + 1
        FROM Referer r
        INNER JOIN tree ON r.referred_by = tree.purchase_id
        WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
      )
      SELECT * FROM tree ORDER BY level;
    `, {
      replacements: { referrerId: req.params.referrer },
      type: sequelize.QueryTypes.SELECT
    });

    // ✅ Remove duplicates by `id`
    const uniqueDownlines = [];
    const seen = new Set();
    for (const row of downlines) {
      if (!seen.has(row.id)) {
        seen.add(row.id);
        uniqueDownlines.push(row);
      }
    }

    res.json(uniqueDownlines);
  } catch (error) {
    console.error("Error in downline route:", error);
    res.status(500).json({ error: "Internal server error", details: error.message });
  }
});



// URL: /downlines/:id?level=2
RefererRoute.get("/downlines/:id", async (req, res) => {
  const userId = req.params.id;

  const downlines = await sequelize.query(`
    WITH RECURSIVE tree AS (
      SELECT 
        id, user_id, full_name, referred_by, main_id, purchase_id, referred_by AS referred_id
      FROM Referer
      WHERE referred_by = :userId

      UNION ALL

      SELECT 
        r.id, r.user_id, r.full_name, r.referred_by, r.main_id, r.purchase_id, r.referred_by AS referred_id
      FROM Referer r
      INNER JOIN tree t ON r.referred_by = t.user_id
    ),
    deduped AS (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY id) as rn FROM tree
    )
    SELECT id, user_id, full_name, referred_by, main_id, purchase_id, referred_id
    FROM deduped
    WHERE rn = 1;
  `, {
    replacements: { userId },
    type: sequelize.QueryTypes.SELECT
  });

  res.json({ success: true, data: downlines });
});


RefererRoute.get("/payhere/:referrer", async (req, res) => {
  try {
    const { referrer } = req.params;

    // 1️⃣ Fetch the actual root by user_id
    const root = await Referer.findOne({ where: { user_id: referrer } });
    if (!root) return res.status(404).json({ error: "User not found" });

    // 2️⃣ Fetch all descendants
    const subtree = await Referer.findAll({
      where: { path: { [Op.like]: `${root.path}/%` } },
      order: [["path", "ASC"]],
    });

    // 3️⃣ Normalize levels relative to root
    const baseLevel = root.level;
    const normalized = subtree.map(r => ({
      ...r.toJSON(),
      level: r.level - baseLevel,
    }));

    // 4️⃣ Collect all pay_ids
    const payIds = normalized.map(r => r.pay_id).filter(Boolean);

    // 5️⃣ Fetch successful payments in one query
    let payments = [];
    if (payIds.length > 0) {
      payments = await paymentEquip.findAll({
        where: {
          order_id: { [Op.in]: payIds },
          status: "Success",
        },
      });
    }

    // 6️⃣ Map payments to a lookup by order_id
    const paymentMap = {};
    payments.forEach(p => {
      paymentMap[p.order_id] = Number(p.amountafterdiscount || 0);
    });

    // 7️⃣ Attach amount to each referral
    const referralsWithAmount = normalized.map(r => ({
      ...r,
      payment_amount: paymentMap[r.pay_id] || 0,
    }));

    // ✅ Final response
    res.json({
      root: { ...root.toJSON(), level: 0 },
      referrals: referralsWithAmount,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});



const pairRewardRates = {
  1: 0.30,
  2: 0.15,
  3: 0.10,
  4: 0.04,
  5: 0.03,
  6: 0.02,
  7: 0.01,
  8: 0.01,
  9: 0.01,
  10: 0.01,
  11: 0.01,
  12: 0.01,
};




// ======== PAY ROUTE (All complete pairs handled) ========
RefererRoute.get("/pay/:userId", async (req, res) => {
  try {
    const root = await Referer.findOne({ where: { user_id: req.params.userId } });
    if (!root) return res.status(404).json({ error: "User not found" });

    const subtree = await Referer.findAll({
      where: { path: { [Op.like]: `${root.path}/%` } },
      order: [["path", "ASC"]],
    });

    const baseLevel = root.level;
    const normalized = subtree.map(r => ({ ...r.toJSON(), level: r.level - baseLevel }));

    async function checkRewardsForUser(user) {
      const sub = await Referer.findAll({
        where: { path: { [Op.like]: `${user.path}/%` } },
        order: [["path", "ASC"]],
      });

      const base = user.level;
      const subNorm = sub.map(r => ({ ...r.toJSON(), level: r.level - base }));

      const levels = {};
      subNorm.forEach(n => {
        if (!levels[n.level]) levels[n.level] = [];
        levels[n.level].push(n);
      });

      for (const [lvlStr, members] of Object.entries(levels)) {
        const lvl = parseInt(lvlStr, 10);
        if (members.length < 3) continue;

        // loop through all complete pairs
        for (let i = 0; i < members.length; i += 3) {
          const pair = members.slice(i, i + 3);
          if (pair.length < 3) continue;

          // skip if already rewarded
        const existingPairs = await SpotPayment.count({
  where: { user_id: user.user_id, level: lvl },
});

const pairIndex = existingPairs + 1; // next pair number

if (pairIndex > Math.floor(members.length / 3)) continue; // no extra pair beyond limit


          const payments = await paymentEquip.findAll({
            where: { order_id: { [Op.in]: pair.map(r => r.pay_id) }, status: "Success" },
          });
          if (payments.length < 3) continue;

          const totalAmount = payments.reduce((sum, p) => sum + Number(p.amountafterdiscount || 0), 0);
          const discountedTotal = totalAmount * 0.7;
          const rewardPercentage = pairRewardRates[lvl] || 0.01;
          const rewardAmount = discountedTotal * rewardPercentage;
          const tds = rewardAmount * 0.10;
          const finalAmount = rewardAmount - tds;

          await SpotPayment.create({
            user_id: user.user_id,
            total_amount: Number(totalAmount.toFixed(2)),
            percentage_amount: Number(discountedTotal.toFixed(2)),
            spotcommission: Number(rewardAmount.toFixed(2)),
            tds: Number(tds.toFixed(2)),
            final_amount: Number(finalAmount.toFixed(2)),
            pair_count: 1,
            level: lvl,
            rewards_remark: `Level ${lvl} Spot Reward (First 3 referrals = 1 pair)`,
          });
        }
      }

      if (user.referred_by) {
        const parent = await Referer.findOne({ where: { user_id: user.referred_by } });
        if (parent) await checkRewardsForUser(parent);
      }
    }

    await checkRewardsForUser(root);

    res.json({ root: { ...root.toJSON(), level: 0 }, referrals: normalized });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});




// ======== PAIR DOWNLINES ROUTE (Flattened output for frontend) ========
RefererRoute.get("/pairdownlines/:id", async (req, res) => {
  try {
    const downlines = await sequelize.query(`
      WITH RECURSIVE tree AS (
        SELECT id, user_id, full_name, referred_by, main_id, purchase_id
        FROM Referer
        WHERE user_id = :userId
        UNION ALL
        SELECT u.id, u.user_id, u.full_name, u.referred_by, u.main_id, u.purchase_id
        FROM Referer u
        INNER JOIN tree ON u.referred_by = tree.user_id
      )
      SELECT * FROM tree;
    `, {
      replacements: { userId: req.params.id },
      type: sequelize.QueryTypes.SELECT,
    });

    // Flatten tree into array of complete pairs
    const buildTree = (parentId) => {
      const children = downlines.filter(item => item.referred_by === parentId);
      if (!children.length) return [];

      let flat = [];
      for (let i = 0; i < children.length; i += 3) {
        const pair = children.slice(i, i + 3);
        flat.push(...pair.map(c => ({ ...c, downlines: buildTree(c.user_id) })));
      }
      return flat;
    };

    const result = buildTree(req.params.id);

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("Error in downlines:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});


// ======== PAIR DOWNLINES ROUTE (Flattened output for frontend) ========
RefererRoute.get("/pairdownlines/:id", async (req, res) => {
  try {
    const downlines = await sequelize.query(`
      WITH RECURSIVE tree AS (
        SELECT id, user_id, full_name, referred_by, main_id, purchase_id
        FROM Referer
        WHERE user_id = :userId
        UNION ALL
        SELECT u.id, u.user_id, u.full_name, u.referred_by, u.main_id, u.purchase_id
        FROM Referer u
        INNER JOIN tree ON u.referred_by = tree.user_id
      )
      SELECT * FROM tree;
    `, {
      replacements: { userId: req.params.id },
      type: sequelize.QueryTypes.SELECT,
    });

    // Flatten tree into array of complete pairs
    const buildTree = (parentId) => {
      const children = downlines.filter(item => item.referred_by === parentId);
      if (!children.length) return [];

      let flat = [];
      for (let i = 0; i < children.length; i += 3) {
        const pair = children.slice(i, i + 3);
        flat.push(...pair.map(c => ({ ...c, downlines: buildTree(c.user_id) })));
      }
      return flat;
    };

    const result = buildTree(req.params.id);

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("Error in downlines:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Generate Spot Payments for ALL users
RefererRoute.get("/pay/all", async (req, res) => {
  try {
    const allUsers = await Referer.findAll();

    for (const user of allUsers) {
      const existingPayments = await SpotPayment.findOne({ where: { user_id: user.user_id } });
      if (!existingPayments) {
        await checkRewardsForUser(user);
      }
    }

    const allSpotPayments = await SpotPayment.findAll();
    res.json({ success: true, data: allSpotPayments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});





module.exports = RefererRoute;
