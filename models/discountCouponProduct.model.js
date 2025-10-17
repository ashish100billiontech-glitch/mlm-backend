module.exports = (sequelize, DataTypes) => {
    const dicountCouponProd = sequelize.define("dicountCouponProd", {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        Coupon: {
            type: DataTypes.STRING,
            unique: true,
            allowNull: false
        },
        percentage_offer: {
            type: DataTypes.BIGINT,
        },
        price_offer: {
            type: DataTypes.BIGINT,
        },
        start_date:{
            type: DataTypes.STRING,
            allowNull: false
        },
        end_date:{
            type: DataTypes.STRING,
            allowNull: false
        },
        used_by:{
            type: DataTypes.BIGINT,
            allowNull: false
        },
        status: {
            type: DataTypes.STRING,
            defaultValue: "Active"
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    },);

    return dicountCouponProd;
}
