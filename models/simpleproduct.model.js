const { Op, fn, col, Sequelize } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    const SimpleProduct = sequelize.define("SimpleProduct", {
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
        sku: {
            type: DataTypes.STRING
        },
        typeofsimple: {
            type: DataTypes.STRING
        },
		categorytype: {
            type: DataTypes.STRING
        },
        originalPrice: {
            type: DataTypes.FLOAT
        },
        discountPrice: {
            type: DataTypes.FLOAT
        },
        stock: {
            type: DataTypes.STRING
        },
        totalStock: {
            type: DataTypes.INTEGER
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
        status: {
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
            type: DataTypes.STRING //delivery within 5days for eg
        },
        key_features:{
            type:DataTypes.JSON
        },
        specifications:{
            type:DataTypes.JSON
        }
    });
    SimpleProduct.beforeCreate(async (product, options) => {
        const lastProduct = await SimpleProduct.findOne({
            order: [['createdAt', 'DESC']]
        });

        let nextIdNumber = 1;
        if (lastProduct && lastProduct.product_id) {
            const lastId = parseInt(lastProduct.product_id.replace("SP", ""));
            if (!isNaN(lastId)) {
                nextIdNumber = lastId + 1;
            }
        }

        product.product_id = "SP" + nextIdNumber;
    });

    return SimpleProduct;
};

