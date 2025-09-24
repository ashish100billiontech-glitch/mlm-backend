const bcrypt = require("bcrypt")
 
module.exports = (sequelize, DataTypes) => {
    const delivery = sequelize.define("delivery", {
        delivery_price: {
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


    return delivery;
}