const express = require("express");
const SpotRoute = express.Router();
const { Referer, paymentEquip, SpotPayment } = require("../models");
const { Op } = require("sequelize");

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

SpotRoute.get("/bulk", async (req, res) => {
  try {
    const refsParam = req.query.refs || req.query.ids;
    if (!refsParam) {
      return res.status(400).json({
        success: false,
        message: "Missing refs query param — example: ?refs=MLM1,MLM2",
      });
    }

    // normalize refs to array
    const refs = Array.isArray(refsParam)
      ? refsParam.map(String)
      : String(refsParam).split(",").map((s) => s.trim()).filter(Boolean);

    if (!refs.length) {
      return res.status(400).json({ success: false, message: "No refs provided" });
    }

    const allLevels = String(req.query.allLevels ?? "true").toLowerCase() !== "false";
    const maxDepth = req.query.level ? Number.parseInt(req.query.level, 10) : null;

    // 1) Fetch root users
    const roots = await Referer.findAll({
      where: { user_id: { [Op.in]: refs } },
      attributes: ["id", "user_id", "full_name", "path", "level", "pay_id", "referred_by", "main_id", "purchase_id"],
      order: [["path", "ASC"]],
    });

    if (!roots.length) {
      return res.status(404).json({ success: false, message: "No root users found", refs });
    }

    // Build where condition to fetch subtree rows
    const rootUserIds = roots.map((r) => r.user_id);
    const pathConditions = allLevels ? roots.map((r) => ({ path: { [Op.like]: `${r.path}/%` } })) : [];
    const whereOr = [{ user_id: { [Op.in]: rootUserIds } }, ...pathConditions];
    if (!allLevels) whereOr.push({ referred_by: { [Op.in]: rootUserIds } });

    // 2) Fetch subtree (dedupe later)
    const subtreeRows = await Referer.findAll({
      where: { [Op.or]: whereOr },
      order: [["path", "ASC"]],
    });

    // de-duplicate by user_id keeping first occurrence
    const deduped = [];
    const seen = new Set();
    for (const r of subtreeRows) {
      const row = r.toJSON();
      if (seen.has(row.user_id)) continue;
      seen.add(row.user_id);
      deduped.push(row);
    }

    // 3) Fetch payments for all pay_ids
    const payIds = deduped.map((d) => d.pay_id).filter(Boolean);
    const payments = payIds.length
      ? await paymentEquip.findAll({ where: { order_id: { [Op.in]: payIds }, status: "Success" } })
      : [];

    const paymentMap = {};
    payments.forEach((p) => {
      paymentMap[String(p.order_id)] = Number(p.amountafterdiscount || 0);
    });

    // 4) Assign nodes to their root
    const resultsMap = {};
    roots.forEach((r) => (resultsMap[r.user_id] = []));

    for (const d of deduped) {
      let bestRoot = null;
      for (const r of roots) {
        if (d.user_id === r.user_id) {
          bestRoot = r;
          break;
        }
        if (d.path && (d.path === r.path || d.path.startsWith(r.path + "/"))) {
          if (!bestRoot || r.path.length > bestRoot.path.length) bestRoot = r;
        }
      }
      if (!bestRoot) continue;

      if (!allLevels && d.user_id !== bestRoot.user_id && d.referred_by !== bestRoot.user_id) continue;

      const levelRelative =
        typeof d.level === "number" && typeof bestRoot.level === "number"
          ? d.level - bestRoot.level
          : null;

      if (maxDepth !== null && levelRelative !== null && levelRelative > maxDepth) continue;

      resultsMap[bestRoot.user_id].push({
        ...d,
        levelRelative,
        payment_amount: paymentMap[String(d.pay_id)] || 0,
      });
    }

    // 5) Fetch SpotPayment for ALL deduped user_ids
    const allUserIds = deduped.map((d) => d.user_id);
    const allSpotPayments = await SpotPayment.findAll({
      where: { user_id: { [Op.in]: allUserIds } },
    });

    const spotMap = {};
    allSpotPayments.forEach((s) => {
      const v = s.toJSON();
      spotMap[v.user_id] = spotMap[v.user_id] || [];
      spotMap[v.user_id].push(v);
    });

    // 6) Helper: calculate totals including commission according to pairRewardRates
    const calculateTotals = (nodes, rootUserId) => {
      let totalPairs = 0;
      let totalCommission = 0;
      let totalTDS = 0;
      let totalPaid = 0;
      let totalBusiness = 0;

      const childrenMap = {};
      nodes.forEach((n) => {
        const parentKey = n.referred_by || null;
        if (!childrenMap[parentKey]) childrenMap[parentKey] = [];
        childrenMap[parentKey].push(n);
      });

      const buildTree = (parentId) => {
        const children = childrenMap[parentId] || [];
        if (!children.length) return;

        for (let i = 0; i < children.length; i += 3) {
          const triplet = children.slice(i, i + 3);
          if (triplet.length < 3) continue; // only complete triplets

          totalPairs += 1;

          // For each triplet, compute:
          // 1) business = sum of payment_amount of those 3
          // 2) commissionRate based on level
          // 3) commission = discounted business * commissionRate
          // 4) tds, final paid etc.

          // First compute business of this triplet
          const businessOfTriplet = triplet.reduce((sum, c) => {
            return sum + (Number(c.payment_amount) || 0);
          }, 0);

          // Apply discounted business (70%)
          const discounted = businessOfTriplet * 0.7;

          // Determine level. Level here is relative to root: we can use child.levelRelative or derive
          // Let’s assume all children in triplet have same levelRelative, or take the minimum
          const lvl = triplet[0].levelRelative != null ? triplet[0].levelRelative : 1;

          const commissionRate = pairRewardRates[lvl] || 0;

          const commissionAmount = discounted * commissionRate;
          const tdsAmount = commissionAmount * 0.10; // assuming 10% TDS
          const finalAmount = commissionAmount - tdsAmount;

          totalCommission += commissionAmount;
          totalTDS += tdsAmount;
          totalPaid += finalAmount;
          totalBusiness += businessOfTriplet;

          // Recurse down
          triplet.forEach((child) => {
            buildTree(child.user_id);
          });
        }
      };

      buildTree(rootUserId);

      return {
        totalPairs,
        totalCommission: Number(totalCommission.toFixed(2)),
        totalTDS: Number(totalTDS.toFixed(2)),
        totalPaid: Number(totalPaid.toFixed(2)),
        totalBusiness: Number(totalBusiness.toFixed(2)),
      };
    };

    // 7) Build final results
    const results = roots.map((root) => {
      const referrals = resultsMap[root.user_id] || [];
      const totals = calculateTotals(referrals, root.user_id);

      return {
        ref: root.user_id,
        root: { ...root.toJSON(), level: 0 },
        referrals,
        counts: {
          totalReferrals: referrals.length - (referrals.find((r) => r.user_id === root.user_id) ? 1 : 0),
          totalBusiness: totals.totalBusiness,
          totalPairs: totals.totalPairs,
          totalCommission: totals.totalCommission,
          totalTDS: totals.totalTDS,
          totalPaid: totals.totalPaid,
        },
        spotPayments: spotMap[root.user_id] || [],
      };
    });

    return res.json({ success: true, results });

  } catch (err) {
    console.error("SpotRoute /bulk error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
});





// ✅ Single user SpotPayments
SpotRoute.get("/:id", async (req, res) => {
  try {
    const spotpay = await SpotPayment.findAll({ where: { user_id: req.params.id } });
    const totalFinalAmount = await SpotPayment.sum("final_amount", { where: { user_id: req.params.id } });
    return res.status(200).send({ success: true, data: spotpay, totalFinalAmount: totalFinalAmount || 0 });
  } catch (error) {
    console.log(error);
    return res.status(500).send({ success: false, message: "Internal Server Error", error: error.message });
  }
});

// ✅ All SpotPayments for user
SpotRoute.get("/alldata/:id", async (req, res) => {
  try {
    const spotpay = await SpotPayment.findAll({ where: { user_id: req.params.id } });
    return res.status(200).send({ success: true, data: spotpay });
  } catch (error) {
    console.log(error);
    return res.status(500).send({ success: false, message: "Internal Server Error", error: error.message });
  }
});


// place this near top of SpotRoute.js (make sure Referer, paymentEquip and Op are available)
SpotRoute.get("/users/:id", async (req, res) => {
  try {
    const rootUserId = req.params.id;
    const levelQ = req.query.level;
    const groupIndexQ = req.query.group;

    if (!levelQ) {
      return res.status(400).json({ success: false, message: "Provide ?level=<number>" });
    }
    const level = parseInt(levelQ, 10);
    if (Number.isNaN(level)) {
      return res.status(400).json({ success: false, message: "level must be a number" });
    }

    // find root referer row
    const root = await Referer.findOne({ where: { user_id: rootUserId } });
    if (!root) return res.status(404).json({ success: false, message: "Root user not found" });

    // fetch all descendants (path based)
    const descendants = await Referer.findAll({
      where: { path: { [Op.like]: `${root.path}/%` } },
      order: [["path", "ASC"]],
    });

    // normalize relative level and filter
    const baseLevel = root.level || 0;
    const filtered = descendants
      .map((r) => {
        const obj = r.toJSON();
        obj.relativeLevel = typeof obj.level === "number" ? obj.level - baseLevel : null;
        return obj;
      })
      .filter((r) => r.relativeLevel === level);

    if (!filtered.length) {
      return res.json({ success: true, groups: [], totalGroups: 0 });
    }

    // fetch payment amounts for these members (single query)
    const payIds = filtered.map((f) => f.pay_id).filter(Boolean);
    const payments = payIds.length
      ? await paymentEquip.findAll({
          where: { order_id: { [Op.in]: payIds }, status: "Success" },
        })
      : [];

    // map order_id -> amount
    const paymentMap = {};
    payments.forEach((p) => {
      paymentMap[String(p.order_id)] = Number(p.amountafterdiscount || 0);
    });

    // build member objects
    const members = filtered.map((f) => ({
      user_id: f.user_id,
      full_name: f.full_name,
      email: f.email || null,
      referred_by: f.referred_by,
      pay_id: f.pay_id,
      business_value: paymentMap[String(f.pay_id)] || 0,
      path: f.path,
    }));

    // chunk into groups of 3 and only include complete groups
    const groups = [];
    for (let i = 0; i < members.length; i += 3) {
      const chunk = members.slice(i, i + 3);
      if (chunk.length === 3) groups.push(chunk);
    }

    if (typeof groupIndexQ !== "undefined") {
      const gi = parseInt(groupIndexQ, 10);
      if (Number.isNaN(gi) || gi < 0 || gi >= groups.length) {
        return res.status(404).json({ success: false, message: "Group not found" });
      }
      return res.json({ success: true, group: groups[gi] });
    }

    return res.json({ success: true, groups, totalGroups: groups.length });
  } catch (err) {
    console.error("Error /spot/users/:id:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
});



module.exports = SpotRoute;
