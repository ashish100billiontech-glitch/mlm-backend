module.exports = (sequelize, DataTypes) => {
    const Offer = sequelize.define("Offer", {
        title: { type: DataTypes.STRING },
        description: { type: DataTypes.TEXT },
        offer_name: {
            type: DataTypes.STRING
        },
        link: {
            type: DataTypes.STRING
        },
        button_name: {
            type: DataTypes.STRING
        },
        image: {
            type: DataTypes.STRING
        },
        background_image: {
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
        
    },
    );
    return Offer;
};
