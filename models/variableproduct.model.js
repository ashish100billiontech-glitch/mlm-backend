const { Op, fn, col, Sequelize } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    const VariableProduct = sequelize.define("VariableProduct", {
        title: {
            type: DataTypes.STRING,
            allowNull: false
        },
        image: {
            type: DataTypes.STRING // store as JSON string
        },
        gallery: {
            type: DataTypes.JSON // store as JSON string
        },
        product_type: {
            type: DataTypes.STRING
        },

        typeofsimple: {
            type: DataTypes.STRING
        },
		categorytype: {
            type: DataTypes.STRING
        },

        stock: {
            type: DataTypes.STRING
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
        variation: {
            type: DataTypes.JSON
        },
        attribute: {
            type: DataTypes.JSON
        },
        status: {
            type: DataTypes.STRING
        },
        product_id: {
            type: DataTypes.STRING,
            unique: true
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        },
        delivery_days: {
            type: DataTypes.STRING
        },
        key_features:{
            type:DataTypes.JSON
        },
        specifications:{
            type:DataTypes.JSON
        }
    });
    VariableProduct.beforeCreate(async (product, options) => {
        const lastProduct = await VariableProduct.findOne({
            order: [['createdAt', 'DESC']]
        });

        let nextIdNumber = 1;
        if (lastProduct && lastProduct.product_id) {
            const lastId = parseInt(lastProduct.product_id.replace("VP", ""));
            if (!isNaN(lastId)) {
                nextIdNumber = lastId + 1;
            }
        }

        product.product_id = "VP" + nextIdNumber;
    });

    return VariableProduct;
};

