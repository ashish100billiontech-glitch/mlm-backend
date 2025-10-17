const bcrypt = require("bcrypt")
 
module.exports = (sequelize, DataTypes) => {
    const FreedeliveryPrice = sequelize.define("FreedeliveryPrice", {
        min_kilometer:{
            type: DataTypes.FLOAT,
        },
        max_kilometer:{
            type: DataTypes.FLOAT,
        },
        freedelivery_price: {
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


    return FreedeliveryPrice;
}