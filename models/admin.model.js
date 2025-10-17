const { Op, fn, col, Sequelize } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  const Admin = sequelize.define("Admin", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    full_name: {
      type: DataTypes.STRING,
    },
    business_name: {
      type: DataTypes.STRING,
    },
    password: {
      type: DataTypes.STRING,
    },
    googleId: {
      type: DataTypes.STRING,
    },
    profilePic: {
      type: DataTypes.STRING // URL of the profile picture
    },
    type: {
      type: DataTypes.STRING,
      defaultValue: "Admin"
    },
    main_id: {
      type: DataTypes.STRING,
    },
    tag_line: {
      type: DataTypes.STRING,
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: "Deactive"
    },
    website_link: {
      type: DataTypes.STRING
    },
    orignal_logoname: {
      type: DataTypes.STRING
    },
    mobile: {
      type: DataTypes.STRING
    },
    office_address: {
      type: DataTypes.TEXT
    },
    custom_note: {
      type: DataTypes.TEXT
    },
    google_address: {
      type: DataTypes.TEXT
    },
	  otp: {
  type: DataTypes.STRING,
  allowNull: true
},
otpExpires: {
  type: DataTypes.DATE,
  allowNull: true
},

  }, {
    hooks: {
      beforeCreate: async (admin) => {
        // Fetch all valid main_ids and extract numbers
        const admins = await Admin.findAll({
          where: {
            main_id: {
              [Op.ne]: null
            }
          },
          attributes: ['main_id']
        });

        // Get the highest numeric part from HBTEAxxxx
        let maxID = 0;

        admins.forEach(a => {
          const number = parseInt(a.main_id.replace("HBTEA", ""), 10);
          if (!isNaN(number) && number > maxID) {
            maxID = number;
          }
        });

        // Generate next main_id
        const newMainID = `HBTEA${String(maxID + 1).padStart(4, '0')}`;
        admin.main_id = newMainID;
      }
    }

  });
  Admin.afterCreate(async (user, options) => {
    const { cartButton } = require("../models");

    const defaultButtons = [
      { button: "Add to Cart", button_id: "addtocart", default: true },
      { button: "Buy Now", button_id: "buynow", default: false },
      { button: "Get Quote", button_id: "getquote", default: false },
    ];

    for (const btn of defaultButtons) {
      await cartButton.findOrCreate({
        where: {
          button_id: btn.button_id,
          main_id: user.main_id,
        },
        defaults: {
          button: btn.button,
          default: btn.default,
          main_id: user.main_id,
          main_name: user.full_name,
        },
      });
    }
  });

  Admin.afterCreate(async (user, options) => {
    const { PaymentSetting } = require("../models");

    const defaultButtons = [
      { button: "Manual Payment", button_id: "paymanual", default: false },
      { button: "Pay on delivery", button_id: "payondelivery", default: true },
      { button: "Pay Now", button_id: "paynow", default: true },
    ];

    for (const btn of defaultButtons) {
      await PaymentSetting.findOrCreate({
        where: {
          button_id: btn.button_id,
          main_id: user.main_id,
        },
        defaults: {
          button: btn.button,
          default: btn.default,
          main_id: user.main_id,
          main_name: user.full_name,
        },
      });
    }
  });

  return Admin;
}
