module.exports = (sequelize, DataTypes) => {
    const ProdcouponUsage = sequelize.define("ProdcouponUsage", {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        coupon_code: {
            type: DataTypes.STRING,
        },
        person_name: {
            type: DataTypes.STRING,
        },
        person_id: {
            type: DataTypes.STRING,
        },
        pricing_plan: {
            type: DataTypes.JSON,
        },
        mobile: {
            type: DataTypes.STRING,
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    },

    );


    return ProdcouponUsage;
}