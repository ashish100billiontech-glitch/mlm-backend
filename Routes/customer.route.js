const express = require('express');
const CustomerRoute = express.Router();
const { Customer } = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// 🗂️ Storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'Images', 'Customers');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

// 📁 Multer upload middleware
const upload = multer({
  storage: storage,
  limits: { fileSize: 3 * 1024 * 1024 }, // Max 3MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|pdf/;
    const isValidType = allowedTypes.test(file.mimetype) && allowedTypes.test(path.extname(file.originalname).toLowerCase());
    cb(isValidType ? null : new Error("Only image/pdf files allowed"), isValidType);
  }
}).single('document'); // Use 'document' as the field name

// 📌 POST with file
CustomerRoute.post("/", (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });

    try {
      const { customerType, customerName, companyName,customer_id, displayName, email, phone1, phone2, gstNumber, placeOfSupply, pan, currency, remarks, billingAddress, shippingAddress, contact, website_url, department, designation, twitter, skype, facebook,
        user_id, user_name, sales_person, sales_ID
      } = req.body;

      const parsedBilling = JSON.parse(billingAddress);
      const parsedShipping = JSON.parse(shippingAddress);
      const parsedContact = JSON.parse(contact);

      const customer = await Customer.create({
        customerType,
        customerName,
        customer_id,
        companyName,
        displayName,
        email,
        phone1,
        phone2,
        gstNumber,
        placeOfSupply,
        pan,
        currency,
        remarks,
        user_id, user_name,
        billingAddress: (parsedBilling),
        shippingAddress: (parsedShipping),
        contact: (parsedContact),
        website_url, department, designation, twitter, skype, facebook,
        document: req.file ? `Images/Customers/${req.file.filename}` : null,
        sales_person, sales_ID
      });

      res.status(201).json({
        message: 'Customer created successfully',
        id: customer.id,
        customer
      });

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});


CustomerRoute.post("/bulk", async (req, res) => {
  try {
    const invoices = req.body.invoices;

    if (!Array.isArray(invoices) || invoices.length === 0) {
      return res.status(400).json({ message: "No invoice data provided." });
    }

    const formattedInvoices = invoices.map(inv => ({
      invoice_date: inv.invoice_date,
      order_number: inv.order_number,
      customer_name: inv.customer_name,
      due_date: inv.due_date,
      grand_total: inv.grand_total,
      pending: inv.pending,
      status: inv.status
    }));

    // Insert all at once
    const created = await Customer.bulkCreate(formattedInvoices, {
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

CustomerRoute.post('/newcustomer/import', async (req, res) => {
  try {
    const data = req.body;
    await Customer.bulkCreate(data); // Sequelize or any DB logic
    res.status(200).json({ message: 'Expenses imported' });
  } catch (error) {
    res.status(500).json({ error: 'Import failed' });
  }
});


CustomerRoute.post("/import-bulk", async (req, res) => {
  const { customers } = req.body;

  if (!Array.isArray(customers) || customers.length === 0) {
    return res.status(400).json({ message: "No customer data provided." });
  }

  const created = [];
  const failed = [];

  for (const customer of customers) {
    try {
      const saved = await Customer.create({
        customerType: customer.customerType || "Individual",
        customerName: customer.customerName,
        companyName: customer.companyName,
        displayName: customer.displayName,
        email: customer.email,
        phone1: customer.phone1,
        phone2: customer.phone2,
        gstNumber: customer.gstNumber,
        placeOfSupply: customer.placeOfSupply,
        pan: customer.pan,
        currency: customer.currency || "INR",
        remarks: customer.remarks,
        website_url: customer.website_url,
        department: customer.department,
        designation: customer.designation,
        twitter: customer.twitter,
        skype: customer.skype,
        facebook: customer.facebook,

        // These match the model JSON fields
        billingAddress: customer.billingAddress,
        shippingAddress: customer.shippingAddress,
        contact: customer.contact || {},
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

CustomerRoute.get("/all/:id", async (req, res) => {
  try {
    const invoices = await Customer.findAll({ where: { user_id: req.params.id } });
    res.json(invoices);

  } catch (error) {
    res.status(500).json({ message: "Failed to fetch invoices", error: error.message });
  }
});

// ✅ Get Customer(s)
CustomerRoute.get('/:id', async (req, res) => {
  try {
    const userId = req.params.id;

    if (userId === process.env.PARAMS) {
      const customers = await Customer.findAll();
      return res.status(200).json({
        message: 'All customers fetched successfully',
        customers
      });
    } else {
      const customer = await Customer.findOne({ where: { id: userId } });
      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      return res.status(200).json({
        message: 'Customer fetched successfully',
        customer
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message });
  }
});

// ✅ Update Customer
CustomerRoute.put('/:id', (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });

    try {
      const customer = await Customer.findByPk(req.params.id);
      if (!customer) return res.status(404).json({ error: 'Customer not found' });

      // Delete old image if a new one is uploaded
      if (req.file && customer.document) {
        const oldImagePath = path.join(__dirname, '..', customer.document);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }

      // Safely parse JSON strings
      let billingAddress = {};
      let shippingAddress = {};
      let contact = [];

      try {
        billingAddress = JSON.parse(req.body.billingAddress || '{}');
        shippingAddress = JSON.parse(req.body.shippingAddress || '{}');
        contact = JSON.parse(req.body.contact || '[]');
      } catch (parseErr) {
        return res.status(400).json({ error: "Invalid JSON in billing/shipping/contact fields" });
      }

      const updatedData = {
        ...req.body,
        billingAddress,
        shippingAddress,
        contact,
        document: req.file ? `Images/Customers/${req.file.filename}` : customer.document,
      };

      await customer.update(updatedData);

      res.status(200).json({
        message: 'Customer updated successfully',
        customer,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });
});


// ✅ DELETE Route - Remove Customer + Delete Image
CustomerRoute.delete('/:id', async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return res.status(404).json({ error: 'Customer not found' });

    if (customer.document) {
      const imagePath = path.join(__dirname, '..', customer.document);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await customer.destroy();

    res.status(200).json({
      message: 'Customer deleted successfully',
      id: customer.id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = CustomerRoute;
