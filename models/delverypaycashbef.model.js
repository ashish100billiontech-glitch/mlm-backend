const bcrypt = require("bcrypt")
 
module.exports = (sequelize, DataTypes) => {
    const deliveryonCashBeforePay = sequelize.define("deliveryonCashBeforePay", {
        delivery_percentage: {
            type: DataTypes.BIGINT,
        },
        status:{
            type:DataTypes.STRING,
            defaultValue:"Active"
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    },
    );


    return deliveryonCashBeforePay;
}