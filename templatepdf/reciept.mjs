import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    fontSize: 12,
    paddingHorizontal: 10
  },
  textLogo: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#003366",
    padding: 4,
    backgroundColor: "#d1dffa",
    borderRadius: 4,
    textAlign: "center"
  },
  summaryLabel: {
    fontWeight: "bold",
    fontSize: 12
  },
  summaryValue: {
    fontSize: 12
  },
  page: { padding: 20, backgroundColor: "#f9f9f9" },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginBottom: 12, padding: 8, borderBottomWidth: 1, borderBottomColor: "#ddd",
    backgroundColor: "#d1dffa", gap: "15px"
  },
  headerP: { fontSize: 12, color: "#444", marginTop: "5px" },
  flex: { flex: 1 },
  headerRight: { textAlign: "right" },
  displayLogo: { display: "flex", flexDirection: "row", alignItems: "center" },
  logo1: { width: 40, marginRight: 5, objectFit: "contain" },
  logo2: { width: 100, objectFit: "contain" },
  invoiceInfo: {
    flexDirection: "row", justifyContent: "space-between",
    fontSize: 14, marginBottom: 12, marginTop: 8
  },
  invoiceFlex: { flex: 1, maxWidth: "50%" },
  invoiceFlexHeading: { fontSize: 16, fontWeight: "bold", marginBottom: 5 },
  invoiceInfoText: { marginBottom: 3, fontSize: 14 },
  row: {
    flexDirection: "row", borderBottomWidth: 1,
    paddingVertical: 4, borderBottomColor: "#ddd",
    fontSize: 14, textAlign: "left"
  },
  cell: { flex: 1, textAlign: "center", fontSize: 12 },
  cellFlex2: { flex: 2, textAlign: "center", fontSize: 12 },
  invoiceTotal: {
    textAlign: "right", fontSize: 16, fontWeight: "bold",
    marginBottom: 12, marginTop: 8, color: "#111"
  },
  invoiceNotesHeading: { fontSize: 14, marginTop: 8, marginBottom: 6, fontWeight: "600" },
  invoiceNotesLi: { fontSize: 12, color: "#555" },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center'
  },
  footerPowered: {
    fontSize: 4,
    color: '#555',
    marginBottom: 2,
  },
  footerLogo: {
    width: 60,
    // height: 50,
    objectFit: 'contain'
  }


});

function ReceiptDocument({ invoice, profile }) {
  let items = [];
  try {
    items = Array.isArray(invoice.items)
      ? invoice.items
      : JSON.parse(invoice.items);
  } catch {
    items = [];
  }

  const profileImage = profile.profilePic && /\.(png|jpg|jpeg|gif)$/i.test(profile.profilePic)
    ? `https://ecommerce.100billionoms.com/uploads/profile/${profile.profilePic}` // ✅ change to production base URL
    : null; // ✅ fallback valid image


  const summaryItems = [
    { label: "Subtotal", value: invoice.subtotal },
    { label: "Discount Amount", value: invoice.discount_amount },
    { label: "Advance Payment", value: invoice.advance_payment },
    { label: "Tax", value: invoice.tax },
    { label: "Shipping", value: invoice.shipping },
    { label: "Pending", value: invoice.pending },
    ...(parseFloat(invoice.subtotal) > parseFloat(invoice.advance_payment)
      ? [{
        label: "Discounted Price",
        value: parseFloat(invoice.subtotal) - parseFloat(invoice.grand_total)-parseFloat(invoice.shipping||0)
      }]
      : [])
  ];

  return React.createElement(
    Document,
    null,
    React.createElement(
      Page,
      { size: "A4", style: styles.page },

      // HEADER
      React.createElement(
        View,
        { style: styles.header },
        React.createElement(
          View,
          { style: styles.flex },
          React.createElement(
            View,
            { style: styles.displayLogo },
            profile.profilePic
              ? React.createElement(Image, {
                src: profileImage,
                style: styles.logo2
              })

              : React.createElement(Text, { style: styles.textLogo },
                profile.orignal_logoname || "Your Company Name"
              )
          ),
          React.createElement(Text, { style: styles.headerP }, profile.office_address || "")
        ),
        React.createElement(
          View,
          { style: [styles.flex, styles.headerRight] },
          React.createElement(Text, { style: styles.headerP }, `Invoice Date: ${invoice.invoice_date}`),
          React.createElement(Text, { style: styles.headerP }, `Invoice #: ${invoice.invoice_number}`),
          React.createElement(Text, { style: styles.headerP }, `Order #: ${invoice.order_number}`),
          React.createElement(Text, { style: styles.headerP }, `Phone No.: +91 ${profile.mobile || ""}`),
          React.createElement(Text, { style: styles.headerP }, `Mail ID: ${profile.email}`)
        )
      ),

      // BILLING INFO
      React.createElement(
        View,
        { style: styles.invoiceInfo },
        React.createElement(
          View,
          { style: styles.invoiceFlex },
          React.createElement(Text, { style: styles.invoiceFlexHeading }, "Billing To:"),
          React.createElement(Text, { style: styles.invoiceInfoText }, invoice.customer_name)
        ),
        React.createElement(
          View,
          { style: styles.invoiceFlex },
          React.createElement(Text, { style: styles.invoiceFlexHeading }, "Due Date:"),
          React.createElement(Text, { style: styles.invoiceInfoText }, invoice.due_date)
        )
      ),

      // TABLE HEADER
      React.createElement(
        View,
        { style: [styles.row, { backgroundColor: "#d1dffa" }] },
        React.createElement(Text, { style: styles.cellFlex2 }, "Item"),
        React.createElement(Text, { style: styles.cell }, "Qty"),
        React.createElement(Text, { style: styles.cell }, "Rate"),
        React.createElement(Text, { style: styles.cell }, "Discount"),
        React.createElement(Text, { style: styles.cell }, "Tax"),
        React.createElement(Text, { style: styles.cell }, "Amount")
      ),

      // TABLE ROWS
      ...items.map((item, i) =>
        React.createElement(
          View,
          { key: i, style: styles.row },
          React.createElement(Text, { style: styles.cellFlex2 }, item.item?.title || "Unnamed Item"),
          React.createElement(Text, { style: styles.cell }, item.quantity || "-"),
          React.createElement(Text, { style: styles.cell }, `Rs. ${Number(item.rate || 0).toFixed(2)}`),
          React.createElement(Text, { style: styles.cell }, `${item.discount || "0"}%`),
          React.createElement(Text, { style: styles.cell }, `${item.tax || "0"}%`),
          React.createElement(Text, { style: styles.cell },
            `Rs. ${isNaN(item.amount) ? "0.00" : Number(item.amount).toFixed(2)}`
          )
        )
      ),

      // SUMMARY
      // SUMMARY
      React.createElement(
        View,
        {
          style: {
            position: "relative",
            borderWidth: 1,
            borderColor: "#ccc",
            borderRadius: 6,
            padding: 10,
            marginTop: 12,
            backgroundColor: "#f2f6ff"
          }
        },
        // ✅ Watermark Image (absolute and overlayed)
        React.createElement(Image, {
          src: "https://100billiontech.com/PaymentReceived.png",
          style: {
            position: "absolute",
            top: "20%",
            left: "40%",
            width: "30%",
            opacity: 0.4,
            transform: "translateX(-50%)",
            zIndex: 0
          }
        }),

        // Title
        React.createElement(
          Text,
          {
            style: {
              fontSize: 14,
              fontWeight: "bold",
              marginBottom: 8,
              textAlign: "center",
              color: "#003366",
              zIndex: 1
            }
          },
          "Invoice Summary"
        ),

        // Rows
        ...summaryItems.map((item, idx) =>
          React.createElement(
            View,
            {
              key: idx,
              style: {
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 4,
                borderBottomWidth: 0.5,
                borderBottomColor: "#ddd",
                paddingBottom: 2,
                zIndex: 1
              }
            },
            React.createElement(Text, { style: { fontSize: 12, fontWeight: "600", color: "#333" } }, item.label),
             React.createElement(
              Text,
              { style: { fontSize: 12, color: "#222" } },
              `Rs. ${!isNaN(item.value) ? Number(item.value).toFixed(2) : "0.00"}`
            )
          )
        )
      ),


      // TOTAL
      React.createElement(
        View,
        {
          style: {
            marginTop: 10, padding: 10,
            backgroundColor: "#003366", borderRadius: 6
          }
        },
        React.createElement(
          Text,
          {
            style: {
              fontSize: 14, fontWeight: "bold",
              color: "white", textAlign: "right"
            }
          },
          `Total Paid: Rs. ${invoice.grand_total.toFixed(2)}`
        )
      ),

      // NOTES
      React.createElement(
        View,
        null,
        React.createElement(Text, { style: styles.invoiceNotesHeading }, "Customer Note"),
        React.createElement(Text, { style: styles.invoiceNotesLi }, invoice.customer_note || "No additional notes")
      ),

      // FOOTER
      React.createElement(
        View,
        { style: styles.footer },
        React.createElement(Text, { style: styles.footerPowered }, "Powered by"),
        React.createElement(Image, { src: "https://100billiontech.com/static/media/100BILLION_TECH_name.aad194ea6504959b3f99.png", style: styles.footerLogo })
      )
    )
  );
}

export default ReceiptDocument;
