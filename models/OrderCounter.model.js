module.exports = (sequelize, DataTypes) => {
    const OrderCounter = sequelize.define("OrderCounter", {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        lastOrderNumber: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        }
    });

    return OrderCounter;
};
