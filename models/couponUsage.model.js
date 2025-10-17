module.exports = (sequelize, DataTypes) => {
    const couponUsage = sequelize.define("couponUsage", {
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
        }
    },

    );


    return couponUsage;
}