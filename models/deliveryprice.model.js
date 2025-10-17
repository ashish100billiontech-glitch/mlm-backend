const bcrypt = require("bcrypt")
 
module.exports = (sequelize, DataTypes) => {
    const deliveryPrice = sequelize.define("deliveryPrice", {
        min_kilometer:{
            type: DataTypes.FLOAT,
        },
        max_kilometer:{
            type: DataTypes.FLOAT,
        },
        delivery_price: {
            type: DataTypes.FLOAT,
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


    return deliveryPrice;
}