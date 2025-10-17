module.exports = (sequelize, DataTypes) => {
    const GuestCartTotal = sequelize.define("GuestCartTotal", {
        totalminimum: {
            type: DataTypes.BIGINT        
        },
        user_id: {
            type: DataTypes.STRING
        },
        user_name: {
            type: DataTypes.STRING
        },
        
    },
    );
    return GuestCartTotal;
};
