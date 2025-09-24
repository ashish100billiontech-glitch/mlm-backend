const bcrypt = require("bcrypt")

module.exports = (sequelize, DataTypes) => {
    const paymentOrder = sequelize.define("paymentOrder", {
        transaction_id: DataTypes.STRING,
        amount: {
            type: DataTypes.STRING,
        },
        payment_capture: {
            type: DataTypes.STRING,
            defaultValue:null
        },
        start: {
            type: DataTypes.STRING,
            defaultValue:null
        },
        end: {
            type: DataTypes.STRING
        },
        status: {
            type: DataTypes.STRING,
            defaultValue:null
        },
        currency: {
            type: DataTypes.STRING,
            defaultValue:null
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_phone: {
            type: DataTypes.STRING
        },
        movie: {
            type: DataTypes.STRING
        },
        vendor: {
            type: DataTypes.STRING
        },
        // item:{
        //    type: DataTypes.JSON
        // },
        // vendor_id:{
        //     type:DataTypes.STRING
        // },
        // user_email:{
        //     type:DataTypes.STRING
        // },
        payment_mode: {
            type: DataTypes.STRING
        },
        pay_status:{
            type:DataTypes.STRING
        }
        
    },

    );


    return paymentOrder;
}