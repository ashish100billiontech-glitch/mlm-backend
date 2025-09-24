const express = require("express");
const { sequelize, Admin } = require("../models");
const AdminRegisterRoute = express.Router();
const bcrypt = require("bcrypt");
const sendMail = require("../helpers/sendmail");
require("dotenv").config();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const verifyToken = require("../middleware/auth.middleware");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = "./uploads/profile";
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + "-" + file.originalname;
        cb(null, uniqueName);
    },
});
const upload = multer({ storage });

AdminRegisterRoute.post("/:id"
    //,verifyToken(["SuperAdmin"])
    ,  async (req, res) => {
    try {
        const { email, password,full_name } = req.body;

        if (req.params.id === process.env.PARAMS) {
            const salt = await bcrypt.genSalt(10); // Generate a salt with a cost factor of 10
            const hashedPassword = await bcrypt.hash(password, salt); // Hash the password

            
            const user = await Admin.create({ email, password: hashedPassword,full_name });

            res.status(200).json({
                isError: false,
                user,
            });
        } else {
            res.status(403).json({
                isError: true,
                error: "Unauthorized access",
            });
        }
    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message,
        });
    }
});


AdminRegisterRoute.put("/change/:id", verifyToken(["Admin", "SuperAdmin"]),
    upload.single("profilePic"),
    async (req, res) => {
        try {
            const { full_name, orignal_logoname, mobile, office_address, custom_note, tag_line, google_address} = req.body;
            const { id } = req.params;

            const admin = await Admin.findOne({ where: { main_id: id } });

            if (!admin) {
                return res.status(404).json({ isError: true, message: "Admin not found" });
            }

            const updateData = {
                full_name,
                mobile,
                orignal_logoname: null,
                profilePic: admin.profilePic,
                office_address,
                custom_note,tag_line, google_address
            };

            // ✅ If new profilePic uploaded: delete previous one
            if (req.file) {
                if (admin.profilePic) {
                    const oldPath = path.join(__dirname, "../uploads/profile", admin.profilePic);
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }

                updateData.profilePic = req.file.filename;
                updateData.orignal_logoname = null;
            }

            // ✅ If text logo is submitted instead: delete existing profilePic
            else if (orignal_logoname) {
                if (admin.profilePic) {
                    const oldPath = path.join(__dirname, "../uploads/profile", admin.profilePic);
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }

                updateData.profilePic = null;
                updateData.orignal_logoname = orignal_logoname;
            }

            await Admin.update(updateData, { where: { main_id: id } });

            res.status(200).json({
                isError: false,
                message: "Admin updated successfully",
                data: updateData,
            });
        } catch (error) {
            console.error("Update failed:", error.message);
            res.status(500).json({ isError: true, error: error.message });
        }
    }
);

AdminRegisterRoute.patch("/toggle-status/:id",verifyToken(["SuperAdmin"]), async (req, res) => {
    try {
      const adminId = req.params.id;
  
      const admin = await Admin.findByPk(adminId);
  
      if (!admin) {
        return res.status(404).json({
          isError: true,
          message: "Admin not found",
        });
      }
  
      // Toggle status
      admin.status = admin.status === "Active" ? "Deactive" : "Active";
  
      await admin.save();
  
      return res.status(200).json({
        isError: false,
        message: `Admin status changed to ${admin.status}`,
        status: admin.status,
      });
    } catch (error) {
      console.error("Error toggling status:", error);
      return res.status(500).json({
        isError: true,
        message: "Internal server error",
        error,
      });
    }
  });

  AdminRegisterRoute.put("/updatenew/:id",verifyToken(["SuperAdmin"]), async (req, res) => {
    try {
        const adminId = req.params.id;
        const { full_name, email } = req.body;

        const admin = await Admin.findByPk(adminId);
        if (!admin) {
            return res.status(404).json({
                isError: true,
                message: "Admin not found"
            });
        }

        admin.full_name = full_name;
        admin.email = email;

        await admin.save();

        return res.status(200).json({
            isError: false,
            message: "Admin updated successfully",
            admin
        });
    } catch (error) {
        console.error("Update error:", error);
        return res.status(500).json({
            isError: true,
            message: "Internal server error",
            error
        });
    }
});

AdminRegisterRoute.put("/change-password/:id",verifyToken(["Admin"]), async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const adminId = req.params.id;

        // Find the admin by ID
        const admin = await Admin.findOne({ where: { id: adminId } });

        if (!admin) {
            return res.status(404).json({
                isError: true,
                message: "Admin not found",
            });
        }

        // Validate the current password
        const isPasswordValid = await bcrypt.compare(currentPassword, admin.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                isError: true,
                message: "Current password is incorrect",
            });
        }

        // Hash the new password
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);

        // Update the password in the database
        await Admin.update(
            { password: hashedNewPassword },
            { where: { id: adminId } }
        );
        console.log(admin.email)
        const subject = 'Your Password has  been changed'
        const text = `Dear Admin,
                             You have changed your password, if its not you then contact developer team.`
        await sendMail(admin.email, subject, text)
        res.status(200).json({
            isError: false,
            message: "Password updated successfully",
        });
    } catch (error) {
        res.status(500).json({
            isError: true,
            error: error.message,
        });
    }
});

AdminRegisterRoute.get("/officesingle/:id", async (req, res) => {
    try {
        const user = await Admin.findOne({
            where: { main_id: req.params.id },
            attributes: ['google_address'], // only select office_address
        });

        if (!user) {
            return res.status(404).json({
                isError: true,
                message: "Admin not found",
            });
        }

        res.status(200).json({
            isError: false,
            office_address: user.google_address,
        });

    } catch (error) {
        res.status(400).json({
            isError: true,
            error: error.message,
        });
    }
});
AdminRegisterRoute.get("/:id", verifyToken(["SuperAdmin"]), async (req, res) => {
    try {
        if (req.params.id === process.env.PARAMS) {
            const users = await Admin.findAll()
            res.status(200).json({
                isError: false,
                users,
            })
        } else {
            const users = await Admin.findOne({ where: { id: req.params.id } })
            res.status(200).json({
                isError: false,
                users,
            })
        }
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})

AdminRegisterRoute.get("/:id", verifyToken(["Admin"]), async (req, res) => {
    try {
        
            const users = await Admin.findOne({ where: { id: req.params.id } })
            res.status(200).json({
                isError: false,
                users,
            })
        
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})

AdminRegisterRoute.get("/single/:id",  async (req, res) => {
    try {
        
            const users = await Admin.findOne({ where: { main_id: req.params.id } })
            res.status(200).json({
                isError: false,
                users,
            })
        
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})


AdminRegisterRoute.put("/:id", verifyToken(["Admin","SuperAdmin"]), async (req, res) => {
    try {
        const data = await Admin.upsert({
            id: req.params.id,
            ...req.body
        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})

AdminRegisterRoute.delete("/:id", verifyToken(["Admin"]), async (req, res) => {
    try {
        // const { mobile, password } = req.body

        const data = await Admin.upsert({
            id: req.params.id,
            ...req.body
        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})



module.exports = AdminRegisterRoute;