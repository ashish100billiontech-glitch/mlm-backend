const bcrypt = require("bcrypt")

module.exports = (sequelize, DataTypes) => {
    const cart = sequelize.define("cart", {
        product_id: {
            type: DataTypes.STRING
        },
        product_sku: {
            type: DataTypes.STRING
        },
        product_name: {
            type: DataTypes.STRING
        },
        product_price: {
            type: DataTypes.STRING
        },
        product_saleprice: {
            type: DataTypes.STRING
        },
        product_stockstatus: {
            type: DataTypes.STRING
        },
        product_status: {
            type: DataTypes.STRING
        },
        product_image: {
            type: DataTypes.STRING
        },
        product_gallery: {
            type: DataTypes.JSON
        },
        typeofsimple: {
            type: DataTypes.STRING
        },
        product_type: {
            type: DataTypes.STRING
        },
        download_limit: {
            type: DataTypes.INTEGER
        },
        download_expiry: {
            type: DataTypes.INTEGER
        },
        description: {
            type: DataTypes.TEXT
        },
        short_description: {
            type: DataTypes.TEXT
        },
        category: {
            type: DataTypes.STRING
        },
        downloadable_files: {
            type: DataTypes.JSON,
        },
        weight: {
            type: DataTypes.STRING
        },
        length: {
            type: DataTypes.STRING
        },
        width: {
            type: DataTypes.STRING
        },
        height: {
            type: DataTypes.STRING
        },
        variation_attributes: {
            type: DataTypes.JSON,
            allowNull: true
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        },
        main_id: {
            type: DataTypes.STRING
        },
        main_name: {
            type: DataTypes.STRING
        },
        delivery_days: {
            type: DataTypes.STRING
        },
    },);


    return cart;
}