module.exports = (sequelize, DataTypes) => {
    const GstPay = sequelize.define("GstPay", {
        gstPercent: {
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
    return GstPay;
};
