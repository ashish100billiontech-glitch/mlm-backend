const bcrypt = require("bcrypt")

module.exports = (sequelize, DataTypes) => {
    const paymentEquip = sequelize.define("paymentEquip", {
        shipping_address: {
            type: DataTypes.JSON,
        },
        billing_address: {
            type: DataTypes.JSON,
        },
        user_id: {
            type: DataTypes.STRING,

            
        },
        receipt_id: {
            type: DataTypes.TEXT
        },
        user_name: {
            type: DataTypes.STRING,
        },
        order_id: {
            type: DataTypes.STRING
        },
        amountbeforediscount: {
            type: DataTypes.DECIMAL(10, 2), // Decimal with precision 10 and scale 2
            defaultValue: null
        },
        amountafterdiscount: {
            type: DataTypes.DECIMAL(10, 2), // Decimal with precision 10 and scale 2
            defaultValue: null
        },
        cart_products: {
            type: DataTypes.JSON,
        },
        couponapplied: {
            type: DataTypes.BOOLEAN
        },
        coupon_code: {
            type: DataTypes.STRING
        },
        discountprice: {
            type: DataTypes.DECIMAL(10, 2), // Decimal with precision 10 and scale 2
            defaultValue: null
        },
        payment_capture: {
            type: DataTypes.STRING,
            defaultValue: null
        },

        currency: DataTypes.STRING,

        orderStatus: {
            type: DataTypes.STRING,
            defaultValue: "Pending"
        },

        payment_mode: {
            type: DataTypes.STRING,
        },
        remaining_amount: {
            type: DataTypes.TEXT,
        },
        deliveryCharge: {
            type: DataTypes.STRING,
        },
        totalAmountbeforePay: {
            type: DataTypes.STRING,
        },
        status: {
            type: DataTypes.STRING,
        },
        remainder_date: {
            type: DataTypes.STRING,
        },
        remainder_time: {
            type: DataTypes.STRING,
        },
        mark: {
            type: DataTypes.STRING,
            defaultValue: "New"
        },
        rating: {
            type: DataTypes.STRING,
        },
        rate_message: {
            type: DataTypes.STRING,
        },
        starred: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        connected_time: {
            type: DataTypes.STRING,
        },
        assigned_to: {
            type: DataTypes.STRING,
        },
        staff_name: {
            type: DataTypes.STRING,
        },
        staff_id: {
            type: DataTypes.STRING,
        },
        assigned_date: {
            type: DataTypes.STRING,
        },
        archive: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        extra: {
            type: DataTypes.STRING,
        },
        extra1: {
            type: DataTypes.STRING,
        },
        extra2: {
            type: DataTypes.STRING,
        },
        extraArray: {
            type: DataTypes.JSON,
        },
        main_id: {
            type: DataTypes.STRING,
        },
        main_name: {
            type: DataTypes.STRING,
        },
        email: {
            type: DataTypes.STRING,
        },
        mobile: {
            type: DataTypes.STRING,
        },
        description: {
            type: DataTypes.TEXT,
        },
        guestVeg: {
            type: DataTypes.TEXT,
        },
        guestNonVeg: {
            type: DataTypes.TEXT,
        },
        gstpercent: {
            type: DataTypes.STRING,
        },
        gstamount: {
            type: DataTypes.STRING,
        },
        delivery_date: {
            type: DataTypes.TEXT,
        },
        purchase_id: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        refer_id: {
            type: DataTypes.STRING,
            allowNull: true,
        }
    },

    );

    paymentEquip.associate = (models) => {
        paymentEquip.hasOne(models.Referer, {
            foreignKey: "pay_id",
            sourceKey: "order_id",
            as: "referer"
        });
    };
    return paymentEquip;
}