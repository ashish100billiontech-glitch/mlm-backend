const bcrypt = require("bcrypt")

module.exports = (sequelize, DataTypes) => {
    const address = sequelize.define("address", {
        location_user: {
            type: DataTypes.STRING,
        },
        user_id: {
            type: DataTypes.STRING,
        },
        user_name:{
            type: DataTypes.STRING,
        },
        new_address:{
            type: DataTypes.TEXT,
        },
        city:{
            type: DataTypes.STRING,
        },
        pincode:{
            type: DataTypes.STRING,
        },
        flatno: {
            type: DataTypes.STRING
        },
        floor: {
            type: DataTypes.STRING,
            defaultValue: null
        },
        area: {
            type: DataTypes.STRING,
            defaultValue: null
        },
        landmark: {
            type: DataTypes.STRING, // Updated to use JSON type for storing an array of image paths
        },
        name: DataTypes.STRING,
        number: DataTypes.BIGINT,
        longitude: DataTypes.STRING,
        latitude: DataTypes.STRING,
        defaultaddressB: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        defaultaddressS: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        email:DataTypes.STRING,
        status:DataTypes.STRING,
        main_id:{
            type: DataTypes.STRING,
        }

    },

    );


    return address;
}