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

// routes/referer.js
// RefererRoute.get("/:userId/tree", async (req, res) => {
//   try {
//     const root = await Referer.findOne({ where: { user_id: req.params.userId } });
//     if (!root) return res.status(404).json({ error: "User not found" });

//     const subtree = await Referer.findAll({
//       where: {
//         path: { [Op.like]: `${root.path}/%` } // all descendants
//       },
//       order: [["path", "ASC"]] // keeps hierarchy order
//     });

//     res.json({
//       root,
//       referrals: subtree
//     });
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });

RefererRoute.get("/:userId/tree", async (req, res) => {
  try {
    const root = await Referer.findOne({ where: { user_id: req.params.userId } });
    if (!root) return res.status(404).json({ error: "User not found" });

    const subtree = await Referer.findAll({
      where: {
        path: { [Op.like]: `${root.path}/%` } // all descendants
      },
      order: [["path", "ASC"]]
    });

    // normalize levels relative to the root
    const baseLevel = root.level; // root's stored level
    const normalized = subtree.map(r => ({
      ...r.toJSON(),
      level: r.level - baseLevel // shift down so root=0, its children=1, etc
    }));

    res.json({
      root: { ...root.toJSON(), level: 0 }, // root should always be level 0
      referrals: normalized
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// RefererRoute.get("/:userId/tree", async (req, res) => {
//   try {
//     const tree = await buildReferralTree(req.params.userId, Referer);
//     if (!tree) return res.status(404).json({ error: "User not found" });
//     res.json(tree);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });
// routes/referer.js
// RefererRoute.get("/:userId/full", async (req, res) => {
//   try {
//     const referer = await Referer.findOne({
//       where: { user_id: req.params.userId },
//       include: [
//         { model: Referer, as: "referrer" },   // parent
//         { model: Referer, as: "referrals" },  // children
//       ],
//     });

//     if (!referer) return res.status(404).json({ error: "User not found" });

//     res.json(referer);
//   } catch (err) {
//     res.status(400).json({ error: err.message });
//   }
// });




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

// RefererRoute.get("/pay/:referrer", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(
//     //   ` WITH RECURSIVE tree AS (
//     //     SELECT 
//     //       r.id,
//     //       r.user_id,
//     //       r.full_name,
//     //       r.referred_by,
//     //       r.purchase_id,
//     //       r.main_id,
//     //       r.pay_id,
//     //       CAST(r.id AS CHAR(2000)) AS visited_ids,
//     //       r.purchase_id AS path,
//     //       0 AS level,

//     //       p.order_id,
//     //       p.amountafterdiscount,
//     //       p.payment_mode,
//     //       p.status,
//     //       p.delivery_date

//     //     FROM Referer r
//     //     INNER JOIN paymentequips p ON p.order_id = r.pay_id
//     //     WHERE r.referred_by = :referrerId
//     //       AND p.status = 'Success'

//     //     UNION ALL

//     //     SELECT 
//     //       r.id,
//     //       r.user_id,
//     //       r.full_name,
//     //       r.referred_by,
//     //       r.purchase_id,
//     //       r.main_id,
//     //       r.pay_id,
//     //       CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)) AS visited_ids,
//     //       CONCAT(tree.path, ' -> ', r.purchase_id) AS path,
//     //       tree.level + 1,

//     //       p.order_id,
//     //       p.amountafterdiscount,
//     //       p.payment_mode,
//     //       p.status,
//     //       p.delivery_date

//     //     FROM Referer r
//     //     INNER JOIN paymentequips p ON p.order_id = r.pay_id
//     //     INNER JOIN tree ON r.referred_by = tree.purchase_id
//     //     WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//     //       AND p.status = 'Success'
//     //   )
//     //   SELECT * FROM tree ORDER BY level, id;
//     // `

//     , {
//       replacements: { referrerId: req.params.referrer },
//       type: sequelize.QueryTypes.SELECT
//     });

//     // JS-level deduplication
//     const seen = new Set();
//     const uniqueDownlines = downlines.filter(row => {
//       if (seen.has(row.id)) return false;
//       seen.add(row.id);
//       return true;
//     });

//     return res.status(200).json(uniqueDownlines);
//   } catch (error) {
//     console.error("🔥 Downline Error:", error);
//     return res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });

// RefererRoute.get("/pay/:referrer", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(`
//       WITH RECURSIVE tree AS (
//         -- 🌱 Base case: Direct referrals of the referrer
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

//         -- 🌿 Recursive case: referrals of the referrals
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(CONCAT(tree.visited_ids, ',', r.id) AS CHAR(2000)),
//           CONCAT(tree.path, ' -> ', r.purchase_id),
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
//     `, {
//       replacements: { referrerId: req.params.referrer },
//       type: sequelize.QueryTypes.SELECT
//     });

//     // ✅ De-duplicate (just in case)
//     const uniqueDownlines = [];
//     const seen = new Set();
//     for (const row of downlines) {
//       if (!seen.has(row.id)) {
//         seen.add(row.id);
//         uniqueDownlines.push(row);
//       }
//     }

//     return res.status(200).json(uniqueDownlines);
//   } catch (error) {
//     console.error("🔥 Downline Error:", error);
//     return res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });


// RefererRoute.get("/pay/:referrer", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(`
//       WITH RECURSIVE tree AS (
//         -- 🌱 Start with everyone referred by the given referrerId (self-buyers included)
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CAST(r.id AS CHAR) AS visited_ids,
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

//         -- 🌿 Recursively find all downlines of the people above
//         SELECT 
//           r.id,
//           r.user_id,
//           r.full_name,
//           r.referred_by,
//           r.purchase_id,
//           r.main_id,
//           r.pay_id,
//           CONCAT(tree.visited_ids, ',', r.id),
//           CONCAT(tree.path, ' -> ', r.purchase_id),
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

//       SELECT * FROM tree
//       ORDER BY level;
//     `, {
//       replacements: { referrerId: req.params.referrer },
//       type: sequelize.QueryTypes.SELECT
//     });

//     // ✅ Remove duplicates by ID
//     const uniqueDownlines = [];
//     const seen = new Set();
//     for (const row of downlines) {
//       if (!seen.has(row.id)) {
//         seen.add(row.id);
//         uniqueDownlines.push(row);
//       }
//     }

//     res.json(uniqueDownlines);
//   } catch (error) {
//     console.error("Error in downline route:", error);
//     res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });





// RefererRoute.get("/pay/:referrer", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(`
//      WITH RECURSIVE tree AS (
//   -- 🌱 1. Start from the root node
//   SELECT 
//     r.id,
//     r.user_id,
//     r.full_name,
//     r.referred_by,
//     r.purchase_id,
//     r.main_id,
//     r.pay_id,
//     CAST(r.id AS CHAR) AS visited_ids,
//     r.purchase_id AS path,
//     0 AS level,

//     p.order_id,
//     p.amountafterdiscount,
//     p.payment_mode,
//     p.status,
//     p.delivery_date

//   FROM Referer r
//   INNER JOIN paymentequips p ON p.order_id = r.pay_id
//   WHERE r.purchase_id = :referrerId   -- <-- this is the seed (e.g., 'MANU2')

//   UNION ALL

//   -- 🌿 2. Recursively find downlines
//   SELECT 
//     r.id,
//     r.user_id,
//     r.full_name,
//     r.referred_by,
//     r.purchase_id,
//     r.main_id,
//     r.pay_id,
//     CONCAT(tree.visited_ids, ',', r.id),
//     CONCAT(tree.path, ' -> ', r.purchase_id),
//     tree.level + 1,

//     p.order_id,
//     p.amountafterdiscount,
//     p.payment_mode,
//     p.status,
//     p.delivery_date

//   FROM Referer r
//   INNER JOIN paymentequips p ON p.order_id = r.pay_id
//   INNER JOIN tree ON r.referred_by = tree.purchase_id  -- ✅ critical join fix
//   WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
// )

// SELECT * FROM tree
// ORDER BY level;

// `, {
//       replacements: { referrerId: req.params.referrer },
//       type: sequelize.QueryTypes.SELECT
//     });

//     // ✅ Remove duplicates by `id`
//     const uniqueDownlines = [];
//     const seen = new Set();
//     for (const row of downlines) {
//       if (!seen.has(row.id)) {
//         seen.add(row.id);
//         uniqueDownlines.push(row);
//       }
//     }

//     res.json(uniqueDownlines);
//   } catch (error) {
//     console.error("Error in downline route:", error);
//     res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });
// RefererRoute.get("/pay/all", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(`
//       WITH RECURSIVE tree AS (
//         SELECT 
//           r.id,
//           r.purchase_id,
//           r.full_name,
//           r.referred_by,
//           r.pay_id,
//           CAST(r.id AS CHAR) AS visited_ids,
//           r.purchase_id AS path,
//           0 AS level,

//           p.order_id,
//           p.amountafterdiscount,
//           p.payment_mode,
//           p.status,
//           p.delivery_date

//         FROM Referer r
//         INNER JOIN paymentequips p ON p.order_id = r.pay_id
//         WHERE r.referred_by IS NULL OR r.referred_by = r.purchase_id

//         UNION ALL

//         SELECT 
//           r.id,
//           r.purchase_id,
//           r.full_name,
//           r.referred_by,
//           r.pay_id,
//           CONCAT(tree.visited_ids, ',', r.id),
//           CONCAT(tree.path, ' -> ', r.purchase_id),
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
//       )
//       SELECT * FROM tree ORDER BY level;
//     `, {
//       type: sequelize.QueryTypes.SELECT
//     });

//     // ✅ Remove duplicates by id
//     const uniqueDownlines = [];
//     const seen = new Set();
//     for (const row of downlines) {
//       if (!seen.has(row.id)) {
//         seen.add(row.id);
//         uniqueDownlines.push(row);
//       }
//     }

//     res.json(uniqueDownlines);
//   } catch (error) {
//     console.error("Error in all downlines route:", error);
//     res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });

// RefererRoute.get("/pay/:referrer", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(`
//       WITH RECURSIVE tree AS (
//   SELECT 
//     r.id,
//     r.purchase_id,
//     r.full_name,
//     r.referred_by,
//     r.pay_id,
//     CAST(r.id AS CHAR) AS visited_ids,
//     r.purchase_id AS path,
//     0 AS level,

//     p.order_id,
//     p.amountafterdiscount,
//     p.payment_mode,
//     p.status,
//     p.delivery_date

//   FROM Referer r
//   INNER JOIN paymentequips p ON p.order_id = r.pay_id
//   WHERE r.purchase_id = :referrerId  -- 🌟 START from the person with this purchase_id

//   UNION ALL

//   SELECT 
//     r.id,
//     r.purchase_id,
//     r.full_name,
//     r.referred_by,
//     r.pay_id,
//     CONCAT(tree.visited_ids, ',', r.id),
//     CONCAT(tree.path, ' -> ', r.purchase_id),
//     tree.level + 1,

//     p.order_id,
//     p.amountafterdiscount,
//     p.payment_mode,
//     p.status,
//     p.delivery_date

//   FROM Referer r
//   INNER JOIN paymentequips p ON p.order_id = r.pay_id
//   INNER JOIN tree ON r.referred_by = tree.purchase_id
//   WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
// )
// SELECT * FROM tree ORDER BY level;
// `, {
//       replacements: { referrerId: req.params.referrer },
//       type: sequelize.QueryTypes.SELECT
//     });

//     // ✅ Remove duplicates by `id`
//     const uniqueDownlines = [];
//     const seen = new Set();
//     for (const row of downlines) {
//       if (!seen.has(row.id)) {
//         seen.add(row.id);
//         uniqueDownlines.push(row);
//       }
//     }

//     res.json(uniqueDownlines);
//   } catch (error) {
//     console.error("Error in downline route:", error);
//     res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });



// WITH RECURSIVE tree AS (
//         SELECT 
//           r.id,
//           r.purchase_id,
//           r.full_name,
//           r.referred_by,
//           r.pay_id,
//           CAST(r.id AS CHAR) AS visited_ids,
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

//         UNION ALL

//         SELECT 
//           r.id,
//           r.purchase_id,
//           r.full_name,
//           r.referred_by,
//           r.pay_id,
//           CONCAT(tree.visited_ids, ',', r.id),
//           CONCAT(tree.path, ' -> ', r.purchase_id),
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
//       )
//       SELECT * FROM tree ORDER BY level;





// RefererRoute.get("/:referrer", async (req, res) => {
//   try {
//     const downlines = await sequelize.query(`
//       WITH RECURSIVE tree AS (
//         SELECT 
//           id,
//           purchase_id,
//           full_name,
//           referred_by,
//           purchase_id AS path,
//           0 AS level
//         FROM Referer
//         WHERE referred_by = :referrerId

//         UNION ALL

//         SELECT 
//           r.id,
//           r.purchase_id,
//           r.full_name,
//           r.referred_by,
//           CONCAT(tree.path, ' -> ', r.purchase_id),
//           tree.level + 1
//         FROM Referer r
//         INNER JOIN tree 
//           ON r.referred_by = tree.purchase_id
//         WHERE r.purchase_id != tree.purchase_id -- 🔐 Prevent infinite loop
//       )
//       SELECT * FROM tree ORDER BY level;
//     `, {
//       replacements: { referrerId: req.params.referrer },
//       type: sequelize.QueryTypes.SELECT
//     });

//     res.json(downlines);
//   } catch (error) {
//     console.error("Error in downline route:", error);
//     res.status(500).json({ error: "Internal server error", details: error.message });
//   }
// });



// RefererRoute.get("/main/new-downlines/:id", async (req, res) => {
//     try {
//         // Step 1: Get the referrer's purchase_id using their internal ID
//         const referrer = await Referer.findOne({ where: { user_id: req.params.id } });

//         if (!referrer) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Referrer not found"
//             });
//         }

//         const downlines = await sequelize.query(`
//             WITH RECURSIVE tree AS (
//                 SELECT 
//                     id,
//                     user_id,
//                     full_name,
//                     referred_by,
//                     main_id,
//                     purchase_id,
//                     purchase_id AS path,
//                     1 as level
//                 FROM Referer
//                 WHERE purchase_id = :purchaseId

//                 UNION ALL

//                 SELECT 
//                     u.id,
//                     u.user_id,
//                     u.full_name,
//                     u.referred_by,
//                     u.main_id,
//                     u.purchase_id,
//                     CONCAT(tree.path, ' , ', u.purchase_id),
//                     level + 1
//                 FROM Referer u
//                 INNER JOIN tree ON u.referred_by = tree.purchase_id
//                 WHERE level < 10
//             )
//             SELECT * FROM tree;
//         `, {
//             replacements: { purchaseId: referrer.purchase_id },
//             type: sequelize.QueryTypes.SELECT
//         });

//         return res.status(200).json({
//             success: true,
//             data: downlines
//         });
//     } catch (error) {
//         console.error("Error in downlines:", error);
//         return res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// });





// RefererRoute.get("/downlines/:id", async (req, res) => {
//     try {
//         const downlines = await sequelize.query(`
//             WITH RECURSIVE tree AS (
//                 SELECT 
//                     id,
//                     user_id,
//                     full_name,
//                     referred_by,
//                     main_id,
//                     purchase_id,
//                     purchase_id AS path
//                 FROM Referer
//                 WHERE purchase_id = :userId

//                 UNION ALL

//                 SELECT 
//                     u.id,
//                     u.user_id,
//                     u.full_name,
//                     u.referred_by,
//                     u.main_id,
//                     u.purchase_id,
//                     CONCAT(tree.path, ' , ', u.purchase_id)
//                 FROM Referer u
//                 INNER JOIN tree ON u.referred_by = tree.user_id
//             )
//             SELECT * FROM tree;
//         `, {
//             replacements: { userId: req.params.id },
//             type: sequelize.QueryTypes.SELECT
//         });

//         return res.status(200).json({
//             success: true,
//             data: downlines
//         });
//     } catch (error) {
//         console.error("Error in downlines:", error);
//         return res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// });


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

// RefererRoute.get("/pay/:referrer", async (req, res) => {
//   try {
//     const { referrer } = req.params;

//     // 1️⃣ Fetch downline tree with payments
//     const downlines = await sequelize.query(
//       `WITH RECURSIVE tree AS (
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
//         INNER JOIN paymentEquips p 
//           ON p.order_id = r.pay_id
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
//         INNER JOIN paymentEquips p 
//           ON p.order_id = r.pay_id
//         INNER JOIN tree 
//           ON r.referred_by = tree.purchase_id
//         WHERE FIND_IN_SET(r.id, tree.visited_ids) = 0
//           AND p.status = 'Success'
//           AND tree.level < 10
//       )
//       SELECT * FROM tree ORDER BY level, id;
//       `,
//       {
//         replacements: { referrerId: referrer },
//         type: sequelize.QueryTypes.SELECT
//       }
//     );

//     // 2️⃣ Deduplicate rows
//     const seen = new Set();
//     const uniqueDownlines = downlines.filter(row => {
//       if (seen.has(row.id)) return false;
//       seen.add(row.id);
//       return true;
//     });

//     // 3️⃣ Group referrals by level
//     const levelGroups = {};
//     uniqueDownlines.forEach(row => {
//       if (!levelGroups[row.level]) levelGroups[row.level] = [];
//       levelGroups[row.level].push(row);
//     });

//     // 4️⃣ Commission rules
//     const pairRewardRates = {
//       1: 0.30,
//       2: 0.15,
//       3: 0.10,
//       4: 0.04,
//       5: 0.03,
//       6: 0.02
//       // 7–12 => 1%
//     };

//     // 5️⃣ Get previously recorded pair count
//     let existingPairCount = await PairCount.findOne({
//       where: { user_id: referrer }
//     });
//     let prevPairs = existingPairCount ? existingPairCount.total_pairs : 0;

//     // 6️⃣ Calculate rewards
//     // 6️⃣ Calculate rewards - LEVEL WISE
//     let commissionFinal = 0;
//     const rewardsGiven = [];
//     let newPairs = 0;

//     for (const level in levelGroups) {
//       const referrals = levelGroups[level];
//       const pairs = Math.floor(referrals.length / 3);

//       // level-based percentage
//       let rewardPercentage = 0;
//       const lvl = parseInt(level) + 1; // business level

//       if (lvl in pairRewardRates) {
//         rewardPercentage = pairRewardRates[lvl];
//       } else if (lvl >= 7 && lvl <= 12) {
//         rewardPercentage = 0.01; // 1% for level 7–12
//       }

//       for (let i = 0; i < pairs; i++) {
//         newPairs++;

//         const pairReferrals = referrals.slice(i * 3, i * 3 + 3);
//         const totalAmount = pairReferrals.reduce(
//           (sum, r) => sum + parseFloat(r.amountafterdiscount || 0),
//           0
//         );

//         const rewardAmount = totalAmount * rewardPercentage;
//         const tds = rewardAmount * 0.1;
//         const finalAmount = rewardAmount - tds;
//         commissionFinal += finalAmount;

//         // ⛔ Prevent duplicate SpotPayments
//         const existingSpot = await SpotPayment.findOne({
//           where: {
//             user_id: referrer,
//             pair_count: i + 1, // pair count within level
//             level: lvl
//           }
//         });

//         if (!existingSpot) {
//           await SpotPayment.create({
//             user_id: referrer,
//             total_amount: totalAmount,
//             percentage_amount: totalAmount * rewardPercentage,
//             spotcommission: rewardAmount,
//             tds,
//             final_amount: finalAmount,
//             pair_count: i + 1, // per-level pair index
//             level: lvl,
//             rewards_remark: `Level ${lvl} - Pair ${i + 1} Reward`
//           });
//         }

//         rewardsGiven.push({
//           pair: i + 1,
//           level: lvl,
//           percentage: rewardPercentage * 100,
//           totalAmount,
//           rewardAmount,
//           tds,
//           finalAmount
//         });
//       }
//     }

//     // 7️⃣ Update pair count
//     if (!existingPairCount) {
//       await PairCount.create({
//         user_id: referrer,
//         total_pairs: prevPairs + newPairs,
//         last_calculated: new Date()
//       });
//     } else if (newPairs > 0) {
//       await PairCount.update(
//         { total_pairs: prevPairs + newPairs, last_calculated: new Date() },
//         { where: { user_id: referrer } }
//       );
//     }

//     // 8️⃣ Response
//     return res.status(200).json({
//       downlines: uniqueDownlines,
//       levelGroups,
//       newPairs,
//       totalPairs: prevPairs + newPairs,
//       commission: commissionFinal,
//       rewardsGiven
//     });

//   } catch (error) {
//     console.error("🔥 Downline Error:", error);
//     return res
//       .status(500)
//       .json({ error: "Internal server error", details: error.message });
//   }
// });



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

RefererRoute.get("/pay/:userId", async (req, res) => {
  try {
    const root = await Referer.findOne({ where: { referred_by: req.params.userId } });
    if (!root) return res.status(404).json({ error: "User not found" });

    // fetch descendants of root
    const subtree = await Referer.findAll({
      where: { path: { [Op.like]: `${root.path}/%` } },
      order: [["path", "ASC"]],
    });

    const baseLevel = root.level;
    const normalized = subtree.map(r => ({
      ...r.toJSON(),
      level: r.level - baseLevel,
    }));

    // recursive reward checking
    async function checkRewardsForUser(user) {
      const sub = await Referer.findAll({
        where: { path: { [Op.like]: `${user.path}/%` } },
        order: [["path", "ASC"]],
      });

      const base = user.level;
      const subNorm = sub.map(r => ({
        ...r.toJSON(),
        level: r.level - base,
      }));

      // group by level
      const levels = {};
      subNorm.forEach(n => {
        if (!levels[n.level]) levels[n.level] = [];
        levels[n.level].push(n);
      });

      // check all levels dynamically
      for (const [lvlStr, members] of Object.entries(levels)) {
        const lvl = parseInt(lvlStr, 10);

        if (members.length >= 3) {
          // skip if already rewarded
          const alreadyRewarded = await SpotPayment.findOne({
            where: { user_id: user.user_id, level: lvl },
          });
          if (alreadyRewarded) continue;

          // only first 3 count as 1 pair
          const firstPair = members.slice(0, 3);

          const payments = await paymentEquip.findAll({
            where: {
              order_id: { [Op.in]: firstPair.map(r => r.pay_id) },
              status: "Success",
            },
          });

          if (payments.length < 3) continue; // only count successful

          const totalAmount = payments.reduce(
            (sum, p) => sum + Number(p.amountafterdiscount || 0),
            0
          );

          const discountedTotal = totalAmount * 0.7;

          const rewardPercentage = pairRewardRates[lvl] || 0.01;
          const rewardAmount = discountedTotal * rewardPercentage;
          const tds = rewardAmount * 0.10;
          const finalAmount = rewardAmount - tds;

          console.log(totalAmount, discountedTotal, rewardPercentage, rewardAmount, tds, finalAmount)

          const fixedTotalAmount = Number(totalAmount.toFixed(2));
          const fixedDiscountedTotal = Number(discountedTotal.toFixed(2));
          const fixedRewardAmount = Number(rewardAmount.toFixed(2));
          const fixedTds = Number(tds.toFixed(2));
          const fixedFinalAmount = Number(finalAmount.toFixed(2));

          await SpotPayment.create({
            user_id: user.user_id,
            total_amount: fixedTotalAmount,
            percentage_amount: fixedDiscountedTotal,
            spotcommission: fixedRewardAmount,
            tds: fixedTds,
            final_amount: fixedFinalAmount,
            pair_count: 1,
            level: lvl,
            rewards_remark: `Level ${lvl} Spot Reward (First 3 referrals = 1 pair)`,
          });
        }
      }

      // go to parent
      if (user.referred_by) {
        const parent = await Referer.findOne({ where: { user_id: user.referred_by } });
        if (parent) await checkRewardsForUser(parent);
      }
    }

    await checkRewardsForUser(root);

    res.json({
      root: { ...root.toJSON(), level: 0 },
      referrals: normalized,
    });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});



RefererRoute.get("/pairdownlines/:id", async (req, res) => {
  try {
    const downlines = await sequelize.query(`
            WITH RECURSIVE tree AS (
    SELECT 
        id,
        user_id,
        full_name,
        referred_by,
        main_id,
        purchase_id
    FROM Referer
    WHERE user_id = :userId 

    UNION ALL

    SELECT 
        u.id,
        u.user_id,
        u.full_name,
        u.referred_by,
        u.main_id,
        u.purchase_id
    FROM Referer u
    INNER JOIN tree ON u.referred_by = tree.user_id
)
SELECT * FROM tree;


        `, {
      replacements: { userId: req.params.id },
      type: sequelize.QueryTypes.SELECT
    });

    // Convert flat list into a tree
    const buildTree = (parentId) => {
      const children = downlines.filter(item => item.referred_by === parentId);
      if (children.length === 0) return [];

      // Group children into chunks of 3
      const grouped = [];
      for (let i = 0; i < children.length; i += 3) {
        grouped.push(children.slice(i, i + 3).map(child => ({
          ...child,
          downlines: buildTree(child.user_id) // Recursively build tree
        })));
      }
      return grouped;
    };

    const result = buildTree(req.params.id);

    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error("Error in downlines:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});






module.exports = RefererRoute;