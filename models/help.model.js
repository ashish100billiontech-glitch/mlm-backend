module.exports = (sequelize, DataTypes) => {
    const Help = sequelize.define("Help", {
        mobile: {
            type: DataTypes.BIGINT        
        },
        whatsapp_number: {
            type: DataTypes.STRING
        },
        chatus: {
            type: DataTypes.STRING
        },
        extra: {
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
    return Help;
};
