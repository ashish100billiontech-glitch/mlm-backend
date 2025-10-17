const express = require('express');
const ExpenseRoute = express.Router();
const {Expense} = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// ✅ File Storage Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderPath = path.join(__dirname, '..', 'Images', 'Expense');
    fs.mkdirSync(folderPath, { recursive: true });
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

// ✅ Allowed file formats: images + PDF
const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|pdf/;
    const isValidMime = allowedTypes.test(file.mimetype.toLowerCase());
    const isValidExt = allowedTypes.test(path.extname(file.originalname).toLowerCase());

    if (isValidMime && isValidExt) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WEBP, JPEG, or PDF files are allowed!'));
    }
  }
}).single('receipt'); // upload field name is 'receipt'

// ✅ Create Expense
ExpenseRoute.post("/", (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });

    try {
      const { date, category, amount, invoiceNumber, notes, customer, user_id, user_name, expenseType } = req.body;
      const receipt = req.file ? req.file.filename : null;

      const newExpense = await Expense.create({
        date,
        category,
        amount,
        invoiceNumber,
        notes,
        customer,
        receipt, user_id, user_name,
		  expenseType
      });

      res.status(201).json({
        message: "Expense created successfully",
        data: newExpense
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error creating expense', error: error.message });
    }
  });
});


ExpenseRoute.get("/all/:id", async (req, res) => {
  try {
    const invoices = await Expense.findAll({ where: { user_id: req.params.id } });
    res.json(invoices);

  } catch (error) {
    res.status(500).json({ message: "Failed to fetch invoices", error: error.message });
  }
});

ExpenseRoute.post("/bulk", async (req, res) => {
  try {
    const invoices = req.body.invoices;

    if (!Array.isArray(invoices) || invoices.length === 0) {
      return res.status(400).json({ message: "No invoice data provided." });
    }

    const formattedInvoices = invoices.map(inv => ({
      date: inv.date,
      category: inv.category,
      amount: inv.amount,
      invoiceNumber: inv.invoiceNumber,
      notes: inv.notes,
      customer: inv.customer,
    }));

    // Insert all at once
    const created = await Expense.bulkCreate(formattedInvoices, {
      ignoreDuplicates: true,
      validate: true,
    });

    return res.status(200).json({
      message: `${created.length} Customer imported successfully.`,
      data: created
    });

  } catch (error) {
    console.error("Bulk import error:", error);
    return res.status(500).json({
      message: "Failed to import expenses.",
      error: error.message
    });
  }
});


ExpenseRoute.post('/newexpense/import', async (req, res) => {
  try {
    const data = req.body;
    await Expense.bulkCreate(data); // Sequelize or any DB logic
    res.status(200).json({ message: 'Expenses imported' });
  } catch (error) {
    res.status(500).json({ error: 'Import failed' });
  }
});

ExpenseRoute.post("/import-bulk", async (req, res) => {
  const { customers } = req.body;

  if (!Array.isArray(customers) || customers.length === 0) {
    return res.status(400).json({ message: "No customer data provided." });
  }

  const created = [];
  const failed = [];

  for (const customer of customers) {
    try {
      const saved = await Expense.create({
        date: customer.date,
        category: customer.category,
        receipt:customer.receipt,
        amount: customer.amount,
        invoiceNumber: customer.invoiceNumber,
        notes: customer.notes,
        customer: customer.customer,
        user_id: customer.user_id,

      });

      created.push(saved);
    } catch (err) {
      failed.push({
        customer,
        reason: err?.errors?.[0]?.message || err.message || "Unknown error",
      });
      console.error("❌ Failed to import customer:", customer.customerName);
    }
  }

  res.status(200).json({
    message: `Customer import completed: ${created.length} success, ${failed.length} failed.`,
    count: created.length,
    skipped: failed.length,
    success: created,
    failed: failed
  });
});

ExpenseRoute.post("/bulk", async (req, res) => {
  try {
    const invoices = req.body.invoices;

    if (!Array.isArray(invoices) || invoices.length === 0) {
      return res.status(400).json({ message: "No invoice data provided." });
    }

    const formattedInvoices = invoices.map(inv => ({
       date: inv.date,
        category: inv.category,
        receipt:inv.receipt,
        amount: inv.amount,
        invoiceNumber: inv.invoiceNumber,
        notes: inv.notes,
        customer: inv.customer,
        user_id: inv.user_id,
    }));

    // Insert all at once
    const created = await Expense.bulkCreate(formattedInvoices, {
      ignoreDuplicates: true,
      validate: true,
    });

    return res.status(200).json({
      message: `${created.length} Expense imported successfully.`,
      data: created
    });

  } catch (error) {
    console.error("Bulk import error:", error);
    return res.status(500).json({
      message: "Failed to import expenses.",
      error: error.message
    });
  }
});

ExpenseRoute.post('/newinvoice/import', async (req, res) => {
  try {
    const data = req.body;
    await Customer.bulkCreate(data); // Sequelize or any DB logic
    res.status(200).json({ message: 'Expenses imported' });
  } catch (error) {
    res.status(500).json({ error: 'Import failed' });
  }
});


ExpenseRoute.post("/import-bulk", async (req, res) => {
  const { customers } = req.body;

  if (!Array.isArray(customers) || customers.length === 0) {
    return res.status(400).json({ message: "No customer data provided." });
  }

  const created = [];
  const failed = [];

  for (const customer of customers) {
    try {
      const saved = await Expense.create({
        date: customer.date,
        reciept: customer.receipt,
        category: customer.category,
        amount: customer.amount,
        invoiceNumber: customer.invoiceNumber,
        notes: customer.notes,
        customer: customer.customer,
        // contact: customer.contact || {},
      });

      created.push(saved);
    } catch (err) {
      failed.push({
        customer,
        reason: err?.errors?.[0]?.message || err.message || "Unknown error",
      });
      console.error("❌ Failed to import customer:", customer.customerName);
    }
  }

  res.status(200).json({
    message: `Customer import completed: ${created.length} success, ${failed.length} failed.`,
    count: created.length,
    skipped: failed.length,
    success: created,
    failed: failed
  });
});
// ✅ Get Expenses
ExpenseRoute.get("/", async (req, res) => {
  try {
    const expenses = await Expense.findAll({ order: [['date', 'DESC']] });
    res.status(200).json({
      message: "Expenses fetched successfully",
      data: expenses
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching expenses', error: error.message });
  }
});

// ✅ Update Expense
ExpenseRoute.put("/change/:id", (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });

    try {
      const { date, category, amount, invoiceNumber, notes, customer,expenseType } = req.body;
      const expense = await Expense.findByPk(req.params.id);

      if (!expense) return res.status(404).json({ message: 'Expense not found' });

      let newFile = expense.receipt;

      // If new file is uploaded
      if (req.file) {
        newFile = req.file.filename;

        // 🔥 Delete old file if it exists
        if (expense.receipt) {
          const filePath = path.join(__dirname, '..', 'Images', 'Expense', expense.receipt);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath); // Delete file
          }
        }
      }

      await expense.update({
        date,
        category,
        amount,
        invoiceNumber,
        notes,
        customer,
		  expenseType,
        receipt: newFile
      });

      res.status(200).json({
        message: "Expense updated successfully",
        data: expense
      });

    } catch (error) {
      res.status(500).json({ message: 'Error updating expense', error: error.message });
    }
  });
});


ExpenseRoute.get("/singleexpense/:id", async (req, res) => {
  try {
    const singleExpense = await Expense.findOne({ where: { id: req.params.id } })
    return res.status(200).send(singleExpense)
  } catch (error) {
     return res.status(500).send({message:error.message})
  }
})

ExpenseRoute.post('/expensesall/delete-multiple', async (req, res) => {
  const { ids } = req.body;
  try {
    await Expense.destroy({ where: { id: ids } });
    res.json({ message: "Expenses deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting expenses", error });
  }
});
// ✅ Delete Expense
ExpenseRoute.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await Expense.findByPk(id);

    if (!expense) return res.status(404).json({ message: "Expense not found" });

    // 🔥 Delete file if it exists
    if (expense.receipt) {
      const filePath = path.join(__dirname, '..', 'Images', 'Expense', expense.receipt);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath); // Delete file
      }
    }

    await expense.destroy();
    res.status(200).json({ message: "Expense deleted successfully", id });

  } catch (error) {
    res.status(500).json({ message: 'Error deleting expense', error: error.message });
  }
});


module.exports = ExpenseRoute;