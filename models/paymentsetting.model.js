// models/cartButton.js
module.exports = (sequelize, DataTypes) => {
    const PaymentSetting = sequelize.define("PaymentSetting", {
        button: {
            type: DataTypes.STRING,
        },
        button_id: {
            type: DataTypes.STRING,
        },
        default: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        main_id: {
            type: DataTypes.STRING,
        },
        main_name: {
            type: DataTypes.STRING,
        }
    }, {
        indexes: [
            {
                unique: true,
                fields: ['main_id', 'button_id'] // <-- unique per user
            }
        ]
    });

    return PaymentSetting;
};
