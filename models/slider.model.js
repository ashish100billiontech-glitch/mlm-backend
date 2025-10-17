module.exports = (sequelize, DataTypes) => {
    const Slider = sequelize.define("Slider", {
        slider_name: DataTypes.STRING,
        description: { type: DataTypes.TEXT },
        price: { type: DataTypes.STRING },
        cutOffPrice: { type: DataTypes.STRING },
        product: {
            type: DataTypes.JSON
        },
        image: {
            type: DataTypes.STRING
        },
        background_image: {
            type: DataTypes.STRING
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
        }
    },
    );
    return Slider;
};
