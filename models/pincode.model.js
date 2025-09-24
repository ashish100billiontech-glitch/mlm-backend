const bcrypt = require("bcrypt")

module.exports = (sequelize, DataTypes) => {
    const pincodes = sequelize.define("pincodes", {
        pincode: {
            type: DataTypes.STRING,
        },
        status:{
            type:DataTypes.STRING,
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    },
    );


    return pincodes;
}