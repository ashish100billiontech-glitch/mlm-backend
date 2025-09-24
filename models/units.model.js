module.exports = (sequelize, DataTypes) => {
    const Units = sequelize.define("Units", {
        name: DataTypes.STRING,
        slug: { type: DataTypes.STRING },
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
    return Units;
};
