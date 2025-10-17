const express = require("express");
const NewInvoiceRoute = express.Router();
const { NewInvoice,sequelize } = require("../models");

NewInvoiceRoute.post("/", async (req, res) => {
  try {
    let {
      customer_name,
      invoice_number,
      customer_id,
      sales_person_id,
      invoice_date,
      terms,
      due_date,
      sales_person_name,
      items,
      customer_note,
      order_number,
      subtotal,
      created_by,
      discount_amount,
      advance_payment,
      pending,
      tax,
      shipping,
      grand_total,
      dpstatus = "Published",
      user_id, user_name,
    } = req.body;

    // 🔒 Required field validation
    // if (
    //   !customer_id || !customer_name || !invoice_date || !terms ||
    //   !due_date || !sales_person_name || !items ||
    //   subtotal === undefined || grand_total === undefined
    // ) {
    //   return res.status(400).json({
    //     message: "All fields are required. Please fill in all the values."
    //   });
    // }

    // Auto-generate invoice number if not provided
    if (!invoice_number) {
      invoice_number = await getNextInvoiceNumber(user_id);
    }

    if (!order_number) {
      order_number = await getNextOrderNumber(user_id);
    }

    // Check for duplicate invoice number
    const existing = await NewInvoice.findOne({
      where: {
        invoice_number,
        user_id
      }
    });
    if (existing) {
      return res.status(400).send({
        message: "Invoice number already exists. Please use a unique invoice number."
      });
    }


    // Determine status
    let status = "Pending";
    const today = new Date().toISOString().split("T")[0];
    if (pending === 0) status = "Paid";
    else if (due_date < today) status = "Overdue";

    // Store invoice
    const invoiceData = await NewInvoice.create({
      customer_name,
      invoice_number,
      order_number,
      customer_id,
      sales_person_id,
      invoice_date,
      terms,
      due_date,
      sales_person_name,
      items: (items),
      customer_note,
      subtotal,
      discount_amount,
      advance_payment,
      pending,
      status,
      tax,
      shipping,
      grand_total,
      dpstatus,
      created_by: created_by || "admin",
      user_id, user_name
    });

    return res.status(200).send({
      message: "Invoice saved successfully",
      invoice: invoiceData
    });

  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).send({ message: "Invoice number already exists. Please use a unique invoice number." });
    }
    console.error("Error saving invoice:", error);
    return res.status(500).send({ message: error.message });
  }
});

const getNextInvoiceNumber = async (user_id) => {
  const latestInvoice = await NewInvoice.findOne({
    where: { user_id },
    order: [
      [sequelize.literal(`CAST(SUBSTRING(invoice_number, 5) AS INTEGER)`), 'DESC']
    ]
  });

  if (!latestInvoice || !latestInvoice.invoice_number) {
    return `INVE1`;
  }

  const match = latestInvoice.invoice_number.match(/INVE(\d+)/);
  const lastNumber = match ? parseInt(match[1], 10) : 0;
  console.log(lastNumber, user_id)
  const nextNumber = lastNumber + 1;

  return `${nextNumber}`;
};



NewInvoiceRoute.get("/singleinvoice/:id", async (req, res) => {
  try {
    const singleinvoice = await NewInvoice.findOne({ where: { id: req.params.id } })
    return res.status(200).send(singleinvoice)
  } catch (error) {
     return res.status(500).send({message:error.message})
  }
})



NewInvoiceRoute.get("/next-number/:main_id", async (req, res) => {
  const { main_id } = req.params;
  const invoice_number = await getNextInvoiceNumber(main_id);
  res.json({ invoice_number });
});

NewInvoiceRoute.get("/next-order-number/:main_id", async (req, res) => {
  const { main_id } = req.params;
  const order_number = await getNextOrderNumber(main_id);
  res.json({ order_number });
});

const getNextOrderNumber = async (user_id) => {
  const latestInvoice = await NewInvoice.findOne({
    where: { user_id },
    order: [['order_number', 'DESC']]
  });

  return latestInvoice ? latestInvoice.order_number + 1 : 1;
};





NewInvoiceRoute.get("/all/:id", async (req, res) => {
  try {
    const invoices = await NewInvoice.findAll({ where: { user_id: req.params.id } });
    res.json(invoices);

  } catch (error) {
    res.status(500).json({ message: "Failed to fetch invoices", error: error.message });
  }
});

NewInvoiceRoute.put("/update/:order_number/:id", async (req, res) => {
  try {
    const order_number = req.params.order_number;
    const updated = await NewInvoice.update(req.body, {
      where: { order_number, user_id: req.params.id }
    });

    res.status(200).json({ message: "Invoice updated", updated });
  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
});


NewInvoiceRoute.get("/:order_number/:id", async (req, res) => {
  try {
    const invoice = await NewInvoice.findOne({ where: { order_number: req.params.order_number, user_id: req.params.id } });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch invoice", error: error.message });
  }
});

NewInvoiceRoute.post("/bulk", async (req, res) => {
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
    const created = await NewInvoice.bulkCreate(formattedInvoices, {
      ignoreDuplicates: true,
      validate: true,
    });

    return res.status(200).json({
      message: `${created.length} invoices imported successfully.`,
      data: created
    });

  } catch (error) {
    console.error("Bulk import error:", error);
    return res.status(500).json({
      message: "Failed to import invoices.",
      error: error.message
    });
  }
});

NewInvoiceRoute.post('/newinvoice/import', async (req, res) => {
  try {
    const data = req.body;
    await NewInvoice.bulkCreate(data); // Sequelize or any DB logic
    res.status(200).json({ message: 'Invoices imported' });
  } catch (error) {
    res.status(500).json({ error: 'Import failed' });
  }
});


NewInvoiceRoute.post("/import-bulk", async (req, res) => {
  const { invoices, user_id, user_name } = req.body;

  try {
    const createdInvoices = [];
    const failedInvoices = [];

    const getNextInvoiceNumberScoped = async (user_id) => {
      const latestInvoice = await NewInvoice.findOne({
        where: { user_id },
        order: [['invoice_number', 'DESC']],
      });

      if (!latestInvoice || !latestInvoice.invoice_number) return 1;

      const match = latestInvoice.invoice_number.match(/INVE(\d+)/);
      const lastNumber = match ? parseInt(match[1], 10) : 0;

      return lastNumber + 1;
    };

    let invoiceCounter = await getNextInvoiceNumberScoped(user_id);

    let orderCounter = await getNextOrderNumber(user_id);

    const firstInvoiceNumber = invoiceCounter;

    for (const inv of invoices) {
      let generatedInvoiceNo;
      let invoiceExists = true;

      let retryCount = 0;
      const maxRetries = 1000;

      while (invoiceExists && retryCount < maxRetries) {
        generatedInvoiceNo = `INVE${invoiceCounter++}`;

        const existing = await NewInvoice.findOne({
          where: {
            invoice_number: generatedInvoiceNo,
            user_id // ✅ ensure uniqueness per user
          }
        });

        if (!existing) invoiceExists = false;

        retryCount++;
      }


      if (retryCount === maxRetries) {
        return res.status(500).json({
          message: "Failed to generate a unique invoice number after 1000 tries. Aborting to avoid infinite loop."
        });
      }


      const generatedOrderNo = orderCounter++;

      try {
        if (!inv.invoice_date || !inv.customer_name || !inv.due_date || !inv.items) {
          failedInvoices.push({
            invoice: { ...inv, invoice_number: generatedInvoiceNo, order_number: generatedOrderNo },
            reason: "Missing required fields"
          });
          continue;
        }

        let parsedItems;
        try {
          parsedItems = typeof inv.items === "string" ? JSON.parse(inv.items) : inv.items;
          if (!Array.isArray(parsedItems)) throw new Error("Items must be an array");
        } catch {
          failedInvoices.push({
            invoice: { ...inv, invoice_number: generatedInvoiceNo, order_number: generatedOrderNo },
            reason: "Invalid items format"
          });
          continue;
        }

        const subtotal = parsedItems.reduce((acc, item) => {
          const qty = parseFloat(item.quantity) || 0;
          const rate = parseFloat(item.rate) || 0;
          return acc + qty * rate;
        }, 0);


        const discountPercent = parsedItems.reduce((acc, item) => acc + (parseFloat(item.discount) || 0), 0) / parsedItems.length || 0;
        const taxPercent = parsedItems.reduce((acc, item) => acc + (parseFloat(item.tax) || 0), 0) / parsedItems.length || 0;
        // const discountPercent = parsedItems.reduce((acc, item) => acc + (parseFloat(item.discount) || 0), 0) / parsedItems.length || 0;
        const discount_amount = (subtotal * discountPercent) / 100;

        // const taxPercent = parsedItems.reduce((acc, item) => acc + (parseFloat(item.tax) || 0), 0) / parsedItems.length || 0;
        const tax = ((subtotal - discount_amount) * taxPercent) / 100;



        const shipping = parseFloat(inv.shipping) || 0;
        const advance_payment = parseFloat(inv.advance_payment) || 0;

        const grand_total = subtotal - discount_amount + tax + shipping;
        const pending = grand_total - advance_payment;

        const today = new Date().toISOString().split("T")[0];
        const status = pending === 0
          ? "Paid"
          : inv.due_date < today
            ? "Overdue"
            : "Pending";

        const saved = await NewInvoice.create({
          ...inv,
          invoice_number: generatedInvoiceNo,
          created_by: "import",
          order_number: generatedOrderNo,
          items: (parsedItems),
          subtotal,
          discount_amount,
          tax,
          shipping,
          advance_payment,
          grand_total,
          pending,
          status,
          dpstatus: "Published",
          customer_id: inv.customer_id,
          sales_person_id: inv.sales_person_id,
          sales_person_name: inv.sales_person_name,
          user_id, user_name
        });

        createdInvoices.push(saved);

      } catch (err) {
        failedInvoices.push({
          invoice: { ...inv, invoice_number: generatedInvoiceNo, order_number: generatedOrderNo },
          reason: err?.errors?.[0]?.message || err.message || "Unknown error"
        });
        console.error("❌ Failed to insert invoice:", inv.customer_name);
        console.error(err);
      }
    }

    const lastInvoiceNumber = invoiceCounter - 1;

    res.status(200).json({
      message: `Bulk import completed: ${createdInvoices.length} success, ${failedInvoices.length} failed.`,
      range: {
        first_invoice: `INVE${firstInvoiceNumber}`,
        last_invoice: `INVE${lastInvoiceNumber}`
      },
      success: createdInvoices,
      failed: failedInvoices
    });

  } catch (err) {
    console.error("Import Error:", err);
    res.status(500).json({ message: "Bulk import failed", error: err.message });
  }
});



// Get customer by ID
NewInvoiceRoute.get('/customer/by-id/:id', async (req, res) => {
  const customerId = req.params.id;
  const customer = await NewInvoice.findOne({ where: { customer_id: customerId } });
  if (customer) {
    res.json({ customer_name: customer.customer_name });
  } else {
    res.status(404).json({ message: "Customer not found" });
  }
});

NewInvoiceRoute.put("/update/:order_number", async (req, res) => {
  try {
    const order_number = req.params.order_number;
    const updated = await NewInvoice.update(req.body, {
      where: { order_number }
    });

    res.status(200).json({ message: "Invoice updated", updated });
  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
});
// Get sales person by ID
NewInvoiceRoute.get('/salesperson/by-id/:id', async (req, res) => {
  const salesId = req.params.id;
  const person = await NewInvoice.findOne({ where: { sales_person_id: salesId } });
  if (person) {
    res.json({ sales_person_name: person.sales_person_name });
  } else {
    res.status(404).json({ message: "Sales person not found" });
  }
});



NewInvoiceRoute.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const invoice = await NewInvoice.findOne({where:{id:id}});
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found." });
    }

    await invoice.destroy();

    return res.status(200).json({ message: "Invoice deleted successfully." });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return res.status(500).json({ message: "Failed to delete invoice.", error: error.message });
  }
});

module.exports = NewInvoiceRoute;