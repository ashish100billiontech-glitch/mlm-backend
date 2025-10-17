module.exports = (sequelize, DataTypes) => {
    const NewArrivals = sequelize.define("NewArrivals", {
        category_name: { type: DataTypes.STRING },
        description: { type: DataTypes.TEXT },
        product: {
            type: DataTypes.JSON
        },
        offer_name: {
            type: DataTypes.STRING
        },
        status: {
            type: DataTypes.STRING,
            defaultValue: "Active"
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        },
        id_cat:{
            type: DataTypes.STRING,
            defaultValue: "New Arrivals"
        }
    },
    );
    return NewArrivals;
};
