

module.exports = (sequelize, DataTypes) => {
    const productDetails = sequelize.define("productDetails", {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        equipment_name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        description: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        product_image: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        product_gallery: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        category: {
            type: DataTypes.STRING,
        },
        regular_price: {
            type: DataTypes.BIGINT,
        },
        sale_price: {
            type: DataTypes.BIGINT,
        },
        SKU_NO: {
            type: DataTypes.STRING,
            unique: true,
        },
        total_stock: {
            type: DataTypes.BIGINT,
        },
        status: {
            type: DataTypes.STRING,
        },
        stock_avornot: {
            type: DataTypes.STRING,
            defaultValue: "Available",
        },
        remaining_stock: {
            type: DataTypes.BIGINT,
        },
        attribute: {
            type: DataTypes.JSON,
        },
        variation: {
            type: DataTypes.JSON,
        },
        all_variations: {
            type: DataTypes.JSON,
        },
        all_attribute: {
            type: DataTypes.JSON,
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        }
    },

    );


    return productDetails;
}

