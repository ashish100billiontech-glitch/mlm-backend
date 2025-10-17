const express = require('express');
const EnquiryRoute = express.Router();
const { enquiry, UserDevice, Admin } = require('../models');
require('dotenv').config();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { error } = require('console');
const nodemailer = require("nodemailer");
// const User = require('../models/user.model');
// const sendMail = require("../config/sendMail");
const { Op } = require("sequelize");
// const UserDevice = require('../models/userdevice.model');
const NotificationService = require('../service/NotificationService');
const { sendMutipleFirebaseNotification } = require("../controller/firebaseControl")

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

EnquiryRoute.post("/", async (req, res) => {

    const { name, mobile, description, property_id, property_name, user_id, user_name, borrowAmount, monthlySalary, email, message, serviceType, remark } = req.body;
    const userId = req.params.id;

//     const htmlTemplate = `
//     <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px; text-align: center;">
//       <div style="background-color: #ffffff; max-width: 600px; margin: auto; padding: 20px; border-radius: 10px; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);">
//         <h1 style="color: #49c779; margin-bottom: 10px;">Leads</h1>
//         <h2 style="color: #333; margin-top: 0;">New Lead Generated!</h2>
//         <p style="color: #555; font-size: 16px;">A new lead has been generated with the following details:</p>
//         <div style="background-color: #f4f4f4; padding: 15px; margin: 20px auto; border-radius: 5px; text-align: left;">
//           ${name ? `<p><strong>Lead Name:</strong> ${name}</p>` : ""}
//           ${mobile ? `<p><strong>Contact:</strong> ${mobile}</p>` : ""}
//           ${email ? `<p><strong>Email:</strong> ${email}</p>` : ""}
//           ${property_id ? `<p><strong>Property ID:</strong> ${property_id}</p>` : ""}
//           ${property_name ? `<p><strong>Property Name:</strong> ${property_name}</p>` : ""}
//           ${borrowAmount ? `<p><strong>Borrow Amount:</strong> ${borrowAmount}</p>` : ""}
//           ${monthlySalary ? `<p><strong>Monthly Salary:</strong> ${monthlySalary}</p>` : ""}
//           ${serviceType ? `<p><strong>Service Type:</strong> ${serviceType}</p>` : ""}
//           ${message ? `<p><strong>Message:</strong> ${message}</p>` : ""}
//           ${description ? `<p><strong>Description:</strong> ${description}</p>` : ""}
//         </div>
//         <p style="color: #555; font-size: 16px;">Click the button below to view more details:</p>
//         <a href="https://yourwebsite.com/leads/${property_id || ''}" 
//            style="display: inline-block; background-color: #49c779; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-size: 16px; font-weight: bold; margin-top: 10px;">
//           View Lead Details
//         </a>
//         <footer style="margin-top: 30px; color: #aaa; font-size: 12px; text-align: center;">
//           <p>Powered by 100billion Tech</p>
//         </footer>
//       </div>
//     </div>
//   `;

    //   <img src="https://houseify.org/100.png" alt="Logo" style="width: 50px; height: auto; margin: 10px auto;" />
    try {

        const new_schedule = await enquiry.create({
            name, mobile, description, property_id, property_name,
            user_id, borrowAmount, monthlySalary, email, message,
            serviceType, remark, user_name
        });

        // const user = await User.findOne({ where: { user_id } });
        // if (!user) {
        //     console.error("User not found for user_id:", user_id);
        //     return res.status(404).send({ message: "User not found" });
        // }
        // console.log("Sending email to:", user.email);

        // await transporter.sendMail({
        //     from: process.env.EMAIL_USER,
        //     to: user.email,
        //     subject: 'New Lead Notification',
        //     html: htmlTemplate,
        // });

        // const devices = await UserDevice.findAll({
        //     where: { user_id },
        //     attributes: ['deviceToken']
        // });

        // const tokens = devices.map(d => d.deviceToken).filter(Boolean);

        // if (tokens.length > 0) {
        //     const title = "New Lead";
        //     const body = `Lead from ${name || 'User'} has been submitted.`;
        //     await NotificationService.sendMutipleNotification(tokens, title, body);
        // }

        return res.status(200).send({ message: "Enquiry created, email and notifications sent", new_schedule });


    } catch (error) {
        console.log("Error:", error);
        return res.status(500).send({ message: "Internal server error" });
    }
});

EnquiryRoute.post("/admin", async (req, res) => {
    const { name, mobile, description, property_id, property_name,
        user_id, borrowAmount, monthlySalary, email, message,
        serviceType, remark, type, role, enquiry_source, source,
        remainder_date, remainder_time, type_customer, address, assigned_to,
        city, pincode, staff_name } = req.body;
    const userId = req.params.id;
    try {
        const user = await Admin.findOne({ where: { main_id:property_id } });
        if (!user) {
            return res.status(404).send({ message: "User not found" });
        }
        const new_schedule = await enquiry.create({
            name, mobile, description, property_id, property_name,
            user_id, borrowAmount, monthlySalary, email, message,
            serviceType, remark, type, role, enquiry_source, source,
            remainder_date, remainder_time, type_customer, address,
            city, pincode, staff_name, assigned_to
        });


        return res.status(200).send({ message: "Enquiry created and email sent", new_schedule });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).send({ message: "Internal server error",error:error.message });
    }
});

EnquiryRoute.post("/staff", async (req, res) => {
    const { name, mobile, description, property_id, property_name,
        user_id, borrowAmount, monthlySalary, email, message,
        serviceType, remark, type, role, enquiry_source, source,
        remainder_date, remainder_time, type_customer, address, assigned_to,
        city, pincode, staff_name, staff_id, assigned_date } = req.body;
    const userId = req.params.id;
    try {
        const user = await User.findOne({ where: { user_id } });
        if (!user) {
            console.error("User not found for user_id:", user_id);
            return res.status(404).send({ message: "User not found" });
        }
        const assignedDate = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

        const new_schedule = await enquiry.create({
            name, mobile, description, property_id, property_name,
            user_id, borrowAmount, monthlySalary, email, message,
            serviceType, remark, type, role, enquiry_source, source,
            remainder_date, remainder_time, type_customer, address,
            city, pincode, staff_name, assigned_to, staff_id,
            assigned_date: assignedDate
        });


        return res.status(200).send({ message: "Enquiry created and email sent", new_schedule });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).send({ message: "Internal server error" });
    }
});


EnquiryRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allSchedule = await enquiry.findAll({})
            return res.status(200).send(allSchedule);
        } else {
            const singleSchedule = await enquiry.findOne({ where: { id: userId } })
            return res.status(200).send(singleSchedule);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


EnquiryRoute.get('/all/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const allSchdule = await enquiry.findAll({ where: { property_id: userId } })
        return res.status(200).send(allSchdule);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


EnquiryRoute.put("/update-mark/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Find enquiry by ID
        const inquiry = await enquiry.findByPk(id);

        if (!inquiry) {
            return res.status(404).send({ message: "Inquiry not found" });
        }

        // Update mark and connected_time if mark is "New"
        if (inquiry.mark === "New") {
            await inquiry.update({
                mark: "Read",
                connected_time: new Date().toISOString(),
            });

            return res.status(200).send({ message: "Inquiry mark updated to Read and connected_time updated" });
        }

        return res.status(200).send({ message: "No update needed, mark is already Read" });

    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: "Error updating mark", error });
    }
});



EnquiryRoute.put("/archive-inquiries", async (req, res) => {
    try {
        const { inquiryIds } = req.body;  // expecting array of IDs in request body

        if (!Array.isArray(inquiryIds) || inquiryIds.length === 0) {
            return res.status(400).json({ message: "Please provide valid inquiry IDs." });
        }

        const [updatedCount] = await enquiry.update(
            { archieve: true },
            { where: { id: inquiryIds } }
        );

        if (updatedCount === 0) {
            return res.status(404).json({ message: "No inquiries found for provided IDs." });
        }

        res.status(200).json({
            message: "Inquiries archived successfully.",
            archivedCount: updatedCount,
        });

    } catch (error) {
        console.error("Error archiving inquiries:", error);
        res.status(500).json({
            message: "Failed to archive inquiries.",
            error: error.message,
        });
    }
});

EnquiryRoute.put("/unarchive-inquiries", async (req, res) => {
    try {
        const { inquiryIds } = req.body;

        if (!Array.isArray(inquiryIds) || inquiryIds.length === 0) {
            return res.status(400).json({ message: "Please provide valid inquiry IDs." });
        }

        const [updatedCount] = await enquiry.update(
            { archieve: false },
            { where: { id: inquiryIds } }
        );

        if (updatedCount === 0) {
            return res.status(404).json({ message: "No inquiries found for provided IDs." });
        }

        res.status(200).json({
            message: "Inquiries unarchived successfully.",
            unarchivedCount: updatedCount,
        });

    } catch (error) {
        console.error("Error unarchiving inquiries:", error);
        res.status(500).json({
            message: "Failed to unarchive inquiries.",
            error: error.message,
        });
    }
});

EnquiryRoute.post("/assign-leads", async (req, res) => {
    let { leadIds, staff_name, staff_id } = req.body;

    if (!Array.isArray(leadIds)) {
        if (typeof leadIds === "object") {
            leadIds = Object.values(leadIds).flat();
        } else {
            return res.status(400).json({ message: "Invalid lead IDs format." });
        }
    }

    if (leadIds.length === 0) {
        return res.status(400).json({ message: "No lead IDs provided." });
    }

    try {
        const existingLeads = await enquiry.findAll({
            where: { id: leadIds },
            attributes: ["id", "staff_name", "staff_id"]
        });

        if (existingLeads.length === 0) {
            return res.status(404).json({ message: "No matching leads found." });
        }

        const alreadyAssignedIds = existingLeads
            .filter(lead => lead.staff_name && lead.staff_id)
            .map(lead => lead.id);

        const unassignedLeadIds = leadIds.filter(id => !alreadyAssignedIds.includes(id));

        if (unassignedLeadIds.length > 0) {
            // Get current date-time in Indian timezone
            const assignedDate = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

            await enquiry.update(
                { staff_name, staff_id, assigned_date: assignedDate },
                { where: { id: unassignedLeadIds } }
            );

            //io.to(`staff_${staff_id}`).emit("lead-assigned", {
            //   message: `You have been assigned ${unassignedLeadIds.length} new lead(s).`,
            //   leadIds: unassignedLeadIds
            //});
        }

        const devices = await UserDevice.findAll({
            where: { staff_id },
            attributes: ['deviceToken']
        });

        const tokens = devices.map(d => d.deviceToken).filter(Boolean);

        if (tokens.length > 0) {
            const title = "New Leads Assigned";
            const body = `${unassignedLeadIds.length} lead(s) have been assigned to you.`;
            await NotificationService.sendMutipleNotification(tokens, title, body);
        }

        res.status(200).json({
            message: "Leads processed successfully",
            newlyAssignedIds: unassignedLeadIds,
            alreadyAssignedIds,
        });
    } catch (error) {
        console.error("Error assigning leads:", error);
        res.status(500).json({ message: "Error assigning leads", error: error.message });
    }
});



EnquiryRoute.post("/unassign-leads", async (req, res) => {
    let { leadIds } = req.body;

    console.log("Received Lead Unassignment Request:", req.body); // ✅ Debugging Log

    // Ensure leadIds is an array
    if (!Array.isArray(leadIds)) {
        if (typeof leadIds === "object") {
            leadIds = Object.values(leadIds).flat(); // Convert to an array
        } else {
            return res.status(400).json({ message: "Invalid lead IDs format." });
        }
    }

    try {
        if (leadIds.length === 0) {
            return res.status(400).json({ message: "No lead IDs provided." });
        }

        // Check if leads exist before updating
        const existingLeads = await enquiry.findAll({
            where: { id: leadIds }
        });

        if (existingLeads.length === 0) {
            return res.status(404).json({ message: "No matching leads found." });
        }

        // Update multiple leads - Remove assignment
        const updatedLeads = await enquiry.update(
            { staff_name: null, staff_id: null }, // ✅ Clears values
            { where: { id: leadIds } }
        );

        console.log("Unassigned Leads:", updatedLeads); // ✅ Debugging Log

        return res.status(200).json({
            message: "Leads unassigned successfully",
            updatedLeads,
        });
    } catch (error) {
        console.error("Error unassigning leads:", error);
        return res.status(500).json({ message: "Error unassigning leads", error });
    }
});

EnquiryRoute.post("/upload-excel", async (req, res) => {
    const { enquiries } = req.body;

    if (!enquiries || !Array.isArray(enquiries)) {
        return res.status(400).json({ message: "Invalid data format." });
    }

    try {
        // Clean and filter enquiries upfront
        const cleanedEnquiries = enquiries.map(entry => ({
            ...entry,
            mobile: entry.mobile ? entry.mobile.toString().trim() : "",
            user_id: entry.user_id,
            role: entry.budget // ✅ Map `budget` to `role`
        })).filter(entry => entry.mobile);




        const mobileNumbers = cleanedEnquiries.map(entry => entry.mobile);

        // Fetch existing mobile numbers from DB
        const existingEntries = await enquiry.findAll({
            where: { mobile: mobileNumbers },
            attributes: ['mobile']
        });

        const existingMobileSet = new Set(existingEntries.map(entry => entry.mobile));
        const seenMobileSet = new Set();

        const uniqueNewEntries = cleanedEnquiries.filter(entry => {
            const mobile = entry.mobile;
            if (!existingMobileSet.has(mobile) && !seenMobileSet.has(mobile)) {
                seenMobileSet.add(mobile);
                return true;
            }
            return false;
        });

        const BATCH_SIZE = 5000;
        let insertedCount = 0;

        for (let i = 0; i < uniqueNewEntries.length; i += BATCH_SIZE) {
            const batch = uniqueNewEntries.slice(i, i + BATCH_SIZE);
            const inserted = await enquiry.bulkCreate(batch);
            insertedCount += inserted.length;
        }

        res.status(200).json({
            message: "Leads uploaded successfully",
            insertedCount,
            skippedCount: enquiries.length - insertedCount,
            skippedEnquiries: cleanedEnquiries.filter(entry => existingMobileSet.has(entry.mobile)) // ✅ Send skipped entries
        });

    } catch (error) {
        console.error("Bulk upload error:", error);
        res.status(500).json({
            message: "Failed to upload leads",
            error: error.message
        });
    }
});

EnquiryRoute.put('/change/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        // Update the user based on phone number (or other unique identifier)
        const [affectedRows] = await enquiry.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedInquiry = await enquiry.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'Inquiry updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'Inquiry not found or no change in data'
            });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({
            message: "Error occurred",
            error
        });
    }
});
// });

// DELETE Route (Delete Entry and Associated Image)
EnquiryRoute.delete('/:id', async (req, res) => {
    try {
        const PricingId = req.params.id;
        const existingAmenity = await enquiry.findOne({ where: { id: PricingId } });

        if (!existingAmenity) {
            return res.status(404).send({ message: 'enquiry not found' });
        }

        // Delete the associated image from the filesystem
        if (existingAmenity.image) {
            const imagePath = path.join(__dirname, '..', existingAmenity.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        // Delete the amenity from the database
        const deletedAmenity = await enquiry.destroy({ where: { id: PricingId } });

        if (deletedAmenity) {
            const remainingAmenities = await enquiry.findAll({});
            return res.status(200).send({ message: 'enquiry deleted successfully', remainingAmenities });
        } else {
            return res.status(404).send({ message: 'enquiry not found' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});

EnquiryRoute.put("/toggle-starred/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { star } = req.body; // Get new starred value

        const inquiry = await enquiry.findByPk(id);
        if (!inquiry) {
            return res.status(404).json({ message: "Inquiry not found" });
        }

        await inquiry.update({ star });

        return res.status(200).json({ message: "Starred status updated", star });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error updating starred status", error });
    }
});

EnquiryRoute.get('/panelleads/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === "allleads") {
            const allinquiry = await enquiry.findAll({})
            return res.status(200).send(allinquiry);
        } else {
            const AllInquiry = await enquiry.findOne({ where: { id: userId } })
            return res.status(200).send(AllInquiry);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

EnquiryRoute.get('/leadsstaff/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const allinquiry = await enquiry.findAll({ where: { staff_id: userId } })
        return res.status(200).send(allinquiry);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


module.exports = EnquiryRoute;