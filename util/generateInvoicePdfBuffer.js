const path = require("path");
const React = require("react");

const generateInvoicePdfBuffer = async (invoice, profile) => {
  const { pdf } = await import("@react-pdf/renderer");

  const modulePath = path.resolve(__dirname, "../templatepdf/invoice.mjs");
  const fileUrl = `file://${modulePath.replace(/\\/g, "/")}`;
  const { default: InvoiceDocument } = await import(fileUrl);

  const doc = React.createElement(InvoiceDocument, { invoice, profile });
  const asPdf = pdf();
  await asPdf.updateContainer(doc);
  return await asPdf.toBuffer();
};

module.exports = generateInvoicePdfBuffer;
