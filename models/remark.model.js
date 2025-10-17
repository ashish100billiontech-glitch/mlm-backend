
module.exports = (sequelize, DataTypes) => {
    const Remark = sequelize.define("Remark", {
        name: {
            type: DataTypes.STRING,
        },
        phone: {
            type: DataTypes.STRING,
        },
        email: {
            type: DataTypes.STRING,
        },
        property: {
            type: DataTypes.STRING,
        },
        property_id: {
            type: DataTypes.STRING,
        },
        remark: {
            type: DataTypes.STRING,
        },
        user_id: {
            type: DataTypes.STRING,
        },
        user_name: {
            type: DataTypes.STRING,
        },
        extra1: {
            type: DataTypes.STRING,
            defaultValue: "Pending"
        },
        extra2: {
            type: DataTypes.STRING,
        },
        extra3: {
            type: DataTypes.STRING,
        },
        extraarray1: {
            type: DataTypes.JSON,
        },
        role: {
            type: DataTypes.STRING,
        },
    },
    );


    return Remark;
}


