module.exports = (sequelize, DataTypes) => {
    const UserDevice = sequelize.define("UserDevice", {
        user_id: {
            type: DataTypes.STRING,
            allowNull: false
        },
        deviceToken: {
            type: DataTypes.TEXT,
            allowNull: false
        }
    });

    return UserDevice;
};
