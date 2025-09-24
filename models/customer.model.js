module.exports = (sequelize, DataTypes) => {
    const Customer = sequelize.define("Customer", {
        customerType: {
            type: DataTypes.ENUM('Individual', 'Company'),
            allowNull: true
        },
        customer_id:{
 type: DataTypes.STRING,
        },
        customerName: {
            type: DataTypes.STRING,
            allowNull: true
        },
        companyName: {
            type: DataTypes.STRING,
            allowNull: true
        },
        displayName: {
            type: DataTypes.STRING,
            allowNull: true
        },
        currency: {
            type: DataTypes.ENUM('INR', 'USD', 'EUR'),
            allowNull: true,
            defaultValue: 'INR'
        },

        phone1: {
            type: DataTypes.STRING,
            allowNull: true
        },
        phone2: {
            type: DataTypes.STRING,
            allowNull: true
        },
        email: {
            type: DataTypes.STRING,
            allowNull: true,

        },
        gstNumber: {
            type: DataTypes.STRING,
            allowNull: true
        },
        pan: {
            type: DataTypes.STRING,
            allowNull: true
        },
        placeOfSupply: {
            type: DataTypes.STRING,
            allowNull: true
        },

        remarks: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        billingAddress: {
            type: DataTypes.JSON,
            allowNull: true,


        },
        contact: {
            type: DataTypes.JSON,
            allowNull: true,
        },
        shippingAddress: {
            type: DataTypes.JSON,
            allowNull: true,
        },
        status: {
            type: DataTypes.STRING,
            defaultValue: 'active',
        },
        user_id: {
            type: DataTypes.STRING,
        },
        user_name: {
            type: DataTypes.STRING,
        },
        sales_person: {
            type: DataTypes.STRING
        },
        sales_ID: {
            type: DataTypes.STRING
        },
        extra: {
            type: DataTypes.STRING,
        },
        extra1: {
            type: DataTypes.STRING,
        },
        extra2: {
            type: DataTypes.STRING,
        },
        extraArray: {
            type: DataTypes.JSON,
        },
        extraArray1: {
            type: DataTypes.JSON,
        },
    },

    );


    return Customer;
}