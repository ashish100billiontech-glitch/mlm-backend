// models/Referer.js
module.exports = (sequelize, DataTypes) => {
    const Referer = sequelize.define("Referer", {
        id: {
            type: DataTypes.BIGINT,
            autoIncrement: true,
            primaryKey: true
        },
        user_id: {
            type: DataTypes.STRING,
            unique: true
        },
        full_name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        referred_by: {
            type: DataTypes.STRING,
            allowNull: true,
        },
         main_id: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        purchase_id: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        pay_id: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        path: {
            type: DataTypes.STRING,  // e.g., "1/5/16"
        },
        level: {
            type: DataTypes.INTEGER, // depth in tree
            defaultValue: 0,
        }
    }, {
        tableName: "Referer",
    });
    // models/referer.js
    Referer.associate = (models) => {
        // existing
        Referer.belongsTo(models.paymentEquip, {
            foreignKey: "pay_id",
            targetKey: "order_id",
            as: "paymentEquip"
        });

        // optional: self-referencing for referrer/referrals
        Referer.belongsTo(models.Referer, {
            foreignKey: "referred_by",
            targetKey: "user_id",
            as: "referrer"
        });
        Referer.hasMany(models.Referer, {
            foreignKey: "referred_by",
            sourceKey: "user_id",
            as: "referrals"
        });
    };

    return Referer;
};



// 🎉 Hey! Check out this amazing product: DD player  
// 💰 Use my Referral ID: MLM6 to get exclusive benefits!
// 🛒 Buy now instantly: http://localhost:3001/checkout?referId=MLM6&productId=SP1
// Don't miss out! Share now & earn commission! 🚀
