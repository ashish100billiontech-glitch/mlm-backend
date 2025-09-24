const path = require("path");
const React = require("react");

const generateRecieptPdfBuffer = async (invoice, profile) => {
  const { pdf } = await import("@react-pdf/renderer");

  const modulePath = path.resolve(__dirname, "../templatepdf/reciept.mjs");
  const fileUrl = `file://${modulePath.replace(/\\/g, "/")}`;
  const { default: ReceiptDocument } = await import(fileUrl);

  const doc = React.createElement(ReceiptDocument, { invoice, profile });
  const asPdf = pdf();
  await asPdf.updateContainer(doc);
  return await asPdf.toBuffer();
};

module.exports = generateRecieptPdfBuffer;
